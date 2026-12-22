import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import type { AddressInfo } from 'node:net';
import type { PrismaClient } from '@prisma/client';
import {
  createOrderWithUniqueNumber,
  formatOrderNumber,
  isOrderNumberUniqueViolation,
  OrderNumberCollisionError,
  parseOrderSequence,
} from '../src/services/orderNumber';
import { createOrdersRouter } from '../src/routes/orders';

interface StoredOrder {
  id: string;
  orderNumber: string;
  createdAt: Date;
  subtotal: number;
  shippingFee: number;
  taxAmount: number;
  grandTotal: number;
  status: string;
  paymentMethod: string;
  items: any[];
  address: any;
  statusHistory: any[];
}

function createUniqueOrderNumberError(target: string | string[] = ['order_number']) {
  const err = new Error('Unique constraint failed on the fields: (`order_number`)') as Error & {
    code: string;
    meta: { target: string | string[] };
  };
  err.code = 'P2002';
  err.meta = { target };
  return err;
}

/**
 * In-memory Prisma mock that enforces a unique constraint on `orderNumber`,
 * supports optional advisory-lock serialization, and can inject a barrier so
 * concurrent transactions read the same initial state before either commits.
 */
function createInMemoryOrderPrisma(options: {
  initialOrders?: Array<{ orderNumber: string; createdAt?: Date }>;
  useAdvisoryLock?: boolean;
  forceRaceBarrierCount?: number;
  alwaysFailWithP2002?: boolean;
} = {}) {
  const orders: StoredOrder[] = (options.initialOrders ?? []).map((o, idx) => ({
    id: `seed-${idx + 1}`,
    orderNumber: o.orderNumber,
    createdAt: o.createdAt ?? new Date(Date.now() - (1000 - idx) * 1000),
    subtotal: 1000,
    shippingFee: 150,
    taxAmount: 207,
    grandTotal: 1357,
    status: 'PENDING_PAYMENT',
    paymentMethod: 'SIMULATED_PAYMENT',
    items: [],
    address: null,
    statusHistory: [],
  }));

  let lockChain: Promise<void> = Promise.resolve();
  let barrierArrivals = 0;
  let releaseBarrier: (() => void) | null = null;
  const barrierPromise =
    options.forceRaceBarrierCount && options.forceRaceBarrierCount > 1
      ? new Promise<void>((resolve) => {
          releaseBarrier = resolve;
        })
      : null;

  const prismaMock = {
    product: {
      findFirst: async () => ({ sku: 'VISITING_CARD' }),
    },
    $transaction: async <T>(fn: (tx: any) => Promise<T>): Promise<T> => {
      const executeTx = async () => {
        const tx = {
          ...(options.useAdvisoryLock
            ? {
                $executeRaw: async () => 1,
              }
            : {}),
          order: {
            count: async () => {
              const snapshotCount = orders.length;
              if (barrierPromise && barrierArrivals < (options.forceRaceBarrierCount ?? 0)) {
                barrierArrivals++;
                if (barrierArrivals >= (options.forceRaceBarrierCount ?? 0)) {
                  releaseBarrier?.();
                }
                await barrierPromise;
              }
              return snapshotCount;
            },
            findMany: async () =>
              [...orders]
                .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
                .slice(0, 10)
                .map((o) => ({ orderNumber: o.orderNumber })),
            create: async (args: any) => {
              if (options.alwaysFailWithP2002) {
                throw createUniqueOrderNumberError(['order_number']);
              }

              const { orderNumber } = args.data;
              if (orders.some((o) => o.orderNumber === orderNumber)) {
                throw createUniqueOrderNumberError(['order_number']);
              }

              const created: StoredOrder = {
                id: `order-${orders.length + 1}`,
                orderNumber,
                createdAt: new Date(),
                subtotal: args.data.subtotal,
                shippingFee: args.data.shippingFee,
                taxAmount: args.data.taxAmount,
                grandTotal: args.data.grandTotal,
                status: args.data.status,
                paymentMethod: args.data.paymentMethod,
                items: args.data.items?.create ?? [],
                address: args.data.address?.create ?? null,
                statusHistory: args.data.statusHistory?.create ? [args.data.statusHistory.create] : [],
              };
              orders.push(created);
              return created;
            },
          },
        };

        return fn(tx);
      };

      if (options.useAdvisoryLock) {
        const run = lockChain.then(executeTx);
        lockChain = run.then(
          () => undefined,
          () => undefined
        );
        return run;
      }

      return executeTx();
    },
  };

  return { prismaMock, orders };
}

test('parseOrderSequence and formatOrderNumber handle PXP-2026-XXXX format', () => {
  assert.equal(formatOrderNumber(1001), 'PXP-2026-1001');
  assert.equal(formatOrderNumber(10000), 'PXP-2026-10000');
  assert.equal(parseOrderSequence('PXP-2026-1001'), 1001);
  assert.equal(parseOrderSequence('PXP-2026-1051'), 1051);
  assert.equal(parseOrderSequence('INVALID'), null);
  assert.equal(parseOrderSequence(null), null);
});

test('isOrderNumberUniqueViolation only matches P2002 on order_number/orderNumber', () => {
  assert.equal(isOrderNumberUniqueViolation(createUniqueOrderNumberError(['order_number'])), true);
  assert.equal(isOrderNumberUniqueViolation(createUniqueOrderNumberError(['orderNumber'])), true);
  assert.equal(isOrderNumberUniqueViolation(createUniqueOrderNumberError('orders_order_number_key')), true);
  assert.equal(isOrderNumberUniqueViolation(createUniqueOrderNumberError(['email'])), false);
  assert.equal(isOrderNumberUniqueViolation({ code: 'P2025' }), false);
  assert.equal(isOrderNumberUniqueViolation(new Error('boom')), false);
});

test('createOrderWithUniqueNumber avoids collision when existing orders have count gaps', async () => {
  const { prismaMock } = createInMemoryOrderPrisma({
    initialOrders: [{ orderNumber: 'PXP-2026-1001' }, { orderNumber: 'PXP-2026-1005' }],
    useAdvisoryLock: true,
  });

  const created = await createOrderWithUniqueNumber(prismaMock, (orderNumber) => ({
    data: { orderNumber, subtotal: 100, shippingFee: 0, taxAmount: 18, grandTotal: 118, status: 'PENDING_PAYMENT', paymentMethod: 'SIMULATED_PAYMENT' },
  }));

  assert.equal(created.orderNumber, 'PXP-2026-1006');
});

test('createOrderWithUniqueNumber serializes concurrent requests with advisory lock', async () => {
  const { prismaMock } = createInMemoryOrderPrisma({ useAdvisoryLock: true });

  const results = await Promise.all(
    Array.from({ length: 10 }, () =>
      createOrderWithUniqueNumber(prismaMock, (orderNumber) => ({
        data: { orderNumber, subtotal: 500, shippingFee: 150, taxAmount: 117, grandTotal: 767, status: 'PENDING_PAYMENT', paymentMethod: 'SIMULATED_PAYMENT' },
      }))
    )
  );

  const orderNumbers = results.map((r) => r.orderNumber);
  assert.equal(new Set(orderNumbers).size, 10);
  assert.deepEqual(
    orderNumbers,
    Array.from({ length: 10 }, (_, i) => `PXP-2026-${1001 + i}`)
  );
});

test('createOrderWithUniqueNumber retries and succeeds when concurrent transactions collide on P2002', async () => {
  const { prismaMock } = createInMemoryOrderPrisma({
    useAdvisoryLock: false,
    forceRaceBarrierCount: 3,
  });

  const results = await Promise.all(
    Array.from({ length: 3 }, () =>
      createOrderWithUniqueNumber(prismaMock, (orderNumber) => ({
        data: { orderNumber, subtotal: 500, shippingFee: 150, taxAmount: 117, grandTotal: 767, status: 'PENDING_PAYMENT', paymentMethod: 'SIMULATED_PAYMENT' },
      }))
    )
  );

  const orderNumbers = results.map((r) => r.orderNumber).sort();
  assert.equal(new Set(orderNumbers).size, 3);
  assert.deepEqual(orderNumbers, ['PXP-2026-1001', 'PXP-2026-1002', 'PXP-2026-1003']);
});

test('createOrderWithUniqueNumber throws OrderNumberCollisionError when retries are exhausted', async () => {
  const { prismaMock } = createInMemoryOrderPrisma({ alwaysFailWithP2002: true });

  await assert.rejects(
    () =>
      createOrderWithUniqueNumber(
        prismaMock,
        (orderNumber) => ({ data: { orderNumber } }),
        { maxAttempts: 3 }
      ),
    OrderNumberCollisionError
  );
});

test('POST /api/v1/orders handles concurrent checkouts without duplicate order numbers or 500s', async () => {
  const { prismaMock } = createInMemoryOrderPrisma({
    useAdvisoryLock: false,
    forceRaceBarrierCount: 2,
  });

  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    (req as any).session = { customerId: 'cust-1' };
    (req as any).sessionID = 'sess-1';
    next();
  });
  app.use(
    '/api/v1/orders',
    createOrdersRouter({
      prisma: prismaMock as unknown as PrismaClient,
      loadCart: async () => [
        {
          id: 'cart-item-1',
          productId: 'prod-1',
          productName: 'Visiting Cards',
          quantity: 100,
          unitPrice: 5,
          total: 500,
          options: {},
          artworkFileId: 'art-1',
        },
      ],
      clearCartKey: async () => undefined,
      preflightService: {
        inspectArtwork: async () => ({
          status: 'PASSED',
          dpi: 300,
          bleedCompliant: true,
          warnings: [],
          errors: [],
        }) as any,
      },
      emailAdapter: { sendEmail: async () => undefined },
    })
  );

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const { port } = server.address() as AddressInfo;
    const payload = {
      customerName: 'Aarav Sharma',
      customerEmail: 'aarav@example.com',
      customerPhone: '9876543210',
      shippingAddress: {
        street: '12 MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560001',
      },
      shippingMethod: 'standard',
    };

    const responses = await Promise.all([
      fetch(`http://127.0.0.1:${port}/api/v1/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
      fetch(`http://127.0.0.1:${port}/api/v1/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    ]);

    assert.equal(responses[0].status, 201);
    assert.equal(responses[1].status, 201);

    const bodies = (await Promise.all(responses.map((r) => r.json()))) as Array<{ orderNumber: string }>;
    const orderNumbers = bodies.map((b) => b.orderNumber).sort();
    assert.equal(new Set(orderNumbers).size, 2);
    assert.deepEqual(orderNumbers, ['PXP-2026-1001', 'PXP-2026-1002']);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
});

test('POST /api/v1/orders returns 409 instead of 500 when order-number collisions exhaust retries', async () => {
  const { prismaMock } = createInMemoryOrderPrisma({ alwaysFailWithP2002: true });

  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    (req as any).session = { customerId: 'cust-1' };
    (req as any).sessionID = 'sess-1';
    next();
  });
  app.use(
    '/api/v1/orders',
    createOrdersRouter({
      prisma: prismaMock as unknown as PrismaClient,
      loadCart: async () => [
        {
          id: 'cart-item-1',
          productId: 'prod-1',
          productName: 'Visiting Cards',
          quantity: 100,
          unitPrice: 5,
          total: 500,
          options: {},
          artworkFileId: 'art-1',
        },
      ],
      clearCartKey: async () => undefined,
      preflightService: {
        inspectArtwork: async () => ({
          status: 'PASSED',
          dpi: 300,
          bleedCompliant: true,
          warnings: [],
          errors: [],
        }) as any,
      },
      emailAdapter: { sendEmail: async () => undefined },
    })
  );

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const { port } = server.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: 'Aarav Sharma',
        customerEmail: 'aarav@example.com',
        customerPhone: '9876543210',
        shippingAddress: {
          street: '12 MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560001',
        },
        shippingMethod: 'standard',
      }),
    });

    assert.equal(response.status, 409);
    const body = (await response.json()) as { error: string };
    assert.match(body.error, /conflict/i);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
});

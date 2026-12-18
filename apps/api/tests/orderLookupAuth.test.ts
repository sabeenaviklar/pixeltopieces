import test from 'node:test';
import assert from 'node:assert/strict';
import express, { Request, Response, NextFunction } from 'express';
import type { AddressInfo } from 'node:net';
import type { PrismaClient } from '@prisma/client';
import { createOrdersRouter } from '../src/routes/orders';

const SAMPLE_ORDER = {
  id: 'order-123',
  orderNumber: 'PXP-2026-1001',
  customerId: 'customer-owner-1',
  customerEmail: 'owner@example.com',
  customerName: 'Aarav Sharma',
  customerPhone: '9876543210',
  status: 'PENDING_PAYMENT',
  subtotal: 1000,
  shippingFee: 150,
  taxAmount: 207,
  grandTotal: 1357,
  shippingMethod: 'standard',
  paymentMethod: 'SIMULATED_PAYMENT',
  paymentId: 'pay_secret_123',
  gatewayOrderId: 'gw_order_123',
  paymentSignature: 'sig_secret_123',
  carrier: 'BlueDart',
  trackingNumber: 'BD123456789',
  shippedAt: null,
  createdAt: new Date('2026-12-18T10:00:00.000Z'),
  updatedAt: new Date('2026-12-18T10:00:00.000Z'),
  items: [
    {
      id: 'item-1',
      productId: 'prod-1',
      productName: 'Visiting Cards',
      sku: 'VISITING_CARD',
      quantity: 100,
      unitPrice: 10,
      totalPrice: 1000,
      options: {},
      artworkFileId: 'art-1',
      backArtworkFileId: null,
      printPdfFileId: null,
      preflightReport: null,
    },
  ],
  address: {
    street: '12 MG Road',
    landmark: 'Near Metro',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    gstin: '29ABCDE1234F1Z5',
  },
  statusHistory: [],
};

function createMockPrisma(ordersById: Record<string, typeof SAMPLE_ORDER>) {
  return {
    order: {
      findUnique: async ({ where }: { where: { id: string } }) => ordersById[where.id] ?? null,
    },
  } as unknown as PrismaClient;
}

async function withServer(
  app: express.Express,
  run: (baseUrl: string) => Promise<void>
): Promise<void> {
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const { port } = server.address() as AddressInfo;
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

test('GET /api/v1/orders/:orderId rejects unauthenticated requests with 401 and no order data', async () => {
  const app = express();
  app.use(
    '/api/v1/orders',
    createOrdersRouter({
      prisma: createMockPrisma({ [SAMPLE_ORDER.id]: SAMPLE_ORDER }),
    })
  );

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/orders/${SAMPLE_ORDER.id}`);
    assert.equal(res.status, 401);

    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.error, 'Unauthorized: Please log in');
    assert.equal(body.customerEmail, undefined);
    assert.equal(body.customerPhone, undefined);
    assert.equal(body.address, undefined);
    assert.equal(body.orderNumber, undefined);
  });
});

test('GET /api/v1/orders/:orderId rejects wrong-owner requests with 403 and no sensitive data', async () => {
  const app = express();
  const fakeAuth = (req: Request, _res: Response, next: NextFunction) => {
    req.customer = {
      id: 'customer-other-2',
      email: 'other@example.com',
      name: 'Other User',
      role: 'CUSTOMER',
      created_at: new Date(),
    };
    next();
  };

  app.use(
    '/api/v1/orders',
    createOrdersRouter({
      prisma: createMockPrisma({ [SAMPLE_ORDER.id]: SAMPLE_ORDER }),
      requireAuth: fakeAuth,
    })
  );

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/orders/${SAMPLE_ORDER.id}`);
    assert.equal(res.status, 403);

    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.error, 'Forbidden: You do not have access to this order');
    assert.equal(body.customerEmail, undefined);
    assert.equal(body.customerPhone, undefined);
    assert.equal(body.address, undefined);
    assert.equal(body.paymentId, undefined);
  });
});

test('GET /api/v1/orders/:orderId rejects customer access to unowned/guest orders with 403', async () => {
  const guestOrder = { ...SAMPLE_ORDER, id: 'guest-order-1', customerId: null as unknown as string };
  const app = express();
  const fakeAuth = (req: Request, _res: Response, next: NextFunction) => {
    req.customer = {
      id: 'customer-owner-1',
      email: 'owner@example.com',
      name: 'Aarav Sharma',
      role: 'CUSTOMER',
      created_at: new Date(),
    };
    next();
  };

  app.use(
    '/api/v1/orders',
    createOrdersRouter({
      prisma: createMockPrisma({ [guestOrder.id]: guestOrder }),
      requireAuth: fakeAuth,
    })
  );

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/orders/${guestOrder.id}`);
    assert.equal(res.status, 403);
  });
});

test('GET /api/v1/orders/:orderId allows the owning customer to retrieve full order details', async () => {
  const app = express();
  const fakeAuth = (req: Request, _res: Response, next: NextFunction) => {
    req.customer = {
      id: SAMPLE_ORDER.customerId,
      email: SAMPLE_ORDER.customerEmail,
      name: SAMPLE_ORDER.customerName,
      role: 'CUSTOMER',
      created_at: new Date(),
    };
    next();
  };

  app.use(
    '/api/v1/orders',
    createOrdersRouter({
      prisma: createMockPrisma({ [SAMPLE_ORDER.id]: SAMPLE_ORDER }),
      requireAuth: fakeAuth,
    })
  );

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/orders/${SAMPLE_ORDER.id}`);
    assert.equal(res.status, 200);

    const body = (await res.json()) as Record<string, any>;
    assert.equal(body.id, SAMPLE_ORDER.id);
    assert.equal(body.orderNumber, SAMPLE_ORDER.orderNumber);
    assert.equal(body.customerEmail, SAMPLE_ORDER.customerEmail);
    assert.equal(body.address?.gstin, SAMPLE_ORDER.address.gstin);
    assert.equal(body.items.length, 1);
  });
});

test('GET /api/v1/orders/:orderId allows ADMIN users to retrieve any order', async () => {
  const app = express();
  const fakeAdminAuth = (req: Request, _res: Response, next: NextFunction) => {
    req.customer = {
      id: 'admin-1',
      email: 'admin@pixeltopieces.com',
      name: 'Press Admin',
      role: 'ADMIN',
      created_at: new Date(),
    };
    next();
  };

  app.use(
    '/api/v1/orders',
    createOrdersRouter({
      prisma: createMockPrisma({ [SAMPLE_ORDER.id]: SAMPLE_ORDER }),
      requireAuth: fakeAdminAuth,
    })
  );

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/orders/${SAMPLE_ORDER.id}`);
    assert.equal(res.status, 200);

    const body = (await res.json()) as Record<string, any>;
    assert.equal(body.id, SAMPLE_ORDER.id);
    assert.equal(body.orderNumber, SAMPLE_ORDER.orderNumber);
  });
});

test('GET /api/v1/orders/:orderId returns 404 when order does not exist for authenticated user', async () => {
  const app = express();
  const fakeAuth = (req: Request, _res: Response, next: NextFunction) => {
    req.customer = {
      id: SAMPLE_ORDER.customerId,
      email: SAMPLE_ORDER.customerEmail,
      name: SAMPLE_ORDER.customerName,
      role: 'CUSTOMER',
      created_at: new Date(),
    };
    next();
  };

  app.use(
    '/api/v1/orders',
    createOrdersRouter({
      prisma: createMockPrisma({}),
      requireAuth: fakeAuth,
    })
  );

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/orders/non-existent-id`);
    assert.equal(res.status, 404);
  });
});

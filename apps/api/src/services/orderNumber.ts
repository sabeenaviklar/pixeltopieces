export const ORDER_NUMBER_PREFIX = 'PXP-2026-';
export const ORDER_NUMBER_START = 1001;
const ORDER_NUMBER_LOCK_KEY = 74839201;
const DEFAULT_MAX_ATTEMPTS = 5;

export interface OrderNumberTransactionClient {
  order: {
    count: () => Promise<number>;
    findMany: (args: {
      where: { orderNumber: { startsWith: string } };
      orderBy: { createdAt: 'desc' };
      take: number;
      select: { orderNumber: true };
    }) => Promise<Array<{ orderNumber: string }>>;
    create: (args: any) => Promise<any>;
  };
  $executeRaw?: (query: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;
}

export interface OrderNumberPrismaClient {
  $transaction: <T>(fn: (tx: OrderNumberTransactionClient) => Promise<T>) => Promise<T>;
}

export class OrderNumberCollisionError extends Error {
  readonly code = 'ORDER_NUMBER_COLLISION';

  constructor(message = 'Unable to allocate a unique order number after multiple attempts') {
    super(message);
    this.name = 'OrderNumberCollisionError';
  }
}

export function parseOrderSequence(orderNumber: string | null | undefined): number | null {
  if (!orderNumber) return null;
  const match = /^PXP-\d{4}-(\d+)$/.exec(orderNumber);
  if (!match) return null;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatOrderNumber(sequence: number): string {
  return `${ORDER_NUMBER_PREFIX}${String(sequence).padStart(4, '0')}`;
}

export function isOrderNumberUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { code?: unknown; meta?: { target?: unknown } };
  if (record.code !== 'P2002') return false;

  const target = record.meta?.target;
  if (target === undefined || target === null) {
    return true;
  }
  if (Array.isArray(target)) {
    return target.some(
      (item) => typeof item === 'string' && (item.includes('orderNumber') || item.includes('order_number'))
    );
  }
  if (typeof target === 'string') {
    return target.includes('orderNumber') || target.includes('order_number');
  }
  return false;
}

/**
 * Generates a unique formatted order number and persists the order inside a
 * transaction. Uses a PostgreSQL transaction-scoped advisory lock when
 * available to serialize number allocation across concurrent checkouts, and
 * retries on Prisma unique-constraint violations (P2002) as a fallback.
 */
export async function createOrderWithUniqueNumber<TOrder = any>(
  prismaClient: OrderNumberPrismaClient,
  buildCreateArgs: (orderNumber: string) => any,
  options: { maxAttempts?: number } = {}
): Promise<TOrder> {
  const maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  let lastAttemptedSeq: number | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await prismaClient.$transaction(async (tx) => {
        if (typeof tx.$executeRaw === 'function') {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(${ORDER_NUMBER_LOCK_KEY})`;
        }

        const [existingCount, recentOrders] = await Promise.all([
          tx.order.count(),
          tx.order.findMany({
            where: { orderNumber: { startsWith: ORDER_NUMBER_PREFIX } },
            orderBy: { createdAt: 'desc' },
            take: 10,
            select: { orderNumber: true },
          }),
        ]);

        let maxExistingSeq = 0;
        for (const row of recentOrders) {
          const seq = parseOrderSequence(row.orderNumber);
          if (seq !== null && seq > maxExistingSeq) {
            maxExistingSeq = seq;
          }
        }

        const nextSeq = Math.max(
          ORDER_NUMBER_START + existingCount,
          maxExistingSeq + 1,
          (lastAttemptedSeq ?? 0) + 1
        );
        lastAttemptedSeq = nextSeq;

        const orderNumber = formatOrderNumber(nextSeq);
        return (await tx.order.create(buildCreateArgs(orderNumber))) as TOrder;
      });
    } catch (err) {
      if (isOrderNumberUniqueViolation(err)) {
        if (attempt === maxAttempts - 1) {
          throw new OrderNumberCollisionError();
        }
        continue;
      }
      throw err;
    }
  }

  throw new OrderNumberCollisionError();
}


import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

const TOKEN_EXPIRY_SECONDS = 24 * 60 * 60;

const getSecret = (): string | null => {
  const secret = process.env.SESSION_SECRET;

  // Never fall back to a publicly known development secret.
  if (!secret || secret.length < 32) {
    return null;
  }

  return secret;
};

export interface AuthenticatedCustomer {
  id: string;
  email: string;
  name: string | null;
  role: string;
  created_at: Date;
}

interface TokenPayload {
  customerId: string;
  email: string;
  iat: number;
  exp: number;
}

declare global {
  namespace Express {
    interface Request {
      customer?: AuthenticatedCustomer;
    }
  }
}

export function createToken(payload: {
  customerId: string;
  email: string;
}): string {
  const secret = getSecret();

  if (!secret) {
    throw new Error(
      'SESSION_SECRET must be configured with at least 32 characters'
    );
  }

  const now = Math.floor(Date.now() / 1000);

  const tokenPayload: TokenPayload = {
    ...payload,
    iat: now,
    exp: now + TOKEN_EXPIRY_SECONDS,
  };

  const data = Buffer.from(
    JSON.stringify(tokenPayload)
  ).toString('base64url');

  const signature = crypto
    .createHmac('sha256', secret)
    .update(data)
    .digest('base64url');

  return `${data}.${signature}`;
}

export function verifyToken(token: string): TokenPayload | null {
  const secret = getSecret();

  if (!secret || typeof token !== 'string') {
    return null;
  }

  const parts = token.split('.');

  if (parts.length !== 2) {
    return null;
  }

  const [data, signature] = parts;

  if (!data || !signature) {
    return null;
  }

  try {
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(data)
      .digest('base64url');

    const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
    const actualBuffer = Buffer.from(signature, 'utf8');

    // Constant-time signature comparison.
    if (
      actualBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(actualBuffer, expectedBuffer)
    ) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(data, 'base64url').toString('utf8')
    ) as Partial<TokenPayload>;

    // Validate required payload fields.
    if (
      typeof decoded.customerId !== 'string' ||
      decoded.customerId.length === 0 ||
      typeof decoded.email !== 'string' ||
      !Number.isInteger(decoded.iat) ||
      !Number.isInteger(decoded.exp)
    ) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);

    if (
      decoded.exp! <= now ||
      decoded.iat! > now ||
      decoded.exp! <= decoded.iat!
    ) {
      return null;
    }

    return decoded as TokenPayload;
  } catch {
    return null;
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  // 1. Check Bearer token in Authorization header.
  const authHeader = req.headers['authorization'];

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    const verified = verifyToken(token);

    if (verified) {
      try {
        const customer = await prisma.customer.findUnique({
          where: { id: verified.customerId },
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            created_at: true,
          },
        });

        // Ensure the token still identifies the same account.
        if (customer && customer.email === verified.email) {
          req.customer = customer;
          return next();
        }
      } catch (err) {
        console.error('requireAuth token db lookup error:', err);
      }
    }
  }

  // 2. Check session cookie.
  const customerId = req.session?.customerId;

  if (!customerId) {
    res.status(401).json({
      error: 'Unauthorized: Please log in',
    });
    return;
  }

  try {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        created_at: true,
      },
    });

    if (!customer) {
      req.session.destroy(() => {});

      res.status(401).json({
        error: 'Unauthorized: Please log in',
      });
      return;
    }

    req.customer = customer;
    next();
  } catch (error) {
    console.error('requireAuth error:', error);

    res.status(500).json({
      error: 'Internal server error',
    });
  }
}

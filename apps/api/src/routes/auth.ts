import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { requireAuth, createToken } from '../middleware/requireAuth';
import { mergeGuestCart } from './cart';

const router = Router();
const prisma = new PrismaClient();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validatePassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

// POST /api/v1/auth/register (API / B2B Commercial Token Registration)
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, companyName, contactPerson, name, phone } = req.body;

    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: 'Invalid email address' });
      return;
    }

    if (!password || !validatePassword(password)) {
      res.status(400).json({
        error: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number',
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const displayName = contactPerson || name || companyName || null;

    const existingCustomer = await prisma.customer.findUnique({
      where: { email: normalizedEmail },
    });

    // An address that is already taken must not yield a token: this request never
    // proved ownership of the account, so it is not a login. Callers that already
    // have an account go through /login, which compares the password hash.
    if (existingCustomer) {
      res.status(409).json({
        error: 'Email already registered. Please log in at /api/v1/auth/login to obtain a token',
      });
      return;
    }

    const password_hash = await bcrypt.hash(password, 12);
    const customer = await prisma.customer.create({
      data: {
        email: normalizedEmail,
        password_hash,
        name: typeof displayName === 'string' && displayName.trim().length > 0 ? displayName.trim() : null,
      },
    });

    const token = createToken({ customerId: customer.id, email: customer.email });
    res.status(201).json({
      token,
      customer: {
        id: customer.id,
        email: customer.email,
        name: customer.name,
        role: customer.role || 'CUSTOMER',
      },
    });
  } catch (error) {
    // Two concurrent registrations for the same address can both pass the lookup
    // above; the unique index rejects the slower one. Treat that as a duplicate.
    if ((error as { code?: string })?.code === 'P2002') {
      res.status(409).json({
        error: 'Email already registered. Please log in at /api/v1/auth/login to obtain a token',
      });
      return;
    }

    console.error('Registration error:', error);
    res.status(500).json({ error: 'Failed to register account' });
  }
});

// POST /api/v1/auth/signup (Web Cookie Session Signup)
router.post('/signup', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name } = req.body;

    // Validate fields
    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: 'Invalid email address' });
      return;
    }

    if (!password || !validatePassword(password)) {
      res.status(400).json({
        error: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number',
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check duplicate email
    const existingCustomer = await prisma.customer.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingCustomer) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }

    // Hash password with bcrypt cost 12
    const password_hash = await bcrypt.hash(password, 12);

    // Create customer
    const customer = await prisma.customer.create({
      data: {
        email: normalizedEmail,
        password_hash,
        name: typeof name === 'string' && name.trim().length > 0 ? name.trim() : null,
      },
    });

    // Capture guest session ID before session regeneration
    const guestSessionId = req.sessionID;

    // Regenerate session upon signup for consistency and defense against session fixation
    req.session.regenerate(async (err) => {
      if (err) {
        console.error('Session regenerate error on signup:', err);
        res.status(500).json({ error: 'Failed to establish session' });
        return;
      }

      req.session.customerId = customer.id;

      // Merge guest cart if items existed
      if (guestSessionId) {
        try {
          await mergeGuestCart(guestSessionId, customer.id);
        } catch (mergeErr) {
          console.error('[Cart Merge] Error merging guest cart on signup:', mergeErr);
        }
      }

      req.session.save((saveErr) => {
        if (saveErr) {
          console.error('Session save error on signup:', saveErr);
          res.status(500).json({ error: 'Failed to establish session' });
          return;
        }
        res.status(201).json({
          id: customer.id,
          email: customer.email,
          name: customer.name,
          role: customer.role || 'CUSTOMER',
          created_at: customer.created_at.toISOString(),
        });
      });
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/v1/auth/login
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const customer = await prisma.customer.findUnique({
      where: { email: normalizedEmail },
    });

    if (!customer) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const passwordMatch = await bcrypt.compare(password, customer.password_hash);
    if (!passwordMatch) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const guestSessionId = req.sessionID;

    req.session.regenerate(async (err) => {
      if (err) {
        console.error('Session regenerate error on login:', err);
        res.status(500).json({ error: 'Failed to establish session' });
        return;
      }

      req.session.customerId = customer.id;

      if (guestSessionId) {
        try {
          await mergeGuestCart(guestSessionId, customer.id);
        } catch (mergeErr) {
          console.error('[Cart Merge] Error merging guest cart on login:', mergeErr);
        }
      }

      req.session.save((saveErr) => {
        if (saveErr) {
          console.error('Session save error on login:', saveErr);
          res.status(500).json({ error: 'Failed to establish session' });
          return;
        }
        res.status(200).json({
          id: customer.id,
          email: customer.email,
          name: customer.name,
          role: customer.role || 'CUSTOMER',
          created_at: customer.created_at.toISOString(),
        });
      });
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/v1/auth/logout
router.post('/logout', (req: Request, res: Response): Promise<void> => {
  return new Promise<void>((resolve) => {
    if (!req.session) {
      res.clearCookie('pxp_session');
      res.status(200).json({ message: 'Logged out successfully' });
      resolve();
      return;
    }

    req.session.destroy((err) => {
      if (err) {
        console.error('Session destroy error on logout:', err);
        res.status(500).json({ error: 'Failed to log out' });
        resolve();
        return;
      }
      res.clearCookie('pxp_session');
      res.status(200).json({ message: 'Logged out successfully' });
      resolve();
    });
  });
});

// GET /api/v1/auth/me
router.get('/me', requireAuth, (req: Request, res: Response): void => {
  if (!req.customer) {
    res.status(401).json({ error: 'Unauthorized: Please log in' });
    return;
  }

  res.status(200).json({
    id: req.customer.id,
    email: req.customer.email,
    name: req.customer.name,
    role: req.customer.role || 'CUSTOMER',
    created_at: req.customer.created_at.toISOString(),
  });
});

export default router;

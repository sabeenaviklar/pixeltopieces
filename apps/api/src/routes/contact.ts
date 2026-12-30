import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { MailhogEmailAdapter } from '../infrastructure/adapters/MailhogEmailAdapter';

const router = Router();
const emailAdapter = new MailhogEmailAdapter();

const ALLOWED_QUANTITY_RANGES = ['1-100', '101-500', '501-1000', '1000+'] as const;

const sanitizeHeaderValue = (value: string): string =>
  value.replace(/[\r\n\x00-\x1f\x7f]+/g, ' ').trim();

const contactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120, 'Name must be 120 characters or fewer'),
  email: z.string().trim().email('Valid email is required').max(254, 'Email must be 254 characters or fewer'),
  company: z.string().trim().min(1, 'Company is required').max(150, 'Company must be 150 characters or fewer'),
  quantityRange: z.enum(ALLOWED_QUANTITY_RANGES, {
    errorMap: () => ({ message: 'Please select a valid quantity range' }),
  }),
  message: z.string().trim().min(1, 'Message is required').max(2000, 'Message must be 2000 characters or fewer'),
});

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const parseResult = contactSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({
        error: 'Validation error',
        details: parseResult.error.flatten(),
      });
      return;
    }

    const { name, email, company, quantityRange, message } = parseResult.data;

    const emailBody = [
      `New Commercial Production Inquiry`,
      `---------------------------------`,
      `Sender Name: ${name}`,
      `Work Email: ${email}`,
      `Company: ${company}`,
      `Target Quantity: ${quantityRange}`,
      ``,
      `Message:`,
      message,
    ].join('\n');

    await emailAdapter.sendEmail(
      'teampixeltopieces@gmail.com',
      `New Commercial Production Inquiry - ${sanitizeHeaderValue(company)}`,
      emailBody,
      'no-reply@pixeltopieces.local'
    );

    res.status(200).json({ message: 'Inquiry sent successfully' });
  } catch (err: any) {
    console.error('Contact route error:', err);
    res.status(500).json({ error: 'Failed to process inquiry' });
  }
});

export default router;

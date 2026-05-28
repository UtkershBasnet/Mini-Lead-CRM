import { Request, Response, NextFunction } from 'express';
import { z, ZodType, ZodError } from 'zod';

export const validate = (schema: ZodType) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      return next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          error: 'Validation failed',
          details: error.issues.map((e: any) => ({ path: e.path.join('.'), message: e.message }))
        });
      }
      return res.status(400).json({ error: 'Invalid request data' });
    }
  };
};

// Schemas
export const createLeadSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required'),
    email: z.email('Must be a valid email format'),
    phone: z.string().optional(),
    source: z.string().optional(),
  }),
});

export const updateLeadSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required').optional(),
    email: z.email('Must be a valid email format').optional(),
    phone: z.string().optional(),
    source: z.string().optional(),
  }),
});

export const statusUpdateSchema = z.object({
  body: z.object({
    status: z.enum(['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'LOST']),
  }),
});

export const bulkCreateLeadSchema = z.object({
  body: z.array(
    z.object({
      name: z.string().min(1, 'Name is required'),
      email: z.email('Must be a valid email format'),
      phone: z.string().optional(),
      source: z.string().optional(),
    })
  ).min(1, 'Array must contain at least one lead'),
});

export const bulkUpdateLeadSchema = z.object({
  body: z.array(
    z.object({
      id: z.uuid('Invalid UUID format'),
      name: z.string().min(1, 'Name is required').optional(),
      email: z.email('Must be a valid email format').optional(),
      phone: z.string().optional(),
      source: z.string().optional(),
    })
  ).min(1, 'Array must contain at least one lead'),
});

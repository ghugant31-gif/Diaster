import type { NextFunction, Request, Response } from 'express';
import { z, type ZodSchema } from 'zod';

const cleanText = (maxLen: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(maxLen)
    .transform((val) => val.replace(/[<>]/g, ''));

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(80)
    .transform((val) => val.replace(/[<>]/g, '')),
  email: z
    .string()
    .trim()
    .email('Valid email address is required.')
    .max(160)
    .toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  role: z
    .enum(['Incident Commander', 'GIS Analyst', 'Field Responder', 'Relief Coordinator'])
    .default('Incident Commander'),
  organization: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((val) =>
      val && val.length > 0 ? val.replace(/[<>]/g, '') : 'Regional Emergency Command'
    ),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Valid email address is required.')
    .max(160)
    .toLowerCase(),
  password: z.string().min(1, 'Password is required.').max(128),
});

export const analyzeRequestSchema = z.object({
  imageBase64: z
    .string()
    .min(32, 'Valid base64 image or video keyframe payload is required.')
    .max(25 * 1024 * 1024),
  mimeType: z
    .string()
    .trim()
    .regex(/^image\/(jpeg|jpg|png|webp|tiff)$/, 'Unsupported image MIME type.'),
  disasterType: z
    .enum(['Flood', 'Earthquake', 'Cyclone', 'Landslide', 'Urban Fire'])
    .default('Flood'),
  mediaType: z
    .enum(['satellite_image', 'drone_image', 'drone_video'])
    .default('satellite_image'),
  sector: cleanText(120).default('Uploaded Sector'),
});

export const incidentsQuerySchema = z.object({
  disasterType: z
    .enum(['Flood', 'Earthquake', 'Cyclone', 'Landslide', 'Urban Fire'])
    .optional(),
  severity: z.enum(['Low', 'Moderate', 'High', 'Critical']).optional(),
  search: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((val) => (val ? val.replace(/[<>]/g, '') : undefined)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? Number.parseInt(val, 10) : 50))
    .refine((n) => Number.isFinite(n) && n >= 1 && n <= 100, {
      message: 'Limit must be an integer between 1 and 100.',
    }),
});

export const createIncidentSchema = z.object({
  incident: z
    .object({
      id: cleanText(64),
      title: cleanText(160),
      sector: cleanText(120),
      disasterType: z.enum(['Flood', 'Earthquake', 'Cyclone', 'Landslide', 'Urban Fire']),
      severity: z.enum(['Low', 'Moderate', 'High', 'Critical']),
      dataOrigin: z.enum(['DEMO DATA', 'LIVE GEMINI AI', 'USER UPLOAD']),
    })
    .passthrough(),
});

export const updateRecommendationSchema = z.object({
  status: z.enum([
    'Pending Personnel Approval',
    'Approved for Dispatch',
    'Field Verification Requested',
    'Held / Rejected',
  ]),
});

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Invalid request payload.',
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
      return;
    }
    req.body = parsed.data;
    next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Invalid query parameters.',
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
      return;
    }
    res.locals.validatedQuery = parsed.data;
    next();
  };
}

import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z
    .string()
    .optional()
    .transform((val): number | string => {
      if (!val || val.trim() === '') return 3000;
      const num = Number(val);
      return Number.isInteger(num) && num >= 1 && num <= 65535 ? num : val;
    }),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL est obligatoire'),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET doit contenir au moins 32 caractères'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, 'JWT_REFRESH_SECRET doit contenir au moins 32 caractères'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  FRONTEND_URL: z.string().url().optional().default('http://localhost:5173'),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),

  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  STORAGE_LOCAL_DIR: z.string().default('./uploads'),
  UPLOAD_MAX_FILE_SIZE_MB: z.coerce.number().int().positive().max(100).default(10),

  S3_ENDPOINT: z.string().optional().default(''),
  S3_REGION: z.string().default('eu-west-3'),
  S3_BUCKET: z.string().default('bloom-crm'),
  S3_ACCESS_KEY: z.string().optional().default(''),
  S3_SECRET_KEY: z.string().optional().default(''),

  ENABLE_CRON_JOBS: z
    .enum(['true', 'false'])
    .default('true')
    .transform((val) => val === 'true'),

  MISTRAL_API_KEY: z.string().optional().default(''),
  MISTRAL_MODEL: z.string().default('mistral-small-latest'),
  MISTRAL_API_URL: z.string().url().default('https://api.mistral.ai/v1/chat/completions'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const formattedErrors = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  throw new Error(`Configuration environnement invalide :\n${formattedErrors}`);
}

export const env = parsed.data;
export type EnvConfig = typeof env;

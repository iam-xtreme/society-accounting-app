import { z } from 'zod';

const configSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  HOST: z.string().default('0.0.0.0'),
  CORS_ORIGIN: z.string(),

  DATABASE_URL: z.string().url(),
  DB_ADAPTER: z.enum(['postgres', 'supabase']).default('postgres'),

  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  GOOGLE_REDIRECT_URI: z.string().url(),

  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'),

  STORAGE_ADAPTER: z.enum(['google-drive', 'local']).default('google-drive'),
  ENCRYPTION_KEY: z.string().length(64),

  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error']).default('info'),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().default(10),
  REPORT_PDF_ENGINE: z.enum(['pdfkit', 'puppeteer']).default('pdfkit'),
});

export type AppConfig = z.infer<typeof configSchema>;

// Validate eagerly at module load — crash fast on misconfiguration
const result = configSchema.safeParse(process.env);
if (!result.success) {
  console.error('[config] Invalid environment configuration:');
  console.error(result.error.format());
  process.exit(1);
}

export const config: AppConfig = result.data;

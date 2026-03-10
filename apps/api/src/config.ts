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

let _config: AppConfig;

export function getConfig(): AppConfig {
  if (!_config) {
    const result = configSchema.safeParse(process.env);
    if (!result.success) {
      console.error('Invalid configuration:');
      console.error(result.error.format());
      process.exit(1);
    }
    _config = result.data;
  }
  return _config;
}

export const config = new Proxy({} as AppConfig, {
  get(_target, prop) {
    return getConfig()[prop as keyof AppConfig];
  },
});

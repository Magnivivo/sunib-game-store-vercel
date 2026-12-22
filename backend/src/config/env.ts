import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: process.env.NODE_ENV === 'test' });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CORS_ORIGIN: z.string().default('*'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  SMTP_FROM: z.string().default('Sunib Game Store <no-reply@sunibgamestore.com>'),
  BREVO_API_KEY: z.string().default(''),
});

export type ParsedEnv = z.infer<typeof envSchema>;

export class EnvConfig {
  private static instance: EnvConfig | null = null;
  private readonly config: ParsedEnv;

  private constructor() {
    const parsed = envSchema.safeParse(process.env);
    if (!parsed.success) {
      const details = parsed.error.issues
        .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
        .join('; ');
      throw new Error(`Invalid environment configuration: ${details}`);
    }
    this.config = parsed.data;
  }

  public static getInstance(): EnvConfig {
    if (!EnvConfig.instance) {
      EnvConfig.instance = new EnvConfig();
    }
    return EnvConfig.instance;
  }

  public get values(): ParsedEnv {
    return this.config;
  }

  public get isProduction(): boolean {
    return this.config.NODE_ENV === 'production';
  }

  public get isSmtpConfigured(): boolean {
    return Boolean(this.config.SMTP_HOST && this.config.SMTP_USER && this.config.SMTP_PASS);
  }

  public get isBrevoApiConfigured(): boolean {
    return Boolean(this.config.BREVO_API_KEY.trim());
  }
}

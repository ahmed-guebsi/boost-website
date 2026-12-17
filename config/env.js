import { z } from "zod";

try { process.loadEnvFile(); } catch { /* no .env file (normal in production) */ }

const schema = z.object({
  NODE_ENV: z.enum(["development", "production"]).default("development"),
  PORT: z.coerce.number().int().default(3000),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  SITE_NAME: z.string().min(1).default("YourBrand"),
  CURRENCY: z.string().length(3).default("USD"),
  DATA_DIR: z.string().default("./data"),
  DISCORD_WEBHOOK_URL: z
    .string()
    .regex(/^https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+$/),
  DISCORD_INVITE_URL: z.string().url(),
  BOOSTER_ROLE_ID: z.string().regex(/^\d{5,25}$/).optional(),
  TURNSTILE_SITE_KEY: z.string().min(1),
  TURNSTILE_SECRET: z.string().min(1),
  IP_HASH_SECRET: z.string().min(32),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error(
    "Invalid environment:\n" +
      parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n")
  );
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === "production";
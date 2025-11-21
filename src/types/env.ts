import { StaticDecode, Type as T } from "@sinclair/typebox";
import "dotenv/config";
import { LOG_LEVEL } from "@ubiquity-os/ubiquity-os-logger";

const NODE_ENV = {
  DEVELOPMENT: "development",
  PRODUCTION: "production",
  LOCAL: "local",
} as const;

/**
 * Define sensitive environment variables here.
 *
 * These are fed into the worker/workflow as `env` and are
 * taken from either `dev.vars` or repository secrets.
 * They are used with `process.env` but are type-safe.
 */
export const envSchema = T.Object({
  LOG_LEVEL: T.Optional(T.Enum(LOG_LEVEL, { default: LOG_LEVEL.INFO })),
  KERNEL_PUBLIC_KEY: T.Optional(T.String()),
  X25519_PRIVATE_KEY: T.String(),
  SUPABASE_URL: T.String(),
  SUPABASE_KEY: T.String(),
  NODE_ENV: T.Optional(T.Enum(NODE_ENV, { default: NODE_ENV.DEVELOPMENT })),
});

export type Env = StaticDecode<typeof envSchema>;

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { z } from "zod";

loadDotEnv();

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    PORT: z.coerce.number().int().positive().default(3001),
    GRIST_BASE_URL: z.string().url().default("http://localhost:47478"),
    GRIST_DOC_ID: z.string().min(1).default("nceSTA66Ku4mkG327FrE4e"),
    GRIST_API_KEY: z.string().min(1).default("dev-api-key"),
    PROCONNECT_ISSUER: z.string().url().optional(),
    PROCONNECT_CLIENT_ID: z.string().optional(),
    PROCONNECT_CLIENT_SECRET: z.string().optional(),
    SESSION_SECRET: z.string().min(32).default("dev-session-secret-at-least-32-chars!!")
  })
  .superRefine((value, context) => {
    if (value.NODE_ENV !== "production") {
      return;
    }

    for (const key of ["PROCONNECT_ISSUER", "PROCONNECT_CLIENT_ID", "PROCONNECT_CLIENT_SECRET"] as const) {
      if (!value[key]) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${key} is required when NODE_ENV=production`,
          path: [key]
        });
      }
    }
  });

export const env = envSchema.parse(process.env);
export type Env = z.infer<typeof envSchema>;

function loadDotEnv() {
  const envFile = resolve(process.cwd(), ".env");
  if (!existsSync(envFile)) {
    return;
  }

  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex <= 0) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();
    process.env[key] ??= value;
  }
}

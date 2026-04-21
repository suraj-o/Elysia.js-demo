// ── Typed, validated environment config ──────────────────────────────────────
function required(key: string): string {
  const val = Bun.env[key];
  if (!val) throw new Error(`Missing required env var: ${key}`);
  return val;
}

export const config = {
  env: (Bun.env.NODE_ENV ?? "development") as "development" | "production" | "test",
  port: parseInt(Bun.env.PORT ?? "3000"),
  host: Bun.env.HOST ?? "0.0.0.0",

  db: {
    url: Bun.env.DATABASE_URL ?? "./data/ecom.db",
  },

  jwt: {
    secret: Bun.env.JWT_SECRET ?? "dev-secret-change-in-production-xxxxx",
    expiresIn: Bun.env.JWT_EXPIRES_IN ?? "7d",
  },

  pagination: {
    defaultPageSize: parseInt(Bun.env.DEFAULT_PAGE_SIZE ?? "20"),
    maxPageSize: parseInt(Bun.env.MAX_PAGE_SIZE ?? "100"),
  },

  rateLimit: {
    max: parseInt(Bun.env.RATE_LIMIT_MAX ?? "100"),
    windowMs: parseInt(Bun.env.RATE_LIMIT_WINDOW ?? "60000"),
  },

  isDev: (Bun.env.NODE_ENV ?? "development") === "development",
  isProd: Bun.env.NODE_ENV === "production",
  isTest: Bun.env.NODE_ENV === "test",
} as const;

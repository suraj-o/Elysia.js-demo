import { Elysia, t } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { bearer } from "@elysiajs/bearer";
import { config } from "@/config/env";
import { AppError } from "@/common/utils/errors";
import type { JwtPayload } from "@/common/types/api.types";

// ── JWT plugin (shared across all modules) ───────────────────────────────────
export const jwtPlugin = new Elysia({ name: "jwt" }).use(
  jwt({
    name: "jwt",
    secret: config.jwt.secret,
    schema: t.Object({
      userId: t.String(),
      email: t.String(),
      role: t.Union([t.Literal("customer"), t.Literal("admin")]),
    }),
  })
);

// ── Auth guard — requires valid JWT in Authorization: Bearer <token> ──────────
export const authGuard = new Elysia({ name: "auth-guard" })
  .use(jwtPlugin)
  .use(bearer())
  .derive({ as: "scoped" }, async ({ jwt, bearer }) => {
    if (!bearer) throw AppError.unauthorized("No token provided");

    const payload = await jwt.verify(bearer);
    if (!payload) throw AppError.unauthorized("Invalid or expired token");

    return { user: payload as JwtPayload };
  });

// ── Admin guard — additionally checks role ────────────────────────────────────
export const adminGuard = new Elysia({ name: "admin-guard" })
  .use(authGuard)
  .derive({ as: "scoped" }, ({ user }) => {
    if (user.role !== "admin") throw AppError.forbidden("Admin access required");
    return { user };
  });

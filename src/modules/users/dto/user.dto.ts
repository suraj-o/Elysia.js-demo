import { t } from "elysia";

// ── User DTOs — Elysia t schemas (used for both validation & Swagger) ─────────

export const RegisterDto = t.Object({
  email: t.String({ format: "email", description: "User email address" }),
  password: t.String({ minLength: 6, description: "Password (min 6 chars)" }),
  name: t.String({ minLength: 2, description: "Full name" }),
});

export const LoginDto = t.Object({
  email: t.String({ format: "email" }),
  password: t.String({ minLength: 1 }),
});

export const UpdateUserDto = t.Object({
  name: t.Optional(t.String({ minLength: 2 })),
  email: t.Optional(t.String({ format: "email" })),
});

export const UserParamsDto = t.Object({
  id: t.String({ description: "User ID" }),
});

export const AuthResponseDto = t.Object({
  success: t.Boolean(),
  data: t.Object({
    token: t.String(),
    user: t.Object({
      id: t.String(),
      email: t.String(),
      name: t.String(),
      role: t.String(),
      created_at: t.String(),
      updated_at: t.String(),
    }),
  }),
});

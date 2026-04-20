import { Elysia, t } from "elysia";
import { UserService } from "../service/user.service";
import { RegisterDto, LoginDto, UpdateUserDto, UserParamsDto } from "../dto/user.dto";
import { authGuard, adminGuard, jwtPlugin } from "@/common/middleware/auth.middleware";
import { ok } from "@/common/types/api.types";

// ── User controller — Elysia plugin ─────────────────────────────────────────

const userService = new UserService();

export const userController = new Elysia({ prefix: "/users", tags: ["Users"] })

  // ── Auth routes (public) ───────────────────────────────────────────────────
  .use(jwtPlugin)

  .post(
    "/register",
    async ({ body, jwt }) => {
      const user = await userService.register(body);
      const token = await jwt.sign({ userId: user.id, email: user.email, role: user.role });
      return ok({ token, user }, "Registration successful");
    },
    {
      body: RegisterDto,
      detail: { summary: "Register a new user", tags: ["Users"] },
    }
  )

  .post(
    "/login",
    async ({ body, jwt }) => {
      const user = await userService.login(body.email, body.password);
      const token = await jwt.sign({ userId: user.id, email: user.email, role: user.role });
      return ok({ token, user }, "Login successful");
    },
    {
      body: LoginDto,
      detail: { summary: "Login and get JWT token", tags: ["Users"] },
    }
  )

  // ── Protected: own profile ─────────────────────────────────────────────────
  .use(authGuard)

  .get(
    "/me",
    ({ user }) => ok(userService.getById(user.userId)),
    {
      detail: { summary: "Get current user profile", security: [{ bearerAuth: [] }], tags: ["Users"] },
    }
  )

  .patch(
    "/me",
    ({ body, user }) => ok(userService.update(user.userId, body)),
    {
      body: UpdateUserDto,
      detail: { summary: "Update current user profile", security: [{ bearerAuth: [] }], tags: ["Users"] },
    }
  )

  // ── Admin-only routes ──────────────────────────────────────────────────────
  .use(adminGuard)

  .get(
    "/",
    ({ query }) => ok(userService.list(query.page, query.limit)),
    {
      query: t.Object({
        page: t.Optional(t.Numeric({ minimum: 1, default: 1 })),
        limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100, default: 20 })),
      }),
      detail: { summary: "List all users (admin)", security: [{ bearerAuth: [] }], tags: ["Users"] },
    }
  )

  .get(
    "/:id",
    ({ params }) => ok(userService.getById(params.id)),
    {
      params: UserParamsDto,
      detail: { summary: "Get user by ID (admin)", security: [{ bearerAuth: [] }], tags: ["Users"] },
    }
  )

  .delete(
    "/:id",
    ({ params, set }) => {
      userService.delete(params.id);
      set.status = 204;
    },
    {
      params: UserParamsDto,
      detail: { summary: "Delete user (admin)", security: [{ bearerAuth: [] }], tags: ["Users"] },
    }
  );

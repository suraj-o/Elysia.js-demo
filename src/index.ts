import { Elysia } from "elysia";
import { swagger } from "@elysiajs/swagger";
import { cors } from "@elysiajs/cors";
import { rateLimit } from "elysia-rate-limit";

import { config } from "@/config/env";
import { runMigrations } from "@/config/database";

import { errorHandler } from "@/common/plugins/error-handler.plugin";
import { loggerPlugin } from "@/common/plugins/logger.plugin";

import { userController } from "@/modules/users/controller/user.controller";
import { productController } from "@/modules/products/controller/product.controller";
import { orderController } from "@/modules/orders/controller/order.controller";
import { cartController } from "@/modules/cart/controller/cart.controller";

// ── Run DB migrations before starting ────────────────────────────────────────
runMigrations();

// ── Build the app ─────────────────────────────────────────────────────────────
export const app = new Elysia()

  // ── Global plugins ─────────────────────────────────────────────────────────
  .use(
    cors({
      origin: config.isDev ? "*" : ["https://yourdomain.com"],
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  )

  .use(
    rateLimit({
      max: config.rateLimit.max,
      duration: config.rateLimit.windowMs,
      errorResponse: new Response(
        JSON.stringify({ success: false, message: "Too many requests, slow down" }),
        { status: 429, headers: { "Content-Type": "application/json" } }
      ),
    })
  )

  .use(
    swagger({
      path: "/docs",
      documentation: {
        info: {
          title: "E-Commerce API",
          version: "1.0.0",
          description: `
## E-Commerce REST API
Built with **Bun** + **Elysia** using modular MVC/Service/Repository architecture.

### Authentication
Use \`POST /api/users/login\` to get a JWT token, then click **Authorize** and enter:
\`\`\`
Bearer <your-token>
\`\`\`

### Test accounts (after seeding)
| Role     | Email                  | Password     |
|----------|------------------------|--------------|
| Admin    | admin@ecom.dev         | admin123     |
| Customer | customer@ecom.dev      | customer123  |
          `,
        },
        tags: [
          { name: "Users", description: "Authentication & user management" },
          { name: "Products", description: "Product catalog (admin CRUD + public browse)" },
          { name: "Cart", description: "Shopping cart (per-user, session-based)" },
          { name: "Orders", description: "Order placement & lifecycle management" },
        ],
        components: {
          securitySchemes: {
            bearerAuth: {
              type: "http",
              scheme: "bearer",
              bearerFormat: "JWT",
            },
          },
        },
      },
    })
  )

  .use(errorHandler)
  .use(loggerPlugin)

  // ── Health check ────────────────────────────────────────────────────────────
  .get(
    "/health",
    () => ({
      status: "ok",
      runtime: "bun",
      version: Bun.version,
      env: config.env,
      timestamp: new Date().toISOString(),
    }),
    { detail: { summary: "Health check", tags: ["System"] } }
  )

  // ── Mount all module controllers under /api ──────────────────────────────
  .group("/api", (app) =>
    app
      .use(userController)
      .use(productController)
      .use(orderController)
      .use(cartController)
  )

  // ── Start server ────────────────────────────────────────────────────────────
  .listen({ port: config.port, hostname: config.host });

console.log(`
🚀 E-Commerce API running!
   URL:    http://${config.host}:${config.port}
   Docs:   http://${config.host}:${config.port}/docs
   Health: http://${config.host}:${config.port}/health
   Env:    ${config.env}
`);

export type App = typeof app;

import { Elysia } from "elysia";
import { config } from "@/config/env";

// ── Request logger plugin ────────────────────────────────────────────────────
export const loggerPlugin = new Elysia({ name: "logger" })
  .onRequest(({ request }) => {
    if (!config.isTest) {
      const timestamp = new Date().toISOString();
      console.log(`→ [${timestamp}] ${request.method} ${new URL(request.url).pathname}`);
    }
  })
  .onAfterHandle(({ request, set }) => {
    if (!config.isTest) {
      const status = set.status ?? 200;
      const icon = Number(status) < 400 ? "✓" : "✗";
      console.log(`${icon} ${request.method} ${new URL(request.url).pathname} ${status}`);
    }
  });

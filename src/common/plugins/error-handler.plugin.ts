import { Elysia } from "elysia";
import { AppError } from "@/common/utils/errors";
import { fail } from "@/common/types/api.types";
import { config } from "@/config/env";

// ── Global error handler plugin ──────────────────────────────────────────────
export const errorHandler = new Elysia({ name: "error-handler" }).onError(
  ({ error, code, set }) => {
    // AppError — our own structured errors
    if (error instanceof AppError) {
      set.status = error.statusCode;
      return fail(error.message, error.errors);
    }

    // Elysia validation errors (t.Object schema mismatch)
    if (code === "VALIDATION") {
      set.status = 422;
      return fail("Validation failed", [error.message]);
    }

    // JWT errors
    if (code === "PARSE") {
      set.status = 400;
      return fail("Invalid request body");
    }

    if (code === "NOT_FOUND") {
      set.status = 404;
      return fail("Route not found");
    }

    // Unknown errors — log in dev, hide details in prod
    console.error("[Error]", error);
    set.status = 500;
    return fail(
      config.isDev ? String(error) : "Internal server error"
    );
  }
);

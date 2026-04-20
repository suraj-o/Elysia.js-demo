// ── Structured application error ─────────────────────────────────────────────

export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number = 400,
    public readonly errors?: string[]
  ) {
    super(message);
    this.name = "AppError";
  }

  static notFound(resource: string) {
    return new AppError(`${resource} not found`, 404);
  }

  static unauthorized(message = "Unauthorized") {
    return new AppError(message, 401);
  }

  static forbidden(message = "Forbidden") {
    return new AppError(message, 403);
  }

  static conflict(message: string) {
    return new AppError(message, 409);
  }

  static badRequest(message: string, errors?: string[]) {
    return new AppError(message, 400, errors);
  }

  static internal(message = "Internal server error") {
    return new AppError(message, 500);
  }
}

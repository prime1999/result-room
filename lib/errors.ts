/**
 * An error that is safe to show to the client: it carries an HTTP status, a
 * machine-readable code and a user-facing message. Anything that is NOT an
 * AppError is treated as an unexpected failure and reported as a generic 500.
 *
 * No framework imports here, so business logic can throw it from anywhere.
 */
export class AppError extends Error {
  constructor(
    public readonly code: string,
    public readonly status: number,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

/** One shared error type, so the global error handler can turn any of these into a clear message for the client. */
export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

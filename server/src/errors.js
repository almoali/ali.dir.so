/** An error whose message is safe and useful to show to a visitor. */
export class PublicError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
export const invalid = (message) => new PublicError(400, 'invalid', message);
export const unavailable = (message) => new PublicError(503, 'unavailable', message);

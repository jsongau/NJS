// The one error every portal data call throws. `code` is one of: offline, auth, forbidden, invalid, too_large,
// unknown. `message` is a sentence fit to show a person. `cause` keeps the original error for the console only.
export class PortalError extends Error {
  constructor(code, message, cause) {
    super(message);
    this.name = 'PortalError';
    this.code = code;
    if (cause !== undefined) this.cause = cause;
  }
}

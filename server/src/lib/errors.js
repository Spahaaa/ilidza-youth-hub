// English fallback texts (A9.1). The client shows its own translation for each code.
const DEFAULT_MESSAGES = {
  VALIDATION_ERROR: 'Please check the entered data.',
  UNAUTHENTICATED: 'You need to log in.',
  INVALID_CREDENTIALS: 'Wrong email or password.',
  FORBIDDEN: "You don't have permission for this action.",
  CANNOT_OFFER_OWN_REQUEST: "You can't offer help on your own request.",
  CANNOT_JOIN_OWN: "You can't sign up for your own action.",
  NOT_FOUND: "The requested content doesn't exist.",
  EMAIL_TAKEN: 'This email is already registered.',
  INVALID_TRANSITION: "This action isn't possible in the current status.",
  ALREADY_OFFERED: 'You have already offered help on this request.',
  ALREADY_JOINED: 'You are already signed up for this action.',
  NOT_JOINED: 'You are not signed up for this action.',
  INITIATIVE_FULL: 'This action is full.',
  EVENT_PASSED: 'This action has already taken place.',
  CODE_TAKEN: 'A measure with this code already exists.',
  RATE_LIMITED: 'Too many attempts. Try again in a few minutes.',
  INTERNAL: 'Something went wrong. Please try again.',
};

// An expected error that the error handler turns into the standard JSON format.
export class AppError extends Error {
  constructor(status, code, message = DEFAULT_MESSAGES[code], fields) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const validationError = (fields) => new AppError(400, 'VALIDATION_ERROR', undefined, fields);
export const unauthenticated = () => new AppError(401, 'UNAUTHENTICATED');
export const forbidden = (code = 'FORBIDDEN') => new AppError(403, code);
export const notFound = () => new AppError(404, 'NOT_FOUND');
export const conflict = (code) => new AppError(409, code);
export const invalidTransition = () => conflict('INVALID_TRANSITION');
export const internalError = () => new AppError(500, 'INTERNAL');

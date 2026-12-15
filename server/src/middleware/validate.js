import { validationError } from '../lib/errors.js';
import { toFieldErrors } from './errorHandler.js';

// Checks req.body (or req.query) and puts the cleaned result in req.valid.
// Fields that are not in the schema are removed, so clients can't sneak in "role" or "status".
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const input = req[source] ?? {};
    const result = schema.safeParse(input);
    if (!result.success) return next(validationError(toFieldErrors(result.error, input)));
    req.valid = result.data;
    next();
  };
}

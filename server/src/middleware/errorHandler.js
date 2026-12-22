import { ZodError } from 'zod';
import { AppError, internalError, notFound, validationError } from '../lib/errors.js';

// Unknown /api routes end up here.
export function notFoundHandler(req, res, next) {
  next(notFound());
}

// Every error in the app leaves the server through this function, always in the same format.
// Express recognises error handlers by their four parameters, so next must stay.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const error = toAppError(err, req);
  const body = { code: error.code, message: error.message };
  if (error.fields) body.fields = error.fields;
  res.status(error.status).json({ error: body });
}

function toAppError(err, req) {
  if (err instanceof AppError) return err;
  if (err instanceof ZodError) return validationError(toFieldErrors(err, req.body));
  if (err instanceof URIError) return notFound(); // a broken address such as /help-requests/%ZZ
  // Express itself rejected the request: malformed JSON, body too large...
  if (err.status >= 400 && err.status < 500) return validationError();

  console.error(err); // details stay on the server
  return internalError();
}

// Turns zod issues into { title: { rule, params } }. Only the first problem per field is kept.
export function toFieldErrors(zodError, input) {
  const fields = {};
  for (const issue of zodError.issues) {
    const name = issue.path.join('.');
    if (name && !fields[name]) fields[name] = toRule(issue, valueAt(input, issue.path));
  }
  return Object.keys(fields).length > 0 ? fields : undefined;
}

function valueAt(input, path) {
  return path.reduce((value, key) => value?.[key], input);
}

function toRule(issue, value) {
  // Our own checks name their rule: .refine(check, { params: { rule: 'length', params: { min, max } } })
  if (issue.code === 'custom' && issue.params?.rule) {
    return { rule: issue.params.rule, params: issue.params.params ?? {} };
  }
  if (value === undefined || value === null) return { rule: 'required', params: {} };

  switch (issue.code) {
    case 'too_small':
      return { rule: issue.origin === 'string' ? 'length' : 'range', params: { min: issue.minimum } };
    case 'too_big':
      return { rule: issue.origin === 'string' ? 'length' : 'range', params: { max: issue.maximum } };
    case 'not_multiple_of':
      return { rule: 'step', params: { step: issue.divisor } };
    case 'invalid_value':
      return { rule: 'enum', params: {} };
    case 'invalid_format':
      return { rule: ['email', 'url'].includes(issue.format) ? issue.format : 'invalid', params: {} };
    default:
      return { rule: 'invalid', params: {} };
  }
}

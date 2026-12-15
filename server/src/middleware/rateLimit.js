import { rateLimit } from 'express-rate-limit';
import { AppError } from '../lib/errors.js';

// Slows down password guessing: 20 login or register attempts per 15 minutes per IP address.
export function authRateLimit() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    handler: (req, res, next) => next(new AppError(429, 'RATE_LIMITED')),
  });
}

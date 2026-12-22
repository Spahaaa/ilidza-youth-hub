import session from 'express-session';
import { forbidden, unauthenticated } from '../lib/errors.js';
import { getUserById } from '../services/users.js';

export const SESSION_COOKIE = 'hub.sid';

const cookieOptions = () => ({
  httpOnly: true, // JavaScript in the browser can't read it
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production', // production needs HTTPS
});

export function sessionMiddleware(secret) {
  return session({
    name: SESSION_COOKIE,
    secret,
    resave: false,
    saveUninitialized: false, // no cookie for visitors who never log in
    cookie: { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 },
  });
}

// Starts a new session with a new id, so an id from before the login is useless.
export function startSession(req, userId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.userId = userId;
      resolve();
    });
  });
}

export function endSession(req, res) {
  return new Promise((resolve, reject) => {
    req.session.destroy((error) => {
      if (error) return reject(error);
      res.clearCookie(SESSION_COOKIE, cookieOptions());
      resolve();
    });
  });
}

// Runs on every request. The session holds only the id, so req.user is always up to date.
export function loadUser(db) {
  return (req, res, next) => {
    req.user = null;
    if (req.session.userId) {
      req.user = getUserById(db, req.session.userId) ?? null;
      if (!req.user) delete req.session.userId; // the account no longer exists
    }
    next();
  };
}

export function requireAuth(req, res, next) {
  next(req.user ? undefined : unauthenticated());
}

export function requireAdmin(req, res, next) {
  if (!req.user) return next(unauthenticated());
  next(req.user.role === 'admin' ? undefined : forbidden());
}

// For lists with ?scope=. Everybody may see "public", "mine" needs a login and "pending" an admin.
export function checkScope(req, res, next) {
  const { scope } = req.valid;
  if (scope !== 'public' && !req.user) throw unauthenticated();
  if (scope === 'pending' && req.user.role !== 'admin') throw forbidden();
  next();
}

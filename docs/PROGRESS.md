# Progress

Hand-over notes between phases. The specification is in [BUILD_PLAN.md](BUILD_PLAN.md).

## Phases

- [x] Phase 0: Repository scaffold
- [x] Phase 1: Database layer, seed and test harness
- [x] Phase 2: Authentication (backend)
- [ ] Phase 3: Frontend foundation and design system
- [ ] Phase 4: YouthHelp backend: requests and moderation
- [ ] Phase 5: YouthHelp backend: offers, matching and completion
- [ ] Phase 6: In-app contact: chat backend
- [ ] Phase 7: YouthHelp frontend
- [ ] Phase 8: Community Action backend
- [ ] Phase 9: Community Action frontend
- [ ] Phase 10: Strategy Tracker backend
- [ ] Phase 11: Strategy Tracker frontend
- [ ] Phase 12: Impact stats, Impact page and Home page
- [ ] Phase 13: Admin panel
- [ ] Phase 14: UX polish pass
- [ ] Phase 15: Hardening, README and demo readiness
- [ ] Phase 16 (optional): End-to-end test of the demo story

## Phase 0: Repository scaffold

**Key files**
- `package.json`: workspaces and root scripts
- `server/src/app.js`: `createApp({ db, sessionSecret })`, only JSON parsing and `/api/health` so far
- `server/src/index.js`: loads `.env` and config, starts listening
- `server/src/config.js`: `loadConfig(env)`, with the `SESSION_SECRET` development default
- `client/vite.config.ts`: `/api` proxy, `@/` alias, port 5173
- `client/src/App.tsx`: temporary health page, replaced in Phase 3

**Notes for later phases**
- Phase 3: `client/src/index.css` still has shadcn's default gray theme and the system font. Replace them with the A11.1 palette and fonts.
- shadcn uses **Radix** (`"style": "radix-nova"` in `components.json`), as the plan says. Add components from `client/` with `npx shadcn@latest add <name>`.
- shadcn's setup added `cn`, `class-variance-authority`, `radix-ui`, `shadcn` and `tw-animate-css`. They are part of shadcn/ui. `cn` replaces `clsx` + `tailwind-merge`.
- Vite uses `strictPort`: if 5173 is taken, `npm run dev` stops with an error instead of moving to another port.
- TypeScript 7 no longer needs `baseUrl`, so the tsconfig files only set `paths`.

## Phase 1: Database layer, seed and test harness

**Key files**
- `server/src/db/schema.sql`: copied exactly from A7
- `server/src/db/connection.js`: `openDb(path)` and `normalizeText(text)` (in SQL: `normalize_text`)
- `server/src/db/seed.js`: `seed(db)` and `DEMO_PASSWORD`, all A10 data
- `server/src/lib/errors.js`: `AppError`, all default messages, and the helpers `validationError(fields)`, `unauthenticated()`, `forbidden(code?)`, `notFound()`, `conflict(code)`, `invalidTransition()`, `internalError()`
- `server/src/lib/passwords.js`: `hashPassword(password)`, reads `BCRYPT_ROUNDS` (not in the A5 folder list; shared by the seed, the tests and Phase 2)
- `server/src/middleware/errorHandler.js`: `notFoundHandler`, `errorHandler`, `toFieldErrors(zodError, input)`
- `server/scripts/reset-db.js`: `npm run db:reset`
- `server/tests/helpers.js`: `makeTestApp({ seed })`, `createUser(db, {...})`, `loginAgent(app, email, password)`

**Notes for later phases**
- **Validation rules:** zod's own length and range errors only know the limit that was broken, but A9.1 needs both `min` and `max`. So write these checks as `.refine(check, { params: { rule: 'length', params: { min, max } } })`. The error handler passes `rule` and `params` through. The same works for `range`, `future`, `notFuture` and `requiredForStatus`. A missing value always becomes `required`.
- The error handler looks up values in `req.body` to tell "missing" from "wrong".
- Add new routes above `notFoundHandler` in `app.js`.
- `db:reset` checks whether another connection has the database open, because macOS would allow deleting it under a running server.

## Phase 2: Authentication (backend)

**Key files**
- `server/src/middleware/auth.js`: `sessionMiddleware`, `startSession`, `endSession`, `loadUser`, `requireAuth`, `requireAdmin`
- `server/src/middleware/validate.js`: `validate(schema, 'body' | 'query')`, result in `req.valid`
- `server/src/middleware/rateLimit.js`: 20 login + register attempts per 15 minutes per IP
- `server/src/validation/schemas.js`: zod schemas, with the helpers `text(min, max)` and `withLength(schema, min, max)`
- `server/src/services/users.js`: `registerUser`, `authenticate`, `getUserById`, `listUsers`
- `server/src/lib/serializers.js`: `displayName`, `toUserSummary`, `toCurrentUser`
- `server/src/routes/auth.js`, `server/src/routes/admin.js`: each exports a function that takes `db` and returns a router

**Notes for later phases**
- `req.user` is the database row (snake_case) without `password_hash`, or `null` for visitors.
- Add admin routes inside `adminRoutes`. Its first line already protects all of them.
- Passwords are not trimmed (A9.3 says "trimmed strings"), because spaces can be part of a password.
- Login checks only that both fields are present. Any other wrong value gives 401 INVALID_CREDENTIALS, not a validation error.
- Sessions live in memory, so restarting the server logs everyone out. With `node --watch` that happens on every server code change.
- All browser windows share one IP through the Vite proxy, so they share the 20 attempts. Restarting the server resets the counter.

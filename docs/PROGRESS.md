# Progress

Hand-over notes between phases. The specification is in [BUILD_PLAN.md](BUILD_PLAN.md).

## Phases

- [x] Phase 0: Repository scaffold
- [ ] Phase 1: Database layer, seed and test harness
- [ ] Phase 2: Authentication (backend)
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
- Phase 1: `npm run db:reset` is wired up, but `server/scripts/reset-db.js` doesn't exist yet. `loadConfig()` doesn't read `DB_PATH` or `BCRYPT_ROUNDS` yet.
- Phase 3: `client/src/index.css` still has shadcn's default gray theme and the system font. Replace them with the A11.1 palette and fonts.
- shadcn uses **Radix** (`"style": "radix-nova"` in `components.json`), as the plan says. Add components from `client/` with `npx shadcn@latest add <name>`.
- shadcn's setup added `cn`, `class-variance-authority`, `radix-ui`, `shadcn` and `tw-animate-css`. They are part of shadcn/ui. `cn` replaces `clsx` + `tailwind-merge`.
- Vite uses `strictPort`: if 5173 is taken, `npm run dev` stops with an error instead of moving to another port.
- TypeScript 7 no longer needs `baseUrl`, so the tsconfig files only set `paths`.

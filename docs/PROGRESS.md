# Progress

Hand-over notes between phases. The specification is in [BUILD_PLAN.md](BUILD_PLAN.md).

## Phases

- [x] Phase 0: Repository scaffold
- [x] Phase 1: Database layer, seed and test harness
- [x] Phase 2: Authentication (backend)
- [x] Phase 3: Frontend foundation and design system
- [x] Phase 4: YouthHelp backend: requests and moderation
- [x] Phase 5: YouthHelp backend: offers, matching and completion
- [x] Phase 6: In-app contact: chat backend
- [x] Phase 7: YouthHelp frontend
- [x] Phase 8: Community Action backend
- [x] Phase 9: Community Action frontend
- [x] Phase 10: Strategy Tracker backend
- [x] Phase 11: Strategy Tracker frontend
- [x] Phase 12: Impact stats, Impact page and Home page
- [x] Phase 13: Admin panel
- [x] Phase 14: UX polish pass
- [x] Phase 15: Hardening, README and demo readiness
- [x] Phase 16 (optional): End-to-end test of the demo story

## Phase 0: Repository scaffold

**Key files**
- `package.json`: workspaces and root scripts
- `server/src/app.js`: `createApp({ db, sessionSecret })`, only JSON parsing and `/api/health` so far
- `server/src/index.js`: loads `.env` and config, starts listening
- `server/src/config.js`: `loadConfig(env)`, with the `SESSION_SECRET` development default
- `client/vite.config.ts`: `/api` proxy, `@/` alias, port 5173
- `client/src/App.tsx`: all routes (was a temporary health page in Phase 0)

**Notes for later phases**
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

## Phase 3: Frontend foundation and design system

**Key files**
- `client/src/App.tsx`: all routes. Unbuilt pages use `ComingSoonPage`; replace them one by one and delete it at the end.
- `client/src/i18n/`: `en.ts`, `bs.ts`, `types.ts` (checked keys), `translate.ts` (plurals, `{params}`), `index.tsx` (`useI18n`, `<Trans>`)
- `client/src/lib/`: `api.ts` (every endpoint), `labels.ts`, `format.ts`, `errorText.ts`, `loginPath.ts` (safe `next`), `constants.ts`
- `client/src/hooks/`: `useFetch`, `useMutation`, `useFormat`
- `client/src/context/AuthContext.tsx`: `useAuth()`
- `client/src/components/layout/`: Layout, Navbar, Footer, PageShell, AuthLayout, ProtectedRoute, AdminRoute, WaterLines, Logo...
- `client/src/components/common/`: StatusBadge, FormField, SubmitButton, ConfirmDialog, EmptyState, ErrorState, LoadingState, StatCard, PageHeader...

**How to build a page (Phases 7, 9, 11-13)**
- Wrap it in `<PageShell title={t('...')}>`, then `<PageHeader>`. PageShell sets the tab title and the fade-in.
- Read data: `const { data, error, loading, reload } = useFetch(() => api.help.get(id), [id])`. It already refetches on window focus.
- Change data: `const accept = useMutation(api.offers.accept, () => reload())`, then `accept.run(id)`, `accept.pending`, `accept.fields`. It blocks double clicks and shows error toasts.
- Forms: `<FormField name="title" label=... error={submit.fields.title}>{(control) => <Input {...control} ... />}</FormField>` and `<SubmitButton pending={...}>`. `name` must match the API field name. Leave the rules to the server.
- Toasts: pass `<Trans k="..." />`, not `t(...)`, so an open toast changes language too.
- Dates and numbers: `useFormat()`. Never use `toLocaleString`.
- Counted texts: add `offerCount_one`, `_few` and `_other` to both dictionaries, then call `t('help.offerCount', { count })`.

**Notes**
- The navbar switches to the menu button below 1024 px, because the Bosnian links don't fit on a tablet.
- Generated shadcn components were adjusted: bigger buttons and inputs, round buttons, translated "Close", and menus highlight in gray instead of amber. Running `shadcn add --overwrite` on them would undo that.
- Still needed from shadcn later: `alert`, `progress`, `accordion`, `chart`.
- The build warns about a JS file over 500 kB. It's harmless here.
- `--deep` (#0a4f47) is an extra color next to the A11.1 palette: dark water for the footer, the auth panel and button hover.

## Phase 4: YouthHelp backend: requests and moderation

**Key files**
- `server/src/services/helpRequests.js`: list, get (visibility + `viewer` flags), create, update, cancel, approve, reject, close
- `server/src/routes/helpRequests.js`, and the help request actions in `server/src/routes/admin.js`
- `server/src/lib/search.js`: `containsPattern(term)`, reuse it for initiatives and strategy
- `server/src/lib/serializers.js`: `toOffer`, `toHelpRequestListItem(row, myOffer)`, `toHelpRequestDetail(result)`
- `server/src/middleware/validate.js`: `parseId`, use as `router.param('id', parseId)`
- `server/tests/helpers.js`: `createRequestRow` and `createOfferRow` put rows in any status straight into the database

**Notes for later phases**
- `getHelpRequest(db, user, id)` is the one place that decides who sees a request (404) and what they may do. Call it first in every new action, then check the role (403), then the status (409).
- Cancel and close already decline the waiting offers (`stopRequest`), and all `viewer` flags are already computed.
- Order of checks: login (401), valid input (400), visible (404), role (403), status (409).

## Design change: the river (between Phases 4 and 5)

The team chose a new main design idea. A11.1 and the Home page part of Phase 12 in the plan are updated.

**Key files**
- `client/src/pages/HomePage.tsx`: hero, story, bridge and promises. Phase 12 adds the live data.
- `client/src/components/home/River.tsx`: draws the river behind its children. It runs through every element with `data-river`: `spring` (start), `bend`, `meeting` (the amber boat joins) and `lake` (end). To change its course, move those elements with CSS.
- `client/src/components/home/riverGeometry.ts`: the curve calculations
- `client/src/components/home/PaperBoat.tsx`: reuse it in Phase 7 for the status timeline

**Notes**
- Texts must not sit on the water. Check new home page content at 320, 375, 768, 1024, 1280 and 1920 px in both languages.
- `Unfold` in `HomePage.tsx` is the sheet of paper. Phase 7 can move it to `components/common` for the request cards.
- An element that starts fully clipped never counts as "in view". Watch its parent instead (see `Stop`).

## Phase 5: YouthHelp backend: offers, matching and completion

**Key files**
- `server/src/services/offers.js`: `createOffer`, `withdrawOffer`, `acceptOffer` (one transaction), `declineOffer`
- `server/src/services/helpRequests.js`: new `completeHelpRequest` and `scope=volunteering`; `declinePendingOffers` is shared with offers.js
- `server/src/routes/offers.js`: accept, decline, withdraw. Making an offer and completing are in `routes/helpRequests.js`.
- `server/tests/offers.test.js`: ends with the full story from asking to completed

**Notes for later phases**
- `listHelpRequests` now returns `[{ request, myOffer }]`, not plain rows.
- Offering again after withdrawing brings back the same offer (same id) and answers 201. A declined volunteer can't offer again.
- Somebody who withdrew or was declined can still open a matched request, but sees no volunteer name and no offers.
- Phase 6: the matched volunteer is `matchedOffer` in the result of `getHelpRequest`.
- Phase 12: `activeVolunteers` must ignore accepted offers on cancelled requests.
- `.gitattributes` keeps LF line endings on every computer.

## Phase 6: In-app contact: chat backend

**Key files**
- `server/src/services/messages.js`: `listMessages(db, user, requestId, after)` and `sendMessage(db, user, requestId, body)`
- `server/src/routes/helpRequests.js`: GET and POST `/:id/messages`
- `server/src/lib/serializers.js`: `toMessage(message, viewer)`
- `server/tests/messages.test.js`

**Notes for Phase 7 (ChatBox)**
- The first load returns the newest 100 messages, oldest first. The plan doesn't say what happens in longer chats, and the first 100 would hide the newest ones.
- Poll with `after` = the id of the last message that came from GET. Don't add your own message from the POST answer: a message the other person sent just before it would be skipped (see `useMessages` in `ChatBox.tsx`).
- Show the chat only when `viewer.canReadChat`, and the text field only when `viewer.canWriteChat`.
- If the other person completes or cancels the request while the chat is open, POST answers 409 INVALID_TRANSITION. Reload the request then.
- Messages can contain line breaks: use `whitespace-pre-wrap`.

## Phase 7: YouthHelp frontend

**Key files**
- `client/src/pages/`: `HelpBoardPage`, `HelpNewPage`, `HelpDetailPage`, `MyActivityPage`
- `client/src/components/help/`: the components from A5, plus `CategoryIcon` and `RequestActions.tsx` (`OwnerActions` and `AdminActions`). `MyOffer` is in `OfferForm.tsx`, `RequestGrid` in `RequestCard.tsx`.
- `client/src/components/admin/NoteDialog.tsx`: reject or close with a reason. Reuse it in Phases 9 and 13.
- `client/src/components/common/Paper.tsx`: the sheet of paper, and `Creases`, which the home page uses too
- `client/src/hooks/useDebounced.ts`: for search fields

**Changed from Phase 3**
- `useMutation(action, onSuccess, onOutdated)`: the new third function runs after a 404 or 409, when somebody else was faster. Pass the reload there.
- `useFetch`: a quiet refresh that gets 404 now shows the error instead of keeping the old data. Example: someone without an offer has the page open while the request is matched.

**After the review of Phases 4–7**
- `useMutation` waits for `onSuccess`. Return the reload there (`return onChanged()`), so the button stays disabled until the page shows the new state.
- Names can't contain `@` (A9.3 in the plan was updated).
- Names can be 80 characters without a space: put `wrap-anywhere` on every text with a name, plus `min-w-0` inside a flex row.
- Lists stop at 100 items, so don't show their length as a total (see `HelpBoardPage`).
- The button variant `destructive` is now solid red, because the light one had too little contrast.
- Still open, minor: A9.2 has no flags for accept, decline, approve, reject and close, so these buttons depend on the status. (The other open points were fixed in Phase 15.)

**Notes for later phases**
- Phase 9: the "My actions" tab in `MyActivityPage` is a placeholder. `AdminActions` shows the pattern for the admin box.
- The texts `admin.approved`, `rejectTitle`, `rejected`, `closeTitle`, `closed` and `close` say "request". Actions need their own.
- A cancelled request without a match shows only Pending and Cancelled in the timeline, because the API doesn't tell whether it was ever open.
- The hours field is a text field with - and + buttons. An `<input type="number">` in an English browser can turn "1,5" into 15.
- Other people's changes (a new offer, a match, completion) appear when the window gets focus. Only the chat polls.

## Phase 8: Community Action backend

**Key files**
- `server/src/services/initiatives.js`: list, get (visibility + `viewer` flags), create, update, cancel, complete, join, leave, approve, reject, close
- `server/src/routes/initiatives.js`, and the initiative actions in `server/src/routes/admin.js`
- `server/src/lib/serializers.js`: `toInitiativeListItem(row)`, `toInitiativeDetail(result)`
- `server/tests/initiatives.test.js`, with `createInitiativeRow` and `createParticipantRow` in `helpers.js`

**Notes for Phase 9**
- `getInitiative(db, user, id)` works like `getHelpRequest`, but `user` can be `null` (a visitor). Then every flag is `false`, so show "Log in to take part" when nobody is logged in and the action is upcoming.
- `canJoin` is also `false` when the action is full or over. Compare `participantCount` with `capacity`, and `eventDate` with now, to say why.
- Send `eventDate` with a time zone: `new Date(value).toISOString()`. The value of a `datetime-local` field alone is refused.
- `capacity: null` means no limit. Leaving it out of an edit keeps the old value.
- Field errors for the attendance list come back as `attendance`, not per person.
- The public list is already in the right order for the three sections.

**Open questions (the plan doesn't say)**
- An admin can approve an action whose date has already passed. It then goes straight to "Awaiting confirmation".
- If the same person is in the attendance list twice, the last entry counts.

## Phase 9: Community Action frontend

**Key files**
- `client/src/pages/`: `InitiativesPage`, `InitiativeNewPage`, `InitiativeDetailPage`, and the "My actions" tab in `MyActivityPage`
- `client/src/components/initiatives/`: the components from A5, plus `InitiativeActions.tsx` (`TakePart`, `OrganizerActions`, `AdminActions`)
- `client/src/components/common/SearchField.tsx`: taken out of `RequestFilters`. Use it with `useDebounced`.
- `client/src/lib/format.ts`: `formatDateBlock`, `toDateTimeInput` and `fromDateTimeInput`

**Notes for later phases**
- Times typed into a `datetime-local` field always mean Sarajevo time. Use the two functions above, not `new Date(value)`.
- `isUpcoming` and `isAwaiting` in `InitiativeCard.tsx` sort actions into groups. Phase 12 can use `InitiativeCard` for the next 3 actions on the home page.
- `NoteDialog` now needs a `hint` that says who will read the note. The texts for actions are in `actions.*` (`rejectTitle`, `closeTitle`, `noteHint`...).
- `--sandstone` is the color of the bridge and the date blocks: community actions.
- Optional numbers are text fields. `type="number"` hides a wrong entry from us, and an empty capacity means "no limit".
- `ComingSoonPage` is still used for `/strategy`, `/impact` and `/admin`.

## Phase 10: Strategy Tracker backend

**Key files**
- `server/src/services/strategy.js`: `listMeasures`, `getMeasure`, `createMeasure`, `updateMeasure`, `deleteMeasure`, and `checkHonesty` (A8.4)
- `server/src/routes/strategy.js` (public, read only), and the strategy actions in `server/src/routes/admin.js`
- `server/src/lib/time.js`: `todayInSarajevo()`
- `server/tests/strategy.test.js`

**Notes for later phases**
- `verifiedAt` is a plain date (`2026-12-15`), not a moment. `formatDate` works with it: midnight UTC is the same day in Sarajevo.
- Phase 11: search looks in the title and the description, as A9.1 says. The code ("2.3.1") and the institution aren't searched.
- Phase 13 (`MeasureForm`): send `null` for an empty `verifiedAt`, not `''`. The honesty error comes back on the field `verifiedAt` as `requiredForStatus`, and only once all other fields are valid.
- The list is sorted by code as text, so "1.10.1" would come before "1.2.1". The current codes have only single digits.

## Phase 11: Strategy Tracker frontend

**Key files**
- `client/src/pages/StrategyPage.tsx`: header with `Summary`, filters, list, and `StatusGuide` ("How to read the statuses")
- `client/src/components/strategy/`: `MeasureCard`, `MeasureFilters` (`MeasureForm` comes in Phase 13)
- `client/src/lib/format.ts`: `formatShortDate` ("12 Nov 2026")

**Notes for later phases**
- The summary counts only the official measures by status. The samples have their own pill, so that an invented example never counts as "Implemented".
- Phase 12: `strategy.byStatus` in `/api/stats` includes the samples (A9.4). The chart on the Impact page must say so or leave them out. The home page must use only measures with `isSample = false`.
- The description opens with the browser's own `<details>`, so shadcn's `accordion` isn't needed.
- Evidence notes are stored in English and stay English in BS mode, like all content (A11.5).
- `ComingSoonPage` is still used for `/impact` and `/admin`.

## Phase 12: Impact stats, Impact page and Home page

**Key files**
- `server/src/services/stats.js` (`getStats`), `server/src/routes/stats.js`, `server/tests/stats.test.js`
- `client/src/pages/ImpactPage.tsx`, `client/src/components/impact/StatusChart.tsx`
- `client/src/components/home/`: `LiveNumbers`, `NextActions`, `Why`, and `RiverSide`
- `client/src/components/common/CountUp.tsx`
- `client/src/lib/strategy.ts`: `officialOnly`, `countStatus`, `STRATEGY_URL`

**Notes for later phases**
- The strategy chart counts the official measures from `/api/strategy` and not `strategy.byStatus` from `/api/stats`, which includes the samples.
- Home page: put `<RiverSide />` next to every tall block of text. It keeps the river on its side for the whole height. Leave at least `pt-60 md:pt-88` above a block, so the river can cross.
- After changing the home page, check that no text is on the water at 320, 375, 768, 1024, 1280 and 1920 px, in both languages.
- `ImpactPage` is loaded with `lazy()` in `App.tsx`, because Recharts is big. Other pages don't need it.
- Recharts leaves out the label of a bar without any width, so `StatusChart` uses `minPointSize={1}`.
- `StatCard` has a new option `highlight`.
- The last sentence of `home.promisesText` changed from "These are the first six" to "Here are the first ones", because the list now comes from the database (at most 6).
- `ComingSoonPage` is now used only for `/admin`. Delete it in Phase 13, together with `common.comingSoon*`.

## Phase 13: Admin panel

**Key files**
- `client/src/pages/AdminPage.tsx`: the tabs and their numbers (`loadOverview`). The open tab is in the address (`/admin?tab=requests`).
- `client/src/components/admin/`: the components from A5, plus `AdminTable` (frame of every table) and `ModerationButtons` (approve, reject, close for requests and initiatives)
- `client/src/components/strategy/MeasureForm.tsx`
- `client/src/components/common/FilterSelect.tsx`: label + select, also used on the strategy page

**Notes for later phases**
- The admin boxes on the detail pages now use `ModerationButtons` too. Change approve, reject or close only there.
- `NoteDialog` has a new option `about`: the title of what is being rejected or closed, for lists.
- Each tab loads its own data when it opens. After a change, call both reloads (`refresh`), so the numbers on the tabs are right.
- `ComingSoonPage` and its texts are deleted. Every route has its real page.

## Phase 14: UX polish pass

**Key files**
- `client/src/hooks/useFocusFirstError.ts`: puts the cursor into the first wrong field. `useMutation` already calls it, so every form has it. A group of radio buttons marks itself with `data-invalid`.
- `client/public/favicon.svg`, and the description in `client/index.html`
- `client/src/index.css`: with `prefers-reduced-motion`, nothing on the site moves

**Rules that came out of the audit**
- Text on `bg-primary/10` needs `text-deep`. `text-primary` has too little contrast there (4.1 instead of 4.5).
- Links outside of running text and all buttons are at least 40 px high.
- The frame of a table has `tabIndex={0}`, so it can be scrolled with the keyboard.

**Notes**
- For visitors, the browser console shows a 401 from `/api/auth/me`. That is the answer the plan defines for "not logged in", not a bug.

## Phase 15: Hardening, README and demo readiness

**Key files**
- `server/tests/security.test.js`
- `.npmrc`: `ignore-scripts=true`. **Don't delete it.** Without it, npm tries to compile `better-sqlite3` and a fresh `npm install` fails on Windows without C++ build tools. The package already contains its binaries.
- `README.md`: setup, demo accounts, demo script, API overview
- `npm run demo`: fresh demo data, then the dev server

**Fixed on the way**
- Text made only of invisible characters counts as empty (`trimmedText` in `schemas.js`).
- An edit without any changes no longer touches `updated_at`.
- Offers are sorted by their last change (`updated_at`), which is also the time the page shows.

**Notes**
- If a new package ever needs an install script, it won't run because of `.npmrc`. Then run `npm rebuild <package> --ignore-scripts=false`.

## Phase 16: End-to-end test of the demo story

**Key files**
- `e2e/demo.spec.ts`: one test with three people, from asking for help to the number on the Impact page
- `playwright.config.ts`: starts the server (port 3101, database `server/data/e2e.db`) and the finished build of the client (port 5183)

**Notes**
- `npm run e2e` never touches `hub.db` and can run next to `npm run dev`.
- It uses the installed browser (Edge on Windows, Chrome elsewhere), so there is nothing to download.
- It tests the build with `vite preview`, because Vite doesn't start two dev servers in the same project.
- The proxy in `vite.config.ts` reads `PORT`, so that the test can use its own server.
- About 10 of the 26 seconds are the chat, which asks for new messages every 5 seconds.

## After Phase 16: boats and start screen

Wish of the team: the start screen looked empty, and the boats lagged behind while scrolling.

- `River.tsx`, `Boats`: the browser holds the boats at 60% of the screen height (`position: sticky`). JavaScript only moves them sideways. Before, a spring animation moved them in both directions, so they left the screen while scrolling.
- The river's container uses `overflow-clip`. **Don't change it to `overflow-hidden`**: sticky would stop working.
- The boats are in front of the paper (`z-10`) and behind the bridge (`z-20`).
- `RightNow.tsx`: a sheet with live facts next to the title. White boats are open requests, amber boats are active volunteers, and the third part is the next action.
- `HomePage` loads the statistics and actions once and passes them to `RightNow`, `LiveNumbers` and `NextActions`.

## After Phase 16: new order of the pages

The plan describes it in A11.6.

- `MyOverview.tsx`: the personal overview on the home page
- `useWaitingOffers.ts`: the number next to "My activity". `useMutation` sends the event `hub:changed` after every success, so the number is always up to date.
- `RequestGrid` has the option `onBoard`: it shows the number of offers instead of the status.
- The hero of an action takes the main buttons as `children`.

## After Phase 16: the fleet and the riverbank

- `Fleet.tsx`: all boats. `planFleet` decides who joins where, `PLACES` are their positions around the first boat, and `around()` in `riverGeometry.ts` spreads them around the goal.
- `Riverbank.tsx`: reeds, stones, trees, swan and fish. They find free places by themselves: next to the water, never on anything in `KEEP_CLEAR` (`River.tsx`). Don't position them by hand.
- `Harbour.tsx`: the goal on the lake. Markers for the river: `crowd` (the others join) and `goal` (the text they gather around).
- Leave `space-y-48` between the sheets of the story on phones. With less, the boat covers text at 320 px.

## After Phase 16: the morning redesign

Wish of the team: a more premium look, with the structure of the GTA VI website (slim banner, logo only, side menu, go-to-top button), but light. The old look is at commit `70cc58e`.

- `components/layout/`: `TopBanner` (replaces `DemoBanner`), `Navbar` (logo and buttons), `MenuPanel`, `GoToTop`, `Backdrop` (the gradient).
- Dark areas: put `dark` on the element, and all colors inside follow. Also add `data-dark-water` if the logo passes over it, then logo and menu button turn light (`useOverDarkWater.ts`).
- `display` (in `index.css`) is the class for large titles. Don't use it for texts of users.
- Colors of badges are in `lib/tones.ts`.
- `Fleet` sets `dawn` (in `Backdrop.tsx`) from the scroll position, and the gradient gets warmer.
- On small screens the river has extra `bend` markers next to the first text and next to each sheet. Without them, water or boats get under the text.
- Language, login and logout are only in the menu. Browser tests have to open it first ("Open menu").

## After Phase 16: an admin confirms the match

This replaces "owner accepts → matched" in A8.1 of the plan.

- New offer status `chosen`: `acceptOffer` sets it, `approveMatch` turns it into `accepted` and the request into `matched`, `rejectMatch` declines it (`services/offers.js`).
- `awaitsMatch` in the API says that a volunteer is chosen but not confirmed.
- `components/admin/MatchButtons.tsx` is used in the queue and on the page of the request.
- The schema changed. Old databases need `npm run db:reset`.
- Impact has four more numbers: requests, offers, approved actions and sign-ups.

## After Phase 16: language popup and English measures

- `components/layout/LanguagePopup.tsx`: the button next to the menu. It opens by itself on the first visit (`hub.langAsked` in localStorage). The default is English.
- `lib/measureText.ts`: our English translation of the official measures. The database still holds only the exact Bosnian quotes. A new or edited official measure needs an entry there, or English visitors see the original.
- `lib/demoText.ts`: the demo data in Bosnian. Show texts of requests, offers, chats and actions with `d(...)` from `useDemoText()`. If you change a text in `seed.js`, change it there too. Texts of real users are never translated.
- The search on the strategy page now runs in the browser, in both languages. `q` in `/api/strategy` still works, but only on the original texts.

## After Phase 16: more ways to help

- `services/posts.js`: the shared path of skill offers and ideas (pending, approved, rejected, closed). `services/skills.js` and `ideas.js` add what is different.
- **Asking directly:** `askVolunteer` creates a normal request with an offer that is already `chosen`. `approveHelpRequest` sees that and goes straight to `matched`. The volunteer learns about it only then.
- **Anonymous:** `hideRequester` in `services/helpRequests.js` is the one place that decides who learns the name. The API sends `requester: null` to the others.
- **Thank-you note:** `help_requests.thank_you`, written only by the owner, together with the hours.
- `services/volunteering.js` and `ConfirmationPage.tsx`: no names of the people who were helped. The print styles are at the end of `index.css`.
- `services/reports.js`: you can report only what you can see.
- `lib/contacts.ts`: every number has its source and the day it was checked (`CONTACTS_CHECKED`). Check them again before a real launch.
- `lib/guides.ts`: the guides. The CV templates are in `client/public/`.
- The schema changed. Old databases need `npm run db:reset`.
- Not done: a volunteer who was asked directly can't refuse. They can say so in the chat, and the student cancels the request.

## After Phase 16: simpler code

New in the team? Start with [CODE_GUIDE.md](CODE_GUIDE.md). Some file names in the notes above are older than these changes.

- Recharts is gone. `StatusChart` draws its bars with CSS, so `ImpactPage` no longer needs `lazy()`.
- Unused shadcn components are deleted (`avatar`, `dropdown-menu`, `separator`, `tooltip`, `chart`).
- The river is in its own folder, `components/home/river/`. `Hero`, `Stop` and `Promises` have their own files.
- `lib/waiting.ts` loads everything that waits for an admin, for the admin panel and the home page.
- `lib/storage.ts` is the only place that uses localStorage.
- Every topic on the server has its own route file.

## Youth map

- New page `/map` with Leaflet (`react-leaflet`): satellite pictures with street names from Esri, or streets from OpenStreetMap. The places are a plain list in `lib/places.ts`, without a table or a service.
- The library and Sports Center Hrasnica have no `position` yet, so they are only in the list.

## All phases are finished

Open points that need a person:
- A native speaker should read the Bosnian texts in `client/src/i18n/bs.ts`.
- Open the source link of one measure and compare the quote with the PDF.
- Rehearse the demo on the computer and the projector of the presentation (script in the README).

## Final technical and QA sprint

- **Backend correctness.** `validation/schemas.js` rejects repeated attendance IDs before any write. Both duplicate and contradictory attendance regressions initially returned 200 and now return 400. Initiative and YouthHelp completion replay checks assert that the records and impact totals do not change twice.
- **Authentication and privacy.** Registration checks bcrypt's UTF-8 byte limit. The over-limit tests initially received 201 for both ASCII and multibyte inputs. New assertions verify denied edits and deletes leave records intact. The Edge flow also caught a late 401 redirecting a signed-out user to Login. `AuthContext.tsx` keeps intentional logout on the Home path.
- **Database integrity.** Added seed relationship checks and a temporary-file reopen test that reads completed help from the right volunteer's confirmation. Duplicate joins leave one participant. Test resets explicitly target temporary databases.
- **Browser verification.** `e2e/fixtures.ts` replaces the original fixed-port, file-based reset setup. Each scenario serves the built client and real API over loopback with a fresh seed in memory. Coverage includes anonymous Help and chat, initiative attendance, accounts, ideas, volunteer skills, Strategy, Impact, accessibility smoke checks, language and network recovery.
- **Demo labels and performance.** Demo labels are enabled in the normal development and production builds. Strategy seed data and API counts are unchanged. The official chart already excluded samples. The admin page is loaded on demand and a test checks the loading state while its bundle is delayed.
- **Final verification.** `npm test` passed 246 tests across 13 files. `npm run e2e` passed nine Edge scenarios across five spec files after the TypeScript and Vite build. Both runs had zero failures and skips. Vite still reports the 500 kB chunk warning.
- **Limitations.** Preserve the localhost scope and the existing data. The suite does not establish municipal implementation, partner adoption or full accessibility compliance. Public deployment and changes to volunteering consent remain outside this sprint.

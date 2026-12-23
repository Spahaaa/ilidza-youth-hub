# Ilidža Youth Hub: project report

Status: all phases (0–16) are finished (16 December 2026). The specification is in [BUILD_PLAN.md](BUILD_PLAN.md), the short hand-over notes are in [PROGRESS.md](PROGRESS.md).

**Contents:** [1. Project overview](#1-project-overview) · [2. Architecture](#2-architecture) · [3. Phase log](#3-phase-log) · [4. Decisions log](#4-decisions-log) · [5. Testing summary](#5-testing-summary) · [6. Defense Q&A](#6-defense-qa) · [7. Known limitations and future work](#7-known-limitations-and-future-work)

---

## 1. Project overview

Ilidža Youth Hub is a web app for young people in the municipality of Ilidža (Sarajevo). Its motto is "From information to action" ("Od informacije do akcije"). It isn't an information portal: every flow ends with a recorded outcome, such as "this request was completed and took 1.5 hours".

| Module | What happens | Status |
|---|---|---|
| **YouthHelp** (`/help`) | Somebody asks for free help, an admin approves the request, volunteers offer, the requester picks one, an admin confirms the match, the two chat, and the requester confirms the hours | Done (Phases 4–7) |
| **Community Action** (`/actions`) | Propose a local activity, sign up, record who came | Done (Phases 8–9) |
| **Strategy Tracker** (`/strategy`) | Measures from the official youth strategy, each with a source and an honest status | Done (Phases 10–11, managing measures: Phase 13) |
| **Impact** (`/impact`) | Live numbers from the database | Done (Phase 12) |
| **Admin panel** (`/admin`) | Moderation and lists in one place | Done (Phase 13) |

**Roles:** a *visitor* isn't logged in. A *user* can both ask for help and volunteer. An *admin* is a user with extra powers and is created only by the seed script, never by registration.

**Principles:**
- **Privacy:** other users see only "Amina H.", never an email or a full name. People arrange everything in the private chat.
- **Moderation:** nothing a user creates is public before an admin approves it.
- **Honesty:** demo data is labelled as demo data.
- **Two languages:** English and Bosnian, switchable at any time.

---

## 2. Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser: client/ (React + TypeScript)"]
    Page["Page<br/>pages/*.tsx"] --> Hook["useFetch / useMutation<br/>hooks/"]
    Hook --> Api["request()<br/>lib/api.ts"]
  end
  Api -->|"fetch /api/..."| Proxy["Vite proxy<br/>port 5173"]
  Proxy --> MW
  subgraph Server["Server: server/ (Node.js + Express, port 3001)"]
    MW["helmet, JSON body,<br/>session, loadUser"] --> Route["Route<br/>routes/*.js"]
    Route --> Service["Service: business rules + SQL<br/>services/*.js"]
    Service --> Ser["serializers.js<br/>rows to JSON"]
    Route -.->|"any error"| Err["errorHandler.js"]
  end
  Service <--> DB[("SQLite<br/>server/data/hub.db")]
  Ser -->|JSON| Api
  Err -->|"error JSON"| Api
```

**Layers on the server**

| Layer | Folder | Job |
|---|---|---|
| Middleware | `server/src/middleware/` | Who is logged in, is the input valid, turn errors into JSON |
| Routes | `server/src/routes/` | Read the HTTP request, call one service function, send the answer |
| Services | `server/src/services/` | All business rules and all SQL. They know nothing about HTTP and throw `AppError` |
| Serializers | `server/src/lib/serializers.js` | The only place where database rows (`created_at`) become JSON (`createdAt`) |

### Request flow: the admin confirms Amina's choice

Amina has clicked *Accept* (`POST /api/offers/9/accept`), so Emir's offer is `chosen`. The request is still `open`.

```mermaid
sequenceDiagram
  participant A as Admin's browser
  participant R as routes/admin.js
  participant O as services/offers.js
  participant H as services/helpRequests.js
  participant D as SQLite
  A->>R: POST /api/admin/offers/9/approve + cookie hub.sid
  Note over R: loadUser → requireAuth (401) → requireAdmin (403) → parseId (404)
  R->>O: approveMatch(db, admin, 9)
  O->>H: getHelpRequest(): does it exist? (404)
  Note over O: request open and offer chosen? (409)
  O->>D: one transaction: offer → accepted,<br/>other offers → declined, request → matched
  O-->>R: request + viewer flags
  R-->>A: 200 HelpRequestDetail
  Note over A: success toast, then reload()
```

The order of checks is the same everywhere: logged in (401), valid input (400), may see it (404), right role (403), right status (409).

### Life of a help request

```mermaid
stateDiagram-v2
  [*] --> pending: user asks
  pending --> open: admin approves
  pending --> rejected: admin rejects (note)
  open --> open: owner chooses a volunteer
  open --> matched: admin confirms the choice
  matched --> completed: owner or admin confirms the hours
  pending --> cancelled: owner cancels / admin closes
  open --> cancelled: owner cancels / admin closes
  matched --> cancelled: owner cancels / admin closes
```

### Life of an initiative

```mermaid
stateDiagram-v2
  [*] --> pending: user proposes
  pending --> approved: admin approves
  pending --> rejected: admin rejects (note)
  approved --> completed: creator or admin records who came
  pending --> cancelled: creator cancels / admin closes
  approved --> cancelled: creator cancels / admin closes
```

### Database

Twelve tables, defined in `server/src/db/schema.sql`: `users`, `help_requests`, `volunteer_offers`, `messages`, `initiatives`, `initiative_participants`, `strategy_measures`, `ideas`, `idea_supports`, `skill_offers`, `opportunities` and `reports`. The matched volunteer isn't stored on the request: it is the offer with status `accepted`. The unique index `idx_one_accepted_offer` guarantees that there is at most one chosen or accepted offer.

---

## 3. Phase log

The entries for Phases 0–6 were written after Phase 7, from the code, the tests, PROGRESS.md and the git history. "Problems and fixes" lists only what those sources record. The numbers in each entry are the tests of that phase in the latest full run.

### Phase 0: Repository scaffold (`50cacc7`)

**Built:** one repository with two npm workspaces, `client/` and `server/`. One command installs everything and one starts everything.

**How it works**
- `npm run dev` in the root `package.json` starts both parts with `concurrently`.
- `createApp({ db, sessionSecret })` in `server/src/app.js` builds the Express app without starting it. `server/src/index.js` starts it.
- `client/vite.config.ts` forwards `/api` to port 3001, so the browser sees only one address.
- `loadConfig()` in `server/src/config.js` uses a development default if `SESSION_SECRET` is missing, but refuses to start without it in production.

**Key decisions**
- The app is separate from the server start, so tests can use the app without a port.
- The proxy means we need no CORS settings, and cookies just work.

**Problems and fixes**
- If port 5173 was taken, Vite would silently move to another port. `strictPort: true` makes it stop with a clear error instead.

**Tests:** `health.test.js`, 1 test.

**Demo:** run `npm install` and `npm run dev`, then open http://localhost:5173.

### Phase 1: Database, demo data and test harness (`bb7884b`)

**Built:** the full schema, the demo data, one error format for the whole API and helpers for tests.

**How it works**
- `openDb(path)` in `db/connection.js` opens SQLite, switches on foreign keys and WAL mode, and creates missing tables.
- `seed(db)` in `db/seed.js` inserts the demo data in one transaction. Dates are relative to now, so the demo never looks old. On the first start, `index.js` runs it automatically.
- `normalizeText()` makes search work with Bosnian letters: "ČIŠĆENJE" and "ciscenje" become the same text. It is also registered as the SQL function `normalize_text`.
- Services throw `AppError` (`lib/errors.js`). `errorHandler` turns every error into `{ error: { code, message, fields } }`.
- `makeTestApp()` in `tests/helpers.js` gives each test a new app with a database in memory.

**Key decisions**
- The server sends error *codes* and *rules* such as `{ rule: "length", params: { min: 5, max: 120 } }`, not finished sentences. That way the client can show them in either language.
- Important rules are also in the database (`CHECK`, `UNIQUE`, foreign keys), so a bug in the code can't break them.

**Problems and fixes**
- SQLite ignores upper and lower case only for English letters. `normalize_text` fixes that.
- zod reports only the limit that was broken, but our format needs both. Our length checks use `.refine()` and carry `min` and `max` themselves.
- macOS would let us delete a database that a running server still uses. `reset-db.js` first checks whether anybody has it open (`isInUse()`), and then stops with a clear message.

**Tests:** `db.test.js` 11, `errors.test.js` 5, `resetDb.test.js` 2.

**Demo:** stop the server, run `npm run db:reset` and look at `server/data/hub.db` in a SQLite viewer.

### Phase 2: Authentication (`070d23f`)

**Built:** register, login, logout, sessions, admin protection and the admin's user list.

**How it works**
- `hashPassword()` stores only a bcrypt hash of the password.
- `startSession()` in `middleware/auth.js` creates a new session id at every login. The cookie `hub.sid` holds only a signed session id.
- `loadUser()` reads the user from the database on every request, so `req.user` is always up to date.
- `requireAuth` answers 401 and `requireAdmin` 403. One line at the top of `adminRoutes()` protects all admin routes.
- `validate(schema)` checks the input and removes unknown fields, so nobody can register with `role: "admin"`.

**Key decisions**
- Sessions instead of JWT: logging out really ends the session on the server.
- An unknown email and a wrong password get the same answer, so it doesn't reveal who has an account.
- `USER_COLUMNS` in `services/users.js` leaves out `password_hash`, so it can't leak by accident.
- Passwords aren't trimmed, because a space can be part of a password.

**Problems and fixes:** none recorded. Two side effects to know about: restarting the server logs everyone out, and all browsers on one computer share the limit of 20 login attempts in 15 minutes.

**Tests:** `auth.test.js`, 18 tests.

**Demo:** log in with a wrong password, then with `amina@demo.test` / `Demo1234!`. In the browser's developer tools, show that the cookie is `HttpOnly`.

### Phase 3: Frontend foundation and design system (`276482a`)

**Built:** layout, navigation, login and registration pages, both languages, and the shared components and hooks that all later pages use.

**How it works**
- `request()` in `lib/api.ts` is the only place that calls `fetch`. Every failure becomes an `ApiError`.
- `useFetch` loads data and refreshes it quietly when the window gets focus again. `useMutation` runs an action, blocks double clicks and shows errors.
- `useI18n()` gives `t('help.title')`. The type `Translations` is made from `en.ts`, so the build fails if a Bosnian text is missing.
- `plural()` in `i18n/translate.ts` knows the Bosnian rules: 1 ponuda, 3 ponude, 5 ponuda.
- `ProtectedRoute` sends visitors to `/login?next=...`. `safeNext()` accepts only addresses on our own site.

**Key decisions**
- Our own small translation system instead of a library: it is short enough to explain completely.
- Rules for form fields exist only on the server. The client just shows what the server reports.

**Problems and fixes**
- Chrome and Edge write Bosnian dates wrong ("2026 M11 12"). `lib/format.ts` builds dates from our own month names, in Sarajevo time.
- The Bosnian menu doesn't fit on a tablet, so the navigation becomes a menu button below 1024 px.
- A toast that is already open has to change language too, so toasts get `<Trans k="..." />` instead of finished text.

**Tests:** `npm run build` (type check and build).

**Demo:** switch EN | BS on the login page. Everything changes without a reload.

### Phase 4: Help requests and moderation, backend (`bc89842`)

**Built:** create, list, search, read, edit and cancel requests. The admin can approve, reject and close them.

**How it works**
- `getHelpRequest(db, user, id)` in `services/helpRequests.js` is the one place that decides who may see a request and what they may do. Every other action calls it first.
- It returns `viewer` flags such as `canEdit` and `canOffer`. The client shows its buttons from these flags.
- `listHelpRequests()` has four scopes: `board`, `mine`, `volunteering` and `all` (admin only).
- `stopRequest()` ends a request and declines all waiting offers in one transaction.

**Key decisions**
- **404 instead of 403** when you may not see a request. "Forbidden" would reveal that it exists.
- Permission rules live only on the server, so the client can't disagree with them.

**Problems and fixes**
- `%` and `_` have a special meaning in SQL `LIKE`. `containsPattern()` in `lib/search.js` escapes them, so "50%" finds only "50%".

**Tests:** `helpRequests.test.js`, 39 tests.

**Demo:** log in as Dino and open his pending LinkedIn request. Log in as Emir and open the same address: "This request isn't here".

### Design change: the river (`a2bf5b2`, `9745a27`, `94f706a`)

Between Phases 4 and 5 the team chose a new main idea and updated the plan. The full stop in "From information to action." is a spring, and a river flows from it through the home page. The pictures mean the same thing everywhere: a paper boat is a request, the amber boat is the volunteer, a sheet of paper is the content of a request, and the bridge stands for community actions.

- `River.tsx` draws the river through all elements marked `data-river`, so the normal page layout decides its course. `riverGeometry.ts` calculates the curves.
- Animating the one big drawing would make the browser repaint it in every frame. Only small separate elements move.

**Demo:** scroll the home page. The boat follows the river, and at "Matched" the second boat joins.

### Phase 5: Offers, matching and completion, backend (`92fe5ee`)

**Built:** offer help, withdraw, accept, decline and complete.

**How it works**
- `acceptOffer()` in `services/offers.js` changes three things in one transaction: this offer is accepted, the other waiting offers are declined, and the request becomes matched.
- `createOffer()` brings back the same offer if the volunteer withdrew it earlier, because there is one offer per person and request.
- `completeHelpRequest()` stores the hours (0.5 to 100, in steps of 0.5).

**Key decisions**
- The transaction makes it impossible to have a matched request without a volunteer. A test breaks one step on purpose and checks that nothing was saved.
- A declined volunteer can't offer again on the same request. Someone who withdrew can.

**Problems and fixes**
- Windows and macOS use different line endings. `.gitattributes` now keeps them the same on every computer (`6c80a04`).

**Tests:** `offers.test.js`, 24 tests. The last one plays the full story, from asking to completed.

**Demo:** use the pages from Phase 7.

### Phase 6: Private chat, backend (`e23601a`)

**Built:** reading and sending messages between the two matched people.

**How it works**
- `listMessages()` and `sendMessage()` in `services/messages.js`. With `?after=12` the server sends only messages newer than number 12.
- Only the requester and the accepted volunteer can write, and only while the request is matched. Afterwards the chat stays readable. An admin can read it but not write.

**Key decisions**
- Asking every 5 seconds (polling) instead of WebSockets: much simpler, and fast enough for arranging a meeting.
- Messages are stored exactly as written. React shows them as plain text, so HTML in a message is harmless.

**Problems and fixes**
- The plan didn't say what to do with more than 100 messages. The first 100 would hide the newest ones, so the chat opens with the newest 100.

**Tests:** `messages.test.js`, 22 tests.

**Demo:** use the pages from Phase 7.

### Phase 7: YouthHelp frontend (`3e9d6fb`)

**Built:** the board, the form, the request page and "My activity". The whole help flow now works in the browser, in both languages.

**How it works**
- `HelpBoardPage.tsx`: `useDebounced()` waits 300 ms after the last letter before it searches. Requests appear as sheets of paper (`RequestCard`, `Paper`).
- `HelpNewPage.tsx` and the edit dialog share one form, `RequestForm`.
- `HelpDetailPage.tsx` shows each person the right parts, based on the `viewer` flags:
  - **Owner:** `OwnerActions`, `OfferList`, `CompleteDialog`
  - **Volunteer:** `OfferForm`, `MyOffer`
  - **Admin:** `AdminActions` with `NoteDialog`
- `StatusTimeline.tsx` draws the river with the boat at the current step. The steps are also there as text.
- `ChatBox.tsx`: the hook `useMessages()` loads the chat and polls every 5 s, only while the tab is visible and the request is matched.

**Key decisions: where we deviated from the plan or from earlier phases**

1. **Outdated pages reload themselves.** Two shared hooks from Phase 3 changed:
   - `useMutation` has a third function, `onOutdated`, which runs after a 404 or 409. It usually reloads the data.
   - `useFetch` no longer keeps old data on the screen when a quiet refresh answers 404.
   - *Why:* if Sara has a request open while Amina accepts Emir, Sara's page still shows "I want to help". Now a click shows the error and then the real state.
2. **Safer chat polling.** The Phase 6 notes suggested asking for messages after "the last one on the screen".
   - *The problem:* Emir writes number 11. Before Amina's next poll, she sends number 12. Her screen ends at 12, so the next poll asks for "after 12" and number 11 never appears.
   - *The fix:* only answers to GET move the position forward. After sending, the chat asks for everything new and gets 11 and 12 in the right order.
3. **The hours field is a text field with − and + buttons**, not `<input type="number">`.
   - *Why:* in an English browser, a number field can drop the comma, so "1,5" becomes 15. Our field accepts both "1,5" and "1.5". The server still checks the limits and the steps.
4. **A cancelled request without a match shows only "Pending → Cancelled".**
   - *Why:* the API doesn't say whether the request was open before it was cancelled, and we don't want to show a guess. With a matched volunteer it shows Pending → Open → Matched → Cancelled.

**Problems and fixes**
- On phones "Na čekanju" broke into two lines, the amber boat was cut off at the edge, and the tabs on "My activity" were 3 px too wide at 320 px in Bosnian. All three are fixed.
- The dark water ended in a hard line at the current step. Now it fades out.

**Test results**
- `npm run build`: no errors. `npm test`: 121 of 121 passed (122 after the review below).
- A temporary script played the story in Edge with six users and a separate database in memory. It covered double clicks, a page that is out of date, the chat problem from point 2, both languages, and widths of 320, 375, 768 and 1280 px. All checks passed. The script isn't in the repository.

**Demo** (three browser profiles: Amina, Emir, admin)
1. Amina: *Ask for help*, fill in the form, send. The status is Pending.
2. Admin: open the same address and click *Approve*.
3. Emir: open the board, choose the request, write a message, *I want to help*.
4. Amina: click into the window. The offer is there. *Accept*.
5. Write to each other. Each message appears in the other window within about 5 seconds.
6. Amina: *Mark as completed*, 1.5 hours. The chat closes, and the boats reach the end.

### Review of Phases 4–7 (`7009c80`)

After Phase 7 we compared the code with Part A of the plan. Permissions, statuses and the API matched. We found 15 smaller problems (5 medium, 10 low) and fixed the first ten.

| Problem | Fix |
|---|---|
| Someone who typed their email as their name published it | `registerSchema` refuses names with `@`. New rule in A9.3 |
| After a success, the button worked again before the page had reloaded, so a second click gave an error | `useMutation` waits for the reload |
| The chat looked quiet when the connection was lost | `ChatBox` shows "New messages can't load right now" and keeps trying |
| A long name without spaces made phones scroll sideways | Long names break into several lines |
| The red button had a contrast of 4.09, and 4.5 is required | Solid red with white text: 5.18 |
| "Nobody needs help right now" appeared for a moment after clearing a search | `HelpBoardPage` remembers whether the results on the screen were filtered |
| With more than 100 open requests, the page said there were 100 | It now says "The newest 100 open requests" |
| "two" as hours gave "This field is required" | Now "This value isn't valid" |
| "Cancel" stood next to "Cancel request" | The first button is now "Go back" |
| A broken address such as `/help-requests/%ZZ` gave 400 | `errorHandler` answers 404 |

We repeated the same checks in the browser after the fixes, and played the whole story again. Everything passed. The open points are in section 7.

### Phase 8: Community Action, backend (`455498c`)

**Built:** the whole life of an initiative in the API: propose, moderate, sign up, leave, cancel, and record who came.

**How it works**
- `getInitiative(db, user, id)` in `services/initiatives.js` decides who may see an initiative and what they may do, the same idea as for help requests. The difference: visitors can see public initiatives, so `user` can be `null`.
- `listInitiatives()` has three scopes: `public` (no login), `mine` (created or joined) and `all` (admin only).
- `PUBLIC_ORDER` sorts the public list: upcoming with the next one first, then past ones that wait for confirmation, then completed ones.
- `joinInitiative()` checks in this order: your own (403), not approved, already signed up, full, already over (all 409).
- `completeInitiative()` saves the attendance and the new status in one transaction. People who aren't listed stay "unknown" instead of "didn't come".
- Only the creator and the admin get the names of the people who signed up. Everybody else gets the number.

**Key decisions**
- Every date is saved in UTC in exactly one format, because SQLite compares our dates as text. The client has to send a time zone.
- An initiative can be completed before its date. The plan wants this, so that it works in a live demo.
- Someone who signed up can still open a cancelled initiative. Otherwise they would only see "not found" and not learn that it was cancelled.

**Problems and fixes**
- If an edit leaves out the capacity, the limit must stay. A default value in the zod schema would also apply to edits and could remove the limit without anybody noticing. The schema has no default, and `createInitiative()` fills in "no limit" instead. A test covers it.

**Test results:** `initiatives.test.js`, 40 tests. All 162 tests pass. To check the tests themselves, we broke seven rules on purpose, one at a time (for example "full" or "who sees the names"). Each time at least one test failed.

**Demo:** use the pages from Phase 9. To see the raw API, start the server and open http://localhost:3001/api/initiatives in the browser: the CV workshop and the river clean-up are there. Then open http://localhost:3001/api/initiatives/3: the chess tournament is still pending, so a visitor gets 404.

### Phase 9: Community Action, frontend (`4fe1ccb`)

**Built:** the list of actions, the form, the page of one action, and the tab "My actions". Visitors can look at everything public and are asked to log in when they want to take part.

**How it works**
- `InitiativesPage.tsx` shows three sections: "Upcoming", "Awaiting confirmation" and "Completed". The server already sends them in the right order. An empty section disappears.
- `InitiativeDetailPage.tsx` shows each person the right parts, based on the `viewer` flags:
  - **Everybody else:** `TakePart` (sign up, leave, or log in first)
  - **Organizer:** `OrganizerActions` and `ParticipantList`
  - **Admin:** `AdminActions` and `ParticipantList`
- `AttendanceDialog.tsx` has one checkbox per person, all ticked at first. The organizer unticks whoever didn't come.
- The stone bridge stands for community actions, as on the home page. The date blocks have the color of its stones.

**Key decisions**
- **Event times always mean Sarajevo time.** A `datetime-local` field knows no time zone, and `new Date(value)` would use the one of the computer. Then "18:00" typed on a laptop set to New York would appear as midnight on the site. `fromDateTimeInput()` in `lib/format.ts` converts from Sarajevo time instead.
- **The number of spots is a text field.** A number field hides a wrong entry from our code, and an empty field means "no limit", so a typo could remove the limit.
- After logging in from "Log in to take part", people return to the same action.

**Problems and fixes**
- If somebody leaves while the organizer has the attendance dialog open, the server refuses the old list. The dialog now loads the new list, keeps the ticks and says what happened.
- If two people want the last spot, the slower one sees "This action is full" and then the real state of the page.
- On wide screens only the arches of the bridge were visible. The drawing now keeps its proportions.

**Test results**
- `npm run build`: no errors. `npm test`: 162 of 162 passed (no new server tests, because this phase changes only the client).
- A temporary script played the checks of the plan in Edge with six people. It also covered the New York laptop in summer and winter, the last spot, the changed attendance list, long words, both languages, and widths of 320, 375, 768 and 1280 px. All passed. The story of Phase 7 was played again and still works.

**Demo**
1. Visitor: open *Actions*, then the CV workshop. "Log in to take part" leads to the login and back.
2. Dino: *Propose an action*. It is pending and not on the list.
3. Admin: open its address and click *Approve*. Now it is on the list.
4. Amina: *Sign up*. The number of spots changes.
5. Dino: *Mark as completed* and untick somebody. The page shows how many signed up and how many came.

### Phase 10: Strategy Tracker, backend (`84a0bad`)

**Built:** everybody can read and search the measures of the youth strategy. Admins can add, edit and delete them.

**How it works**
- `listMeasures()` in `services/strategy.js` filters by area, status and text, and sorts by code. `routes/strategy.js` only reads. Every change goes through `routes/admin.js`, where the first line lets only admins in.
- **The honesty rule** is in `checkHonesty()`: "In progress" and "Implemented" need the date on which somebody checked it.
- An edit is first combined with what is already saved, and then checked. Otherwise an admin could send only `status: "implemented"`, and the missing date would go unnoticed.
- `isWebLink` in `validation/schemas.js` accepts only `http://` and `https://` as a source.

**Key decisions**
- The database guarantees that each code exists only once (`UNIQUE`). The service only turns its error into 409 `CODE_TAKEN`. Looking first and saving afterwards would need two steps for the same result.
- A new measure counts as a sample unless the admin says otherwise. Forgetting the field can't make an invented measure look official.

**Problems and fixes**
- "Not in the future" depends on the place. Between midnight and 1 or 2 a.m. in Sarajevo it is still yesterday in UTC, so the server would have refused today's date. `todayInSarajevo()` fixes that, and a test covers it.
- A link such as `javascript:alert(1)` would run code when somebody clicks on "Source". It is refused, and so are `ftp:`, `data:` and links without `//`.

**Test results:** `strategy.test.js`, 20 tests. All 182 tests pass. As in Phase 8, we broke seven rules on purpose, one at a time, and the tests noticed each one.

**Demo:** use the page from Phase 11. To see the raw API, start the server and open http://localhost:3001/api/strategy, or http://localhost:3001/api/strategy?status=not_verified to see the one measure that nobody has checked.

### Phase 11: Strategy Tracker, frontend (`7dab6c9`)

**Built:** the public page with all measures, their sources, filters, and an explanation of the statuses.

**How it works**
- `StrategyPage.tsx` loads two lists: all measures for the numbers at the top, and the filtered ones for the cards. So the numbers stay the same while somebody filters.
- `MeasureCard.tsx` shows the code, status, area, institution, the date of the check or "Not verified", the note with the page in the PDF, and the link to the source.
- `StatusGuide` explains each status in one or two sentences. On wide screens it stays next to the list while scrolling. On phones a link at the top leads to it.

**Key decisions**
- **The numbers at the top count only official measures.** The only measures "In progress" and "Implemented" in our data are invented samples. If we counted them, the page would claim that something was implemented. The samples have their own number.
- The quotes from the strategy are marked as Bosnian (`lang="bs"`), so a screen reader pronounces them correctly in English mode too.
- The description opens with the browser's own `<details>` element. It works with the keyboard and needs no library.

**Problems and fixes**
- "Try again" after a failed load first brought back only the list and not the numbers. Now it loads both.

**Test results**
- `npm run build`: no errors. `npm test`: 182 of 182 passed (this phase changes only the client).
- A temporary script checked the page in Edge as a visitor: filters, search without Bosnian letters, keyboard, links in a new tab, both languages, the error message, and widths of 320, 375, 768 and 1280 px. All passed. The stories of Phases 7 and 9 were played again and still work.

**Demo**
1. Open *Strategy* without logging in. Point out the numbers: 6 official measures, none of them "Implemented".
2. Choose the status "Not verified": one measure, and the guide says why this is honest.
3. Click *Source* and go to the page that the note names.
4. Choose "Implemented": only a sample, clearly marked.

### Phase 12: Impact statistics, Impact page and Home page (`80eb8f4`)

**Built:** live statistics, a page that shows them, and the missing parts of the home page: the live numbers, the next three actions, "Why?" and the measures from the database.

**How it works**
- `getStats()` in `services/stats.js` counts everything in the database on every request. Nothing is stored, so the numbers can't be out of date.
- `ImpactPage.tsx` shows five big numbers and two charts. `CountUp` counts from zero once. Later changes appear directly.
- `StatusChart.tsx` draws horizontal bars with the name and the number next to each bar. Screen readers get the same data as a table.
- On the home page the numbers follow the story of Amina's request: first one example, then all of them together.
- `RiverSide` keeps the river next to a block of text for its whole height.

**Key decisions**
- **The strategy has its own section**, with a sentence saying that volunteer work isn't the implementation of the strategy. This is one of the honesty principles of the project.
- **The strategy chart leaves out the two invented samples** and says so. `/api/stats` includes them, as the plan requires, so the page counts the official measures itself.
- All bars have one color. They count the same thing, and the status is written next to each bar.
- The chart library is loaded only with the Impact page, so the other pages stay smaller.

**Problems and fixes**
- The river ran under the new headings, because the new blocks are taller than the old ones. A script that looks for text on the water found it. `RiverSide` and more space between the blocks fixed it.
- The chart left out the number 0. But "Implemented: 0" is exactly what people should see. Every bar now has at least one pixel.
- A volunteer whose only match was cancelled keeps the accepted offer in the database. The query therefore also looks at the status of the request.

**Test results**
- `stats.test.js`, 8 tests. All 190 tests pass. Six rules broken on purpose were all noticed.
- A temporary script in Edge completed a request in one window and checked that the numbers changed in the other one, without a reload. It checked the home page in six sizes from 320 to 1920 px for text on the water. All passed, and so did the stories of Phases 7, 9 and 11.

**Demo**
1. Open *Impact* in one window and remember the numbers.
2. In another window, log in as Dino, open his math request and mark it as completed with 1.5 hours.
3. Click back into the first window: 5 hours became 6.5, and one more request is completed.
4. Scroll through the home page: the story, the same live numbers, the next action, "Why?" and the promises.

### Phase 13: Admin panel (`1e194db`)

**Built:** one page where the admin can do everything: decide about new requests and actions, close old ones, manage the strategy measures, and see all users.

**How it works**
- `AdminPage.tsx` has five tabs, each with a number. "Pending" comes first, and its number stands out while something is waiting.
- `ModerationQueue.tsx` shows the full text of everything that waits, so the admin can decide without opening each page.
- `RequestsTable`, `InitiativesTable`, `StrategyTable` and `UsersTable` share the frame `AdminTable`. On phones it scrolls sideways inside its box.
- `MeasureForm.tsx` explains the honesty rule while the admin fills it in: with "In progress" or "Implemented", the field "Checked on" becomes required. The server checks it again.

**Key decisions**
- Approve, reject and close exist once, in `ModerationButtons.tsx`. The panel and the detail pages use the same buttons.
- New measures start as "Not verified" and as "Invented sample". The admin has to change both on purpose.
- The open tab is part of the address. "Back" from a request returns to the same tab.
- The page is protected twice: `AdminRoute` hides it, and the server refuses every admin request from other users.

**Problems and fixes**
- A list contains at most 100 items. An old request that still waits could be missing among 100 newer ones, so the waiting items are loaded separately.

**Test results**
- `npm run build`: no errors. `npm test`: 190 of 190 passed (this phase changes only the client).
- A temporary script played the whole demo script (Part C of the plan) in Edge with three people, using only the interface. It also tested every tab, the measure form with all its errors, both languages, and widths from 320 to 1280 px. All passed, and so did the stories of the earlier phases.

**Demo**
1. Log in as admin and open the menu → *Admin panel*. Two things are waiting.
2. Approve the LinkedIn request. Reject the chess tournament with a reason.
3. *Strategy* → *New measure*. Choose "Implemented" and leave the date empty: the form refuses it.

### Phase 14: UX polish (`761cf35`)

**Built:** no new features. We checked every page in both languages, as a visitor, a user and an admin, and fixed what we found.

**How we checked**
- A script opened 31 combinations of page and role in two languages and two widths. It looked for accessibility problems (axe), texts in the wrong language, small buttons, sideways scrolling and errors in the console.
- A second script opened the dialogs and menus, used only the keyboard, switched motion off, and tried 320 and 768 px.
- Lighthouse measured five pages.

**Problems and fixes**

| Problem | Fix |
|---|---|
| The active menu item and the inactive tabs had too little contrast (about 4.1, and 4.5 is required) | Darker text |
| On phones, the tables in the admin panel couldn't be scrolled with the keyboard | Their frame can now have the focus |
| Some links were only 17 to 37 px high | At least 40 px |
| After an error, people had to look for the wrong field | `useFocusFirstError` puts the cursor there |
| Dialogs and hover effects still moved with "reduced motion" | One rule in `index.css` stops everything. The second boat on the home page also ignored the setting |
| There was no icon in the browser tab and no description | `favicon.svg` and a description in `index.html` |

**What was already fine:** no text in the wrong language, no sideways scrolling, and no missing headings.

**Test results:** Lighthouse gives Accessibility 100 on the home page, Strategy, an action, Impact and Login. Both scripts find nothing anymore, except one false alarm: the title on a request card is a small link, but it covers the whole card. All 190 tests pass, and the stories of the earlier phases still work.

**Demo:** send an empty form and watch the cursor jump to the first field. Use the site with only Tab, Enter and Esc.

### Phase 15: Hardening, README and demo readiness (`d9b0439`)

**Built:** security tests, a complete README, and `npm run demo`, which starts with fresh demo data.

**How we checked the server**
- `security.test.js` tries SQL injection in the search, the login and the ids. It opens every list and every page as the admin and looks for password hashes, and as a normal user it looks for other people's emails and surnames.
- A temporary script compared the permission flags with reality: 7 people, every status, every action, 2792 combinations. The server allowed an action exactly when the flag, or the rule in the plan, said so. There was no mismatch, so no missing permission check had to be added.

**Problems and fixes**

| Problem | Fix |
|---|---|
| `npm install` failed in a fresh copy of the project. npm tried to compile `better-sqlite3`, although the package brings its own binary | `.npmrc` with `ignore-scripts=true`. No package of ours needs an install script |
| A title of invisible characters was accepted | It counts as empty |
| An edit without any changes looked like a change | It leaves the time of the last change alone |
| An offer that was withdrawn and sent again could be in the wrong place | Offers are sorted by their last change |

The first problem is the most important one: the project worked on our computer, but a teammate or a teacher without C++ tools couldn't have installed it.

**Test results**
- 207 of 207 tests pass, 14 of them in `security.test.js`.
- A fresh copy was installed with only the steps of the README. The tests and the build pass there, and the whole demo script was played twice against `npm run demo`.

**Demo:** `npm run demo`, then the demo script in the README.

### Phase 16: Browser test of the demo story

**Built:** `npm run e2e` plays the most important part of the demo by itself, in a real browser.

**How it works**
- `e2e/demo.spec.ts` opens three separate browser sessions: Amina, the admin and Emir. Amina asks for help, the admin approves, Emir offers, Amina accepts, they write to each other, and Amina confirms one hour. At the end, the Impact page must show one more request and one more hour.
- `playwright.config.ts` first creates a new database, then starts the server and the finished build on their own ports.

**Key decisions**
- Its own database and ports: the test can't damage the demo data, and it can run while the site is open.
- It uses the browser that is already installed. Playwright would otherwise download its own.

**Problems and fixes**
- Vite doesn't allow two development servers in one project. The test now uses the finished build, which is also closer to a real deployment.
- Recording a trace made the test twice as slow (45 seconds, with a limit of 60). It now takes about 26 seconds and saves a screenshot if it fails.

**Test results:** passed in every run. To be sure that it can fail, we changed the expected number once, and it failed.

**Demo:** run `npm run e2e`. Every step of the story appears in the terminal with its time.

### After Phase 16: boats and start screen

**Why:** the team found the start screen empty, and the boats "behind". We measured it: while scrolling, the boat should be at 60% of the screen height, but it left the screen at the top and came back only when the scrolling stopped. On phones, the paper also hid up to 37% of it.

**What changed**
- The browser itself now keeps the boats in place with `position: sticky`. Our code only moves them sideways, to the middle of the river. They stay at 60% and on the water during the whole scroll, also on phones.
- The boats sail in front of the paper, but still behind the stones of the bridge.
- `RightNow.tsx` fills the empty place next to the title with live information: a white boat for every open request, an amber boat for every active volunteer, and the next action.

**Problem and fix:** the boat was first drawn about 50 px too low, because a negative margin also moved its container. It is now centered without margins.

### After Phase 16: a new order of the pages (`2b095e5`)

**Why:** the most useful things were hidden. Nothing told Amina that somebody had offered help, and on the page of an action the big bridge pushed "Sign up" to the end of the screen.

- After logging in, the home page starts with "Hi, Amina." and what waits for her (`MyOverview.tsx`).
- "My activity" is in the main menu, with the number of offers that wait for an answer (`useWaitingOffers.ts`). It updates itself after every change.
- The main buttons come first: offers before the timeline, "Sign up" above the bridge.
- Cards say something useful: "No offers yet" or "12 spots left" instead of "Open" and "Approved".

### After Phase 16: many boats, one goal

**The idea:** one person asks, one person helps, and then many more join. So Amina's boat starts alone at a small spring. Lejla joins where the two are matched. After the story, one boat joins for every further request and volunteer in the database. At the end, all of them gather on the lake around one goal: "An Ilidža where nobody has to figure everything out alone."

**How it works**
- `Fleet.tsx` plans the boats and moves them. All of them follow the first one, so only one position has to be measured while scrolling.
- `Riverbank.tsx` draws reeds, stones, trees, a paper swan and fish. It looks for free places along the water and avoids all texts, so it works for every screen size and both languages.

**Honesty:** the goal on the lake belongs to the people on the site. The promises of the municipality come after it, with distance, because volunteer work doesn't fulfill the strategy.

**Test results:** a script followed the boats in five screen sizes. They were always on the water, never covered a text and never left the screen. Scrolling stays at about 60 frames per second (measured on one computer). With "reduced motion" nothing moves by itself.

### After Phase 16: the morning redesign

**Why:** the team wanted a more premium look and liked the structure of the GTA VI website. We took over its principles, not its pictures or its dark colors: our site looks like a morning at the spring.

**What changed**
- **Top:** a slim picture banner that scrolls away, and below it only the logo and a menu button. The page itself gets all the space.
- **Menu:** a panel from the right with large links, the account and the language. It is the same on phones and computers.
- **Go to top:** a round button at the bottom right, after scrolling.
- **Background:** a soft gradient. On the home page it gets warmer on the way down the river, until the sun rises at the goal.
- **Type:** Archivo, narrow and in capitals, for large titles, and Hanken Grotesk for texts. Both have č, ć, đ, š and ž.

**How it works:** all colors are variables in `index.css`. The class `dark` gives them other values in the menu and on the lake, so the same buttons and badges work on light and on dark areas.

**Problems and fixes**
- The logo was hard to see above the dark lake. `useOverDarkWater.ts` checks what is under it and switches it to light colors.
- The sheet next to the title covered part of it on medium screens. It now hangs below the first line.
- With the new type, the sheets of the story became taller, and on phones a boat covered some words. The river now turns only after the sheet.

**Test results:** the scripts from the earlier phases passed again with the new menu: the whole help story, actions, strategy, admin panel, keyboard and reduced motion. The title and the main button fit on the first screen in 9 window sizes and both languages. axe found no contrast problems. One link ("Selling used books" on "My activity") is 26 px high on phones, which is small but allowed (WCAG AA asks for 24 px).

### After Phase 16: an admin confirms the match

The proposal says that an admin coordinates the match, but the student alone decided. Now:
- *Accept* gives the offer the new status `chosen`. The request stays open, and there is no chat yet.
- The admin confirms or refuses it, in the queue of the admin panel or on the page of the request.
- Until then, the student can decline the chosen volunteer, and the volunteer can withdraw.
- Impact also shows all requests, offers, approved actions and sign-ups.

The database schema changed. A database from before needs `npm run db:reset`; the server says so when it starts.

### After Phase 16: language popup and English measures

- A button next to the menu changes the language. On the first visit it asks by itself.
- In English, the official measures are now shown in our own translation, and the page says so. In Bosnian, it shows the exact quotes. The database keeps only the quotes, so the source stays unchanged.
- In Bosnian, the demo requests, offers, chats and actions are shown in Bosnian too. What real users write stays as they wrote it.
- The search on the strategy page finds words in both languages.

### After Phase 16: more ways to help

Before, the only way to get help was to post a request and wait. Now there is also:
- **Help right now** (`/now`): guides, a CV template, and numbers from official sources, without an account.
- **Youth map** (`/map`): places in Ilidža for sport, learning and free time, on a map and in a list.
- **Volunteers** (`/volunteers`): volunteers say what they can help with, and students ask them directly. One approval by an admin opens the chat.
- **Anonymous requests:** other users don't see the name. The matched volunteer and the admins do.
- **Thank-you note and volunteer confirmation:** a page to print, with the confirmed hours.
- **Ideas** (`/ideas`): others support them, and an idea can grow into a community action.
- **Opportunities** (`/opportunities`): an admin adds them, and they disappear after the deadline. The demo entries are marked as samples.
- **Reports:** for requests, chats, actions, volunteers and ideas. They arrive in the admin panel.

---

### Final technical and QA sprint

- **Attendance and impact.** Route validation rejects duplicate attendance IDs with the existing field error format. Completion remains transactional, and tests assert that a replay leaves attendance and volunteer hours unchanged. Real outcomes are represented by recorded participation and assistance. The seeded outcomes are labeled as test data.
- **Accounts.** Registration rejects passwords beyond bcrypt's UTF-8 byte limit. Tests cover valid and invalid ASCII and multibyte inputs, and check that rejected registration creates no account or session. Explicit logout ignores late session-expiry responses from in-flight requests.
- **Persistence and browser tests.** A temporary-file test reopens SQLite and verifies recorded hours are still linked to the right volunteer. Playwright uses a new in-memory database and loopback server for each built-client scenario. It checks independent roles, moderation, conversations, participation, official-only summaries and small-screen navigation.
- **Bundle.** The admin route loads its own 23.97 kB minified chunk. The main entry dropped from 835.89 kB immediately before the split to 813.03 kB after it. Vite still warns about the main entry size. Direct admin navigation and the loading state are covered in Edge.

## 4. Decisions log

| Decision | Reason | Alternatives |
|---|---|---|
| React + Vite, separate Express server | Clear split between client and server, easy to explain | Next.js: more concepts than we need |
| SQLite in one file | No database server to install. Our data is relational | PostgreSQL: more setup. MongoDB, Firebase: not a good fit for relations |
| Plain SQL with `?` placeholders | We can explain every query, and it protects against SQL injection | An ORM such as Prisma |
| Sessions in a cookie | Simple, and logout really works. JavaScript can't read the cookie | JWT: hard to cancel before it expires |
| Permissions only on the server, sent as `viewer` flags | One place for the rules | Repeating the rules in the client, where they could differ |
| 404 for things you may not see | Doesn't reveal that they exist | 403 everywhere |
| Transactions for changes in several rows | All or nothing | Separate updates, which can stop halfway |
| Error codes and rules instead of sentences | Two languages, and the server doesn't need to know which one | Translated messages from the server |
| Our own i18n | Small, and TypeScript checks for missing texts | A library such as i18next |
| `useFetch` and `useMutation` | About 100 lines that the team understands | TanStack Query, Redux |
| Chat with polling every 5 s | Simple and good enough for the purpose | WebSockets / Socket.io |
| The student chooses, an admin confirms the match | The student decides who helps, and the admin protects young users (as in the proposal) | Only the student decides, or only the admin |
| Moderation before publishing | Protects young users and keeps out spam | Publish first, remove later |
| A menu panel instead of a bar with links (redesign) | Calm pages, and one navigation for all screen sizes | Links that are always visible: faster to reach, but they need a bar |
| The river as the design idea | Tells the story of one request with the same pictures everywhere | Standard template with icon cards |
| Reload after 404 or 409 (Phase 7) | No buttons that can't work anymore | Only an error message, and the user reloads |
| Only GET moves the chat position (Phase 7) | No message can be skipped | "After the last message on the screen", which could lose one |
| Text field with − and + for hours (Phase 7) | "1,5" can't become 15 | `<input type="number" step="0.5">` |
| No `@` in names (review) | Names are public, emails never are | Only a hint next to the field |
| No install scripts (`.npmrc`, Phase 15) | The project installs on every computer, and packages can't run code during the installation | Every teammate installs the C++ build tools |
| One set of buttons for moderation (Phase 13) | The panel and the detail pages can't behave differently | Separate code in each place |
| Statistics are calculated on every request (Phase 12) | Always right, and fast enough for this amount of data | Stored counters, which can become wrong |
| Samples aren't counted in the summary of the strategy (Phase 11) | An invented example must not look like progress | One number for everything |
| The honesty rule is checked on the combined result of an edit (Phase 10) | A partial edit can't go around it | Checking only the fields that were sent |
| New measures count as samples by default (Phase 10) | A forgotten field can't make invented data look official | Official by default |
| Typed times mean Sarajevo time (Phase 9) | The site shows Sarajevo time everywhere | The time zone of the computer, which can be wrong |
| Names of participants only for the creator and the admin (Phase 8) | Nobody else needs to know who goes where | A public list of participants |
| Attendance can be "unknown" (Phase 8) | We don't claim that somebody was absent when nobody recorded it | Absent by default |
| "Pending → Cancelled" without a match (Phase 7) | Shows only what we know | Guessing, or a new field in the API |

---

## 5. Testing summary

**Automatic.** `npm test` runs Vitest and Supertest. Backend tests use in-memory SQLite, except file-based reset, schema and persistence tests that use temporary files. `npm run e2e` builds the client and runs browser tests against an isolated copy of the seed. No coverage percentage is configured.

**Final run.** 246 backend tests passed across 13 files, and nine Edge scenarios passed across five spec files. There were no failures or skipped tests. TypeScript and the Vite build passed.

| File | Tests | What it checks |
|---|---|---|
| `health.test.js` | 1 | The server answers |
| `db.test.js` | 13 | Schema, demo data and relationships, one accepted offer per request, search letters |
| `errors.test.js` | 5 | Error format, broken JSON, too large body, no details in 500 errors |
| `resetDb.test.js` | 3 | Safe reset behavior and volunteer records surviving a database reopen |
| `auth.test.js` | 22 | Register, password limits, login, logout, session, rate limit, admin only |
| `helpRequests.test.js` | 41 | Who sees what, search, edit, cancel, moderation |
| `offers.test.js` | 32 | Offer, withdraw, choose, confirm, decline, complete, and the full story |
| `messages.test.js` | 22 | Who reads and writes, closed chats, polling |
| `initiatives.test.js` | 43 | Visitors, moderation, unique sign-ups, attendance validation and completion replay |
| `strategy.test.js` | 20 | Public reading, filters, admin changes, the honesty rule, safe links |
| `stats.test.js` | 8 | The numbers of the demo data, what counts and what doesn't, no personal data |
| `community.test.js` | 21 | Anonymous requests, thank-you notes, confirmation, volunteers, ideas, reports, opportunities |
| `security.test.js` | 15 | SQL parameterization, cookies, security headers, private fields, generic errors and denied writes |

**Type check and build:** `npm run build` passes. It also proves that both languages have the same texts.

**Accessibility:** axe and Lighthouse in Phase 14, and axe again after the redesign. Lighthouse in Phase 14: 100 on five pages.

**In the browser.** Nine Playwright scenarios cover YouthHelp, Community Action, ideas, direct volunteering, Strategy, built-demo labels, accounts, localization, network recovery and responsive smoke checks. Unexpected page errors and server failures fail the tests.

---

## 6. Defense Q&A

**What happens when I click "Accept"?**
The client sends `POST /api/offers/:id/accept`. The server checks the login, whether you may see the request, whether you own it, and whether it is still open. Then `acceptOffer()` marks the offer as `chosen`. The request stays open until an admin confirms: `approveMatch()` changes the offer, the other offers and the request in one transaction. See the diagram in section 2.

**Why does an admin confirm the match?**
The proposal says that an admin coordinates it. The student still chooses who helps them, and the admin can stop a match that doesn't look safe. The private chat opens only after that.

**What if two people click at the same time?**
SQLite runs one write at a time, and our database library works synchronously, so the second request sees the result of the first and gets 409. In addition, the index `idx_one_accepted_offer` forbids a second chosen or accepted offer.

**Can I get more rights by changing the code in the browser?**
No. The client only hides buttons. Every rule is checked again on the server.

**Can I register as an admin?**
No. `validate()` removes unknown fields such as `role`, and `registerUser()` always writes `'user'`.

**How are passwords stored?**
As bcrypt hashes. Nobody can read the password from the database, and no API answer contains the hash.

**How do you prevent SQL injection and XSS?**
All values go into SQL through `?` placeholders. React shows text as text, and we never use `dangerouslySetInnerHTML`. Tests send `<script>` and `DROP TABLE` as chat messages and get them back unchanged.

**Why 404 and not 403 for somebody else's pending request?**
403 would confirm that the request exists.

**How does an anonymous request stay anonymous?**
The server doesn't send the name at all: `requester` is `null` for everybody except the owner, the matched volunteer and admins. `hideRequester()` decides that in one place, and a test checks that the name isn't anywhere in the answer.

**Isn't this an information portal again?**
No. The guides and numbers help when nobody can answer immediately. Everything else ends in an action: somebody asks, helps, supports or organizes.

**Who can read the chat?**
The two matched people and the admin. The admin can't write unless they are one of the two.

**Why polling and not WebSockets?**
It is simpler and a delay of up to 5 seconds is fine here. We ask only for new messages, and only while the tab is visible.

**How does Bosnian search work?**
`normalizeText()` turns both the text and the search term into simple letters: č and ć become c, š becomes s, ž becomes z, đ becomes dj.

**How do you make sure that no translation is missing?**
The type of the Bosnian dictionary is made from the English one. If a text is missing, `npm run build` fails.

**Why isn't the matched volunteer a column in `help_requests`?**
The accepted offer already says who it is. Storing it twice could lead to two different answers.

**What if two people take the last place at the same time?**
The server handles one request completely before the next one, because our database library works synchronously. The second person gets 409 INITIATIVE_FULL.

**Why can't I see who else signed up?**
Privacy. Only the organizer and the admin need the names. Everybody else sees the number.

**Can an admin simply mark a measure as "Implemented"?**
Only with the date on which it was checked, and every measure needs a source link. The server refuses anything else. It can't check whether the source really proves the claim: that is the admin's responsibility, and everybody can open the link.

**Where do the numbers on the Impact page come from?**
From SQL queries in `services/stats.js`, which run on every request. In the demo they count test data, and the page says so. `stats.test.js` compares them with the demo data from the plan.

**What is the source of "385 people" and "56.4%"?**
The official summary of the youth strategy, pages 2 and 4 of the PDF. The link is below the numbers.

**Is anything from the strategy really implemented?**
We don't claim that. Of the 6 official measures we track, 5 are "Planned" and 1 is "Not verified". The two with other statuses are invented samples and marked as such.

**What if the organizer's computer is in another time zone?**
It doesn't matter. The form says "Sarajevo time", and `fromDateTimeInput()` converts the typed time to UTC from there. We tested it with a browser set to New York.

**What if I want to run the project on my computer?**
`npm ci` and `npm run dev`. Ordinary startup keeps existing database records. See Phase 15 for the original fresh-install investigation.

**What do the boats on the home page mean?**
White boats are requests, amber boats are volunteers. Their number comes from the database, up to eight in total, so that the river stays calm.

**What was hard?**
The chat could skip a message when both people wrote at almost the same moment. The explanation and the fix are in the Phase 7 log, point 2.

---

## 7. Known limitations and future work

**Limitations now**
- Sessions are kept in memory: restarting the server logs everyone out. A real deployment needs a session store.
- New offers and status changes appear when the window gets focus. Only the chat updates by itself.
- Lists show at most 100 items, and a chat opens with the newest 100 messages. There are no further pages.
- There are no email or push notifications. People have to come back and look.
- There is no password reset, and users can't delete their account.
- The browser's own date picker uses the language of the browser, not our EN | BS switch. The plan accepts this.
- The search in the strategy doesn't look at the code or the institution.
- Admins can read private chats. That is intended for moderation, but users aren't told about it in the chat.
- The API doesn't say whether a cancelled request was ever open (see Phase 7, point 4).
- Browser accessibility checks cover selected keyboard interactions and layouts. Full screen-reader and contrast review remains manual.
- Some buttons depend on the status instead of a flag from the server. The server still checks every action.
- An admin can approve an initiative whose date has already passed. The plan doesn't forbid it.
- The Bosnian texts should be read by a native speaker before the presentation.

**Ideas after the project:** notifications, a session store, more pages in lists, and a way to report a message in the chat.

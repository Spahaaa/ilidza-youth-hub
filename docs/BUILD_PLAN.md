# ILIDŽA YOUTH HUB — MASTER BUILD PLAN

> **What this file is.** The single source of truth for building the Ilidža Youth Hub web app with an AI coding agent in VS Code.
> Part A is the complete system specification (product, rules, data, API, UI). Part B splits the build into small phases.
> Each phase is one prompt to the agent, followed by tests and a git commit, before the next phase starts.
>
> **Put this file at `docs/BUILD_PLAN.md` in the repo.** The agent re-reads it at the start of every phase.

---

## HOW TO USE THIS FILE (for the humans)

**You never paste this file into the chat.** It lives in the repo, and the agent reads it from disk.

### Step 1 — Prerequisites (once)
In a terminal:
```
node -v     → must be v22 or higher (otherwise install the LTS version from nodejs.org)
git -v      → must print a version
```

### Step 2 — Create the project (once)
1. Create a folder `ilidza-youth-hub` and open it in VS Code.
2. Create `docs/` inside it and put this file there as `docs/BUILD_PLAN.md`.
3. In the VS Code terminal: `git init`
4. (Optional, Claude Code only) install the Frontend Design plugin now. Set up the shadcn MCP **after Phase 0**, because it needs `client/` to exist. See "Optional: AI design tools".

### Step 3 — Kickoff (first chat, first message)
Open the agent's chat (Claude Code, Copilot agent mode or Cursor) in the project folder and send:
```
Read docs/BUILD_PLAN.md fully. Before writing any code, tell me in a few lines
what you understood the project is, and whether anything in the plan is unclear
or contradictory. Don't start building yet.
```
If its summary is right, send:
```
Do Phase 0 of docs/BUILD_PLAN.md. (docs/PROGRESS.md doesn't exist yet, you create it in this phase.)
```

### Step 4 — The loop (every phase after that)
1. Send: `Read docs/BUILD_PLAN.md and docs/PROGRESS.md. Do Phase N.`
2. Wait for the Phase report.
3. **You** run the phase's **Checks** (automated tests and/or clicking through the app). Don't skip them.
4. If something fails → use the **Fix prompt** (Part D) and repeat until all checks pass. Never move on with red tests.
5. Commit:
   ```
   git add -A
   git commit -m "<commit message from the phase>"
   ```
6. Go to the next phase.

Rule of thumb: **one phase = one request = one commit.** Never ask for two phases at once.

### Step 5 — Keeping the agent sharp (context management)
The agent's memory of the chat (its "context") fills up. When it gets full, the tool compresses or summarizes older messages, and the agent starts forgetting details and making mistakes. This file avoids that problem: **all the important knowledge lives on disk, not in the chat.** The agent re-reads it at the start of every phase, so you never need to "resend" it.

What you do:
- **Start a new chat every 2–3 phases.** Always start one before the big phases: **5, 7, 9, 12 and 13**.
- **Start a new chat immediately** if you see any of these:
  - the tool says the conversation was compacted or summarized
  - the agent uses wrong names (e.g. `/api/help` instead of `/api/help-requests`)
  - it asks about things the plan already answers
  - it repeats a fix that didn't work
  - it "forgets" an earlier decision
- **In a new chat, always send the resume prompt first** (Part D, "New-chat resume prompt"), then `Do Phase N`.
- Don't start a new chat in the middle of a phase unless you have to. If you do, tell it: "We were in the middle of Phase N. Check what's done with git status / git diff, then finish it."
- In Claude Code, `/clear` gives the same fresh start as a new chat.
- Commit after every phase. Then if the agent breaks something badly, `git checkout .` returns you to the last good state.

**When does the file itself need to change?** Only when *you* decide to change the plan, for example by dropping a feature or renaming something. Edit `docs/BUILD_PLAN.md` directly, or ask the agent to edit it. Then tell the agent: "I changed section X of the plan, re-read it." Never let the agent change the plan on its own.

### Optional: AI design tools (set up before Phase 3)

These help the agent make the UI look better. They don't make the code correct (that's what the tests are for), and the design spec in A11 always wins over their suggestions.

| Tool | Works with | Setup | Cost |
|---|---|---|---|
| **Frontend Design plugin** (official, by Anthropic) | Claude Code | In Claude Code run `/plugin install frontend-design@claude-plugins-official`, then `/reload-plugins`. It activates automatically on UI work. | Free |
| **shadcn MCP server** | Copilot (VS Code), Claude Code, Cursor | In the `client/` folder (after Phase 0): `npx shadcn@latest mcp init --client vscode` for Copilot, or `--client claude` for Claude Code. In VS Code, open `.vscode/mcp.json` and click **Start** next to the shadcn server. | Free |
| **21st.dev MCP** (formerly Magic MCP) | Cursor, Claude Code, VS Code, any MCP client | `npx @21st-dev/cli@latest init --client <claude\|vscode\|cursor>`, then create an API key at 21st.dev/mcp and paste it in. | Searching components is free. Generating new UI is paid. |

Recommended: Frontend Design (if you use Claude Code) plus the shadcn MCP. 21st.dev is optional.

---

## EVERYTHING WE USE (tech overview for the team)

One place that lists every technology in the project, what it is and what we use it for. Use it to learn the stack and to answer "why did you use X?" in the presentation. The strict version for the agent is A4.

### Languages
| Name | What it is | Where we use it |
|---|---|---|
| **TypeScript** | JavaScript with types. Catches mistakes (wrong field names, missing data) before the code runs. | All frontend code (`client/`, `.ts` / `.tsx` files) |
| **JavaScript (ES modules)** | Plain JavaScript using `import` / `export`. | All backend code (`server/`, `.js` files) |
| **SQL** | The language for querying a relational database. | `schema.sql` and the queries inside `server/src/services/` |
| **HTML / CSS** | Page structure and styling. We write CSS mostly through Tailwind classes. | `index.html`, `index.css`, JSX markup |

### Frontend (what the user sees, runs in the browser)
| Name | What it is | What we use it for |
|---|---|---|
| **React** | A library for building UIs from components. | Every page and component |
| **Vite** | A fast dev server and build tool. | `npm run dev` (instant reload) and `npm run build` (production files). Also proxies `/api` to the backend. |
| **React Router** | Routing for React. | Maps URLs like `/help/5` to pages, and handles protected and admin routes |
| **Tailwind CSS v4** | Utility-first CSS: style elements with classes like `p-4 rounded-2xl`. | All styling, colors and responsive layout |
| **shadcn/ui** | Ready-made, good-looking components (buttons, dialogs, tables…) copied into our own code, so we own and can change them. Built on Radix UI for accessibility. | `client/src/components/ui/` |
| **lucide-react** | An icon library. | Icons for categories, buttons and status |
| **Motion** | An animation library for React. | Page fade-in, card hover, number count-up |
| **Sonner** | Toast notifications. | "Request sent", error popups |
| **Recharts** (via shadcn chart) | A charting library. | Charts on the Impact page |
| **Fontsource** (Archivo, Hanken Grotesk) | Fonts installed as npm packages, so no external CDN is needed. | Headings and body text, with č ć đ š ž support |
| **fetch API** | Built into the browser for HTTP requests. | `lib/api.ts` talks to our backend |
| **i18n (our own, no library)** | A small translation system: one English dictionary, one Bosnian dictionary and a `t()` function. TypeScript checks that both have the same keys. | Every text on the site, plus the EN / BS switch in the menu |

### Backend (the server, runs on Node.js)
| Name | What it is | What we use it for |
|---|---|---|
| **Node.js** (22 LTS+) | Runs JavaScript outside the browser. | Runs the server, scripts and tests |
| **Express 5** | A minimal web framework for Node. | REST API routes (`/api/...`), middleware, error handling |
| **express-session** | Server-side login sessions with a cookie. | Keeps users logged in. The cookie holds only a session id. |
| **bcryptjs** | Password hashing. | Passwords are never stored in plain text |
| **zod** | Data validation library. | Checks every request body and query (lengths, emails, enums) and produces clear field errors |
| **helmet** | Sets secure HTTP headers. | Basic web security |
| **express-rate-limit** | Limits requests per IP. | Slows down password guessing on login and register |
| **dotenv** | Loads settings from a `.env` file. | Port, session secret, DB path |

### Database
| Name | What it is | What we use it for |
|---|---|---|
| **SQLite** | A full SQL database stored in one file (`server/data/hub.db`). No server to install. | All app data: users, requests, offers, messages, initiatives, strategy |
| **better-sqlite3** | The Node library that talks to SQLite (fast, simple, synchronous). | `db.prepare(...).run/get/all`, transactions |
| **Parameterized queries** | `?` placeholders instead of gluing strings together. | Protection against SQL injection (used everywhere) |

### Testing
| Name | What it is | What we use it for |
|---|---|---|
| **Vitest** | A test runner. | `npm test`, all backend tests |
| **Supertest** | Sends fake HTTP requests to the Express app in tests. | Tests every endpoint, including logged-in sessions |
| **In-memory SQLite** | A database that lives only in RAM during a test. | Every test file starts with a clean DB |
| **Playwright** (optional, Phase 16) | Browser automation. | One test that clicks through the whole demo |

### Tools & workflow
| Name | What it is | What we use it for |
|---|---|---|
| **npm + npm workspaces** | Package manager. Workspaces put `client/` and `server/` in one repo with one install. | `npm install`, `npm run dev`, `npm test` |
| **concurrently** | Runs several commands at once. | Starts the server and client together with `npm run dev` |
| **Git + GitHub** | Version control and hosting. | One commit per phase. Submit the GitHub link. |
| **VS Code** | Code editor. | Everything |
| **AI agent** (Claude Code, Copilot or Cursor) | AI that writes code in the repo. | Builds each phase from this plan |
| **SQLite Viewer** (VS Code extension) | Opens `.db` files. | Look at the data in the database |
| **Thunder Client / REST Client** (optional) | Send API requests from VS Code. | Test endpoints by hand |
| **Chrome DevTools + Lighthouse** | Browser developer tools. | Debugging, mobile view, accessibility score |

### Architecture in one sentence
**React (TypeScript)** form → `fetch('/api/...')` → **Vite proxy** → **Express** route → **zod** validation → **session/role check** → **service** (business rules) → **SQLite** via better-sqlite3 → JSON response → React updates the screen.

### What we deliberately do NOT use (and why)
| Not used | Why not |
|---|---|
| Next.js | More concepts than needed. Vite + Express is clearer and matches CS412. |
| An ORM (Prisma, Sequelize) | Plain SQL is easier to explain and shows we understand the database. |
| MongoDB / Firebase / Supabase | Our data is relational (users ↔ requests ↔ offers), and SQLite needs no setup or account. |
| Redux / TanStack Query | Overkill for this size. React state + a small `useFetch` hook is enough. |
| Socket.io / WebSockets | Chat polling every 5 s is simpler and good enough for the demo. |
| JWT tokens | Session cookies are simpler and safer for a single website. |
| Handlebars | It's in CS412, but React renders our UI, and using both would be confusing. |

---

# PART A — SYSTEM SPECIFICATION

## A1. Rules for the AI agent (read every time)

You are building this project phase by phase. Follow these rules strictly:

1. **Read before coding.** At the start of every request, read all of Part A, the current phase in Part B and `docs/PROGRESS.md`. Look at existing code before changing it.
2. **Stay in scope.** Implement only the current phase. Do not start the next phase or add "nice extras". If you notice something missing from an earlier phase, report it instead of silently building it.
3. **The spec is the contract.** Table names, column names, endpoint paths, JSON field names, status values and error codes must match this file exactly. Other phases (and other teammates) depend on them. If the spec seems wrong or contradictory, **stop and ask** rather than invent.
4. **Simple over clever.** Every team member must be able to explain the code in an oral defense. No unnecessary abstractions, no extra libraries beyond A4 unless you ask first. Small functions, clear names, short comments where logic isn't obvious.
5. **Language.** This file, code, comments, identifiers, commits and server error `message` fallbacks: English. **The website is bilingual: English (default) and Bosnian**, switchable at any time (A11.5). Every text the user sees comes from the dictionaries `client/src/i18n/en.ts` and `bs.ts` through `t()`. **No hard-coded UI strings in components.** Bosnian texts use ijekavica with č ć đ š ž. Never show raw codes like `open` or `cv_career` to users.
6. **Security is not optional.** Parameterized SQL only. Never return `password_hash`. Every permission check happens on the server. The frontend hides buttons only for UX.
7. **Test as you go.** Every backend phase adds automated tests (Vitest + Supertest). Run `npm test` and make it pass before you report done. Frontend phases must pass `npm run build` (type check + build) with zero errors.
8. **Cross-platform.** Team members use Windows and macOS. No bash-only scripts (`rm -rf`, `export X=`). Use Node scripts or cross-platform packages.
9. **Don't break earlier phases.** Run the whole test suite, not just the new tests.
10. **Update `docs/PROGRESS.md`** at the end of each phase: tick the phase, list key files, note any deviation or open question. It is the hand-over note for the next chat, so write it so a fresh agent can continue without this conversation.
10a. **If your context was compacted or summarized, or you are unsure about any detail,** re-read the relevant section of this file from disk before continuing. Never work from memory of the spec. Never edit `docs/BUILD_PLAN.md` unless the human explicitly asks.
10b. **First message in a new chat:** if the human asks you to resume, read this file, `docs/PROGRESS.md` and `git log --oneline`, check `git status` for unfinished work, and report where things stand before writing code.
10c. **Also keep `docs/REPORT.md`**, the report about the whole project for the team and the oral defense. Create it if it doesn't exist and update it at the end of every phase, together with `docs/PROGRESS.md`. Sections, in this order:
    - **Project overview**
    - **Architecture:** text or a Mermaid diagram, plus the request flow
    - **Phase log:** per phase: what was built, how it works (with real file and function names), key decisions and why, problems and fixes, test results, how to demo it
    - **Decisions log:** decision / reason / alternatives
    - **Testing summary**
    - **Defense Q&A**
    - **Known limitations and future work**

    Write only what the code, the tests and the git history confirm.
11. **End every phase with this report:**
    ```
    ## Phase N report
    **Done:** (2–5 bullets)
    **Files created/changed:** (list)
    **Commands run + results:** (e.g. npm test → 34 passed)
    **How to check it manually:** (numbered steps)
    **Deviations / open questions:** (or "None")
    **Suggested commit message:** (from the phase)
    ```

## A2. Product summary

**Ilidža Youth Hub** is a web app for young people in the Ilidža municipality (Sarajevo, BiH). Its motto is "From information to action" (Bosnian: "Od informacije do akcije"). It is not an information portal. The point is that every flow produces a recorded outcome:

| Module | What happens | Social value |
|---|---|---|
| **YouthHelp** (page: Help) | A young person asks for free practical help (CV, tutoring, interview prep, digital skills). An admin approves the request, volunteers offer help, the requester picks one, they talk in a private chat on the site, and the requester confirms completion with hours spent. | Free peer support, recorded outcomes |
| **Community Action** (page: Actions) | Anyone proposes a local activity. The admin approves it, people sign up, and the organizer marks it completed and records who attended. | Civic participation, volunteering |
| **Strategy Tracker** (page: Strategy) | Public list of measures from the Ilidža Youth Strategy 2025–2029, each with its official source link, responsible institution and an honest status ("Not verified" is a valid status). | Transparency and accountability |
| **Impact** (page: Impact) | Live statistics computed from the database: requests completed, volunteer hours, initiatives delivered, attendance, strategy status. | Measurable, not invented, impact |

**Principles:**
- **Privacy first:** no emails or phone numbers are ever shown to other users. Users talk only through the in-app chat of a matched request. Public names are shown as "First L." (first name + last initial).
- **Moderation:** nothing a user creates (help request, initiative) is public until an admin approves it.
- **Bilingual:** the whole interface is available in English (default) and Bosnian. Content written by users (request titles, messages…) is shown exactly as written and is not translated.
- **Honesty:** demo data is labelled as demo data. Every strategy measure links to its source. The statuses "In progress" and "Implemented" also require a verification date and evidence (exact rule: A8.4). Volunteer activity is never presented as strategy delivery.

**Roles:**
- **Visitor** (not logged in): Home, Strategy, public initiatives, Impact. Must log in for anything else.
- **User** (`role = 'user'`): can do both sides. They can ask for help *and* volunteer, propose *and* join initiatives. There is no separate "volunteer" role.
- **Admin** (`role = 'admin'`): moderates requests and initiatives, manages strategy measures, sees everything. Admins are created only by the seed script, never through registration.

## A3. Permission matrix

| Action | Visitor | User | Admin |
|---|---|---|---|
| See Home, Strategy, Impact, approved/completed initiatives | ✅ | ✅ | ✅ |
| Register / log in | ✅ | — | — |
| See open help requests (board) | ❌ (401) | ✅ | ✅ |
| Create help request | ❌ | ✅ | ✅ |
| Edit own help request | ❌ | only while `pending` | — |
| Cancel own help request | ❌ | while `pending`, `open` or `matched` | — |
| Approve / reject / close help request | ❌ | ❌ | ✅ |
| Offer help | ❌ | on `open` requests that aren't their own | ✅ (same rules) |
| Accept / decline an offer | ❌ | owner of the request | ❌ |
| Withdraw own offer | ❌ | while offer `pending` | — |
| Read chat | ❌ | owner + accepted volunteer | ✅ (read-only) |
| Write in chat | ❌ | owner + accepted volunteer, only while `matched` | only if they are the owner or the accepted volunteer |
| Mark request completed | ❌ | owner, while `matched` | ✅ |
| Propose initiative | ❌ | ✅ | ✅ |
| Join / leave initiative | ❌ | ✅ (not own) | ✅ (not own) |
| Complete initiative + attendance | ❌ | creator | ✅ |
| Approve / reject / close initiative | ❌ | ❌ | ✅ |
| Create / edit / delete strategy measures | ❌ | ❌ | ✅ |
| See user list | ❌ | ❌ | ✅ |

**Admins are users too:** everything an admin can do as an owner, volunteer, creator or participant works exactly as for a user. The Admin column lists the *extra* powers. An admin-only restriction (like not writing in chat) never blocks rights they have from their own role in that request or initiative.

**404 vs 403 rule:** if the user is not allowed to *see* a resource, return **404 NOT_FOUND** (don't reveal that it exists). If they can see it but can't do the action, return **403 FORBIDDEN**. If not logged in on a protected endpoint, return **401 UNAUTHENTICATED**.

## A4. Tech stack (fixed)

| Part | Choice | Notes |
|---|---|---|
| Runtime | Node.js 22 LTS or newer | |
| Repo | npm workspaces: `client/`, `server/` | One `npm install` at the root |
| Frontend | React + Vite + TypeScript | `react-router` for routing |
| Styling | Tailwind CSS v4 + shadcn/ui + lucide-react | Follow the **current** official shadcn "Vite" install guide |
| Animation | `motion` (Motion for React) | Small fades and hover effects everywhere. The home page river (A11.1) is the one big animation. |
| Toasts | `sonner` (via shadcn) | |
| Translations | Our own tiny i18n (`client/src/i18n/`), no library | English default + Bosnian, see A11.5 |
| Charts | shadcn `chart` (Recharts) | Impact page only |
| Fonts | `@fontsource-variable/bricolage-grotesque` (headings), `@fontsource-variable/inter` (body) | Must render č ć đ š ž |
| Backend | Node.js + Express 5, **JavaScript ES modules** (`"type": "module"`) | |
| Database | SQLite via `better-sqlite3` | WAL mode, foreign keys ON |
| Auth | `express-session` (memory store), `bcryptjs` | httpOnly cookie |
| Validation | `zod` on the server | |
| Security | `helmet`, `express-rate-limit` | |
| Config | `dotenv` | |
| Tests | `vitest` + `supertest` (server) | In-memory SQLite per test file |
| Dev | `concurrently` (root) | |

**Not allowed without asking:** Next.js, an ORM (Prisma, Sequelize…), Redux, TanStack Query, Socket.io, Firebase or Supabase, any paid API.

**Dev setup:** the server runs on port **3001**, Vite on **5173**. Vite proxies `/api` to `http://localhost:3001`, so the browser sees one origin. No CORS config needed, and cookies just work.

## A5. Folder structure (target)

```
ilidza-youth-hub/
├─ package.json              # workspaces + root scripts
├─ README.md
├─ CLAUDE.md / AGENTS.md     # short pointer to docs/BUILD_PLAN.md
├─ .gitignore                # node_modules, dist, server/data/*.db*, .env
├─ docs/
│  ├─ BUILD_PLAN.md          # this file
│  └─ PROGRESS.md
├─ server/
│  ├─ package.json
│  ├─ .env.example
│  ├─ vitest.config.js
│  ├─ data/                  # hub.db lives here (gitignored)
│  ├─ scripts/reset-db.js
│  ├─ src/
│  │  ├─ index.js            # loads env, opens DB, starts listening
│  │  ├─ app.js              # createApp({ db, sessionSecret }) → express app
│  │  ├─ config.js
│  │  ├─ db/
│  │  │  ├─ connection.js    # openDb(path): pragmas + schema
│  │  │  ├─ schema.sql
│  │  │  └─ seed.js          # seed(db)
│  │  ├─ lib/
│  │  │  ├─ errors.js        # AppError + helpers
│  │  │  ├─ time.js          # nowIso()
│  │  │  └─ serializers.js   # DB rows → API JSON
│  │  ├─ middleware/
│  │  │  ├─ auth.js          # loadUser, requireAuth, requireAdmin
│  │  │  ├─ validate.js      # validate(schema, 'body'|'query')
│  │  │  └─ errorHandler.js  # notFound + errorHandler
│  │  ├─ validation/schemas.js
│  │  ├─ services/           # business rules + SQL, no req/res
│  │  │  ├─ users.js  helpRequests.js  offers.js  messages.js
│  │  │  └─ initiatives.js  strategy.js  stats.js
│  │  └─ routes/
│  │     ├─ auth.js  helpRequests.js  offers.js  initiatives.js
│  │     └─ strategy.js  stats.js  admin.js
│  └─ tests/
│     ├─ helpers.js
│     └─ *.test.js
└─ client/
   ├─ package.json  vite.config.ts  components.json  index.html
   └─ src/
      ├─ main.tsx  App.tsx  index.css
      ├─ i18n/      en.ts  bs.ts  index.tsx (I18nProvider, useI18n, t)
      ├─ lib/       api.ts  labels.ts  format.ts  utils.ts
      ├─ types/     index.ts
      ├─ context/   AuthContext.tsx
      ├─ hooks/     useFetch.ts
      ├─ components/
      │  ├─ ui/          # shadcn generated
      │  ├─ layout/      TopBanner, Navbar, MenuPanel, GoToTop, Backdrop, Footer, LanguageSwitcher, PageShell, ProtectedRoute, AdminRoute
      │  ├─ common/      StatusBadge, EmptyState, ErrorState, LoadingState, SampleBadge, ConfirmDialog, StatCard, PageHeader
      │  ├─ home/        River, riverGeometry, PaperBoat, StoneBridge
      │  ├─ help/        RequestCard, RequestForm, RequestFilters, StatusTimeline, OfferForm, OfferList, ChatBox, CompleteDialog
      │  ├─ initiatives/ InitiativeCard, InitiativeForm, ParticipantList, AttendanceDialog
      │  ├─ strategy/    MeasureCard, MeasureFilters, MeasureForm
      │  └─ admin/       ModerationQueue, RequestsTable, InitiativesTable, StrategyTable, UsersTable, NoteDialog
      └─ pages/
         HomePage, LoginPage, RegisterPage,
         HelpBoardPage, HelpNewPage, HelpDetailPage, MyActivityPage,
         InitiativesPage, InitiativeNewPage, InitiativeDetailPage,
         StrategyPage, ImpactPage, AdminPage, NotFoundPage
```

**Backend layering:** routes handle HTTP (parse, validate, call the service, send the response). Services hold all business rules and SQL, take plain arguments (`db`, `user`, `id`, `data`) and throw `AppError`. This keeps rules testable and easy to explain.

## A6. Configuration

`server/.env.example`:
```
PORT=3001
NODE_ENV=development
SESSION_SECRET=change-me-to-a-long-random-string
DB_PATH=./data/hub.db
BCRYPT_ROUNDS=10
```
- On start, if the DB file doesn't exist, the server creates the schema **and runs the seed automatically**. Teammates can clone and run.
- `npm run db:reset` deletes the DB file and re-seeds (works on Windows).
- In tests: `NODE_ENV=test`, `DB_PATH=:memory:`, `BCRYPT_ROUNDS=4`, rate limits disabled.

- `server/src/config.js`: if `SESSION_SECRET` is missing and `NODE_ENV` is not `production`, use the default `dev-only-secret-not-for-production` and log a warning. In `production`, refuse to start without it. A fresh clone then runs without creating `.env` first.

`client/.env.development` (**committed to git**: it holds no secrets, so a fresh clone gets the demo notice and the login hints):
```
VITE_DEMO_MODE=true
```
While `true`, a thin banner shows on every page: **"Demo version — users, requests and actions are test data."** (BS: "Demo verzija — korisnici, zahtjevi i akcije su testni podaci.")

## A7. Database schema (complete — created in Phase 1, never changed later without asking)

All timestamps are ISO-8601 UTC strings (`new Date().toISOString()`), set by the server. Booleans are `INTEGER 0/1`.

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  created_at    TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS help_requests (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  requester_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT    NOT NULL,
  category      TEXT    NOT NULL CHECK (category IN ('cv_career','tutoring','interview','digital_skills','other')),
  description   TEXT    NOT NULL,
  status        TEXT    NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','open','matched','completed','rejected','cancelled')),
  admin_note    TEXT,
  hours         REAL    CHECK (hours IS NULL OR (hours > 0 AND hours <= 100)),
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL,
  completed_at  TEXT
);
CREATE INDEX IF NOT EXISTS idx_help_status    ON help_requests(status);
CREATE INDEX IF NOT EXISTS idx_help_requester ON help_requests(requester_id);

CREATE TABLE IF NOT EXISTS volunteer_offers (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id    INTEGER NOT NULL REFERENCES help_requests(id) ON DELETE CASCADE,
  volunteer_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message       TEXT    NOT NULL DEFAULT '',
  status        TEXT    NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','accepted','declined','withdrawn')),
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL,
  UNIQUE (request_id, volunteer_id)
);
-- at most ONE accepted offer per request (enforced by the database)
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_accepted_offer
  ON volunteer_offers(request_id) WHERE status = 'accepted';
CREATE INDEX IF NOT EXISTS idx_offers_volunteer ON volunteer_offers(volunteer_id);

CREATE TABLE IF NOT EXISTS messages (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id    INTEGER NOT NULL REFERENCES help_requests(id) ON DELETE CASCADE,
  sender_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body          TEXT    NOT NULL,
  created_at    TEXT    NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_request ON messages(request_id, id);

CREATE TABLE IF NOT EXISTS initiatives (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  creator_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT    NOT NULL,
  description   TEXT    NOT NULL,
  location      TEXT    NOT NULL,
  event_date    TEXT    NOT NULL,
  capacity      INTEGER CHECK (capacity IS NULL OR capacity BETWEEN 1 AND 500),
  status        TEXT    NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','approved','rejected','completed','cancelled')),
  admin_note    TEXT,
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL,
  completed_at  TEXT
);
CREATE INDEX IF NOT EXISTS idx_initiatives_status ON initiatives(status);

CREATE TABLE IF NOT EXISTS initiative_participants (
  initiative_id INTEGER NOT NULL REFERENCES initiatives(id) ON DELETE CASCADE,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  attended      INTEGER CHECK (attended IS NULL OR attended IN (0,1)),
  joined_at     TEXT    NOT NULL,
  PRIMARY KEY (initiative_id, user_id)
);

CREATE TABLE IF NOT EXISTS strategy_measures (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  code          TEXT    NOT NULL UNIQUE,
  title         TEXT    NOT NULL,
  area          TEXT    NOT NULL
                CHECK (area IN ('education','employment','health','culture_sport','participation','social')),
  description   TEXT    NOT NULL,
  institution   TEXT    NOT NULL,
  status        TEXT    NOT NULL DEFAULT 'not_verified'
                CHECK (status IN ('not_verified','planned','in_progress','implemented')),
  source_url    TEXT    NOT NULL,
  evidence_note TEXT,
  verified_at   TEXT,
  is_sample     INTEGER NOT NULL DEFAULT 1 CHECK (is_sample IN (0,1)),
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL
);
```

The **matched volunteer** of a request is not stored on the request. It is the volunteer of the offer with `status = 'accepted'` for that request. The unique index guarantees there is at most one.

## A8. State machines (the core logic — implement exactly)

Every status change goes through a service function that (1) loads the row, (2) checks the viewer is allowed, (3) checks the **current status** allows the transition, otherwise throws `409 INVALID_TRANSITION`, (4) writes inside a `db.transaction()` when more than one row changes, (5) updates `updated_at`.

### A8.1 Help request

> **Changed after Phase 16:** when the owner accepts, the offer becomes `chosen` and the request stays `open`. It becomes `matched` when an admin confirms (`POST /api/admin/offers/:id/approve`). See PROGRESS.md.

```
            admin approve            owner accepts an offer          owner/admin complete(hours)
 pending ─────────────────► open ─────────────────────────► matched ─────────────────────────► completed
    │                        │                                 │
    │ admin reject(note)     │ owner cancel / admin close      │ owner cancel / admin close(note)
    ▼                        ▼                                 ▼
 rejected               cancelled                          cancelled
    (owner cancel / admin close also allowed from pending → cancelled)
```

| From | To | Who | Endpoint | Side effects |
|---|---|---|---|---|
| — | pending | any user | `POST /api/help-requests` | |
| pending | open | admin | `POST /api/admin/help-requests/:id/approve` | `admin_note = NULL` |
| pending | rejected | admin | `POST /api/admin/help-requests/:id/reject` `{note}` | `admin_note = note` |
| pending, open, matched | cancelled | owner | `POST /api/help-requests/:id/cancel` | all `pending` offers → `declined`; an `accepted` offer stays `accepted` (history), and the chat becomes read-only. This covers a volunteer who stops responding: the student cancels and can post a new request. |
| pending, open, matched | cancelled | admin | `POST /api/admin/help-requests/:id/close` `{note}` | `admin_note = note`; `pending` offers → `declined` |
| open | matched | owner | `POST /api/offers/:id/accept` | that offer → `accepted`; every other `pending` offer → `declined`. **One transaction.** |
| matched | completed | owner or admin | `POST /api/help-requests/:id/complete` `{hours}` | `hours`, `completed_at = now` |

- Editing (`PATCH /api/help-requests/:id`): owner only, only while `pending`.
- `completed`, `rejected` and `cancelled` are final.

### A8.2 Volunteer offer

| From | To | Who | Endpoint | Rules |
|---|---|---|---|---|
| — | pending | any user except the request owner | `POST /api/help-requests/:id/offers` `{message?}` | request must be `open`. If this user already has an offer on this request: if it is `withdrawn`, reactivate it (status `pending`, new message, new `updated_at`). Otherwise `409 ALREADY_OFFERED`. Owner → `403 CANNOT_OFFER_OWN_REQUEST`. |
| pending | withdrawn | the volunteer | `POST /api/offers/:id/withdraw` | |
| pending | accepted | request owner | `POST /api/offers/:id/accept` | request must be `open` (see A8.1) |
| pending | declined | request owner | `POST /api/offers/:id/decline` | request must be `open` |
| pending | declined | system | — | when another offer is accepted, or the request is cancelled or closed |

### A8.3 Initiative

```
          admin approve          creator/admin complete(attendance)
 pending ───────────────► approved ──────────────────────────────► completed
    │ admin reject(note)     │ creator cancel / admin close(note)
    ▼                        ▼
 rejected                cancelled      (creator cancel / admin close also allowed from pending)
```

| From | To | Who | Endpoint |
|---|---|---|---|
| — | pending | any user | `POST /api/initiatives` |
| pending | approved | admin | `POST /api/admin/initiatives/:id/approve` |
| pending | rejected | admin | `POST /api/admin/initiatives/:id/reject` `{note}` |
| pending, approved | cancelled | creator | `POST /api/initiatives/:id/cancel` |
| pending, approved | cancelled | admin | `POST /api/admin/initiatives/:id/close` `{note}` |
| approved | completed | creator or admin | `POST /api/initiatives/:id/complete` `{attendance}` |

- Edit (`PATCH /api/initiatives/:id`): creator only, only while `pending`.
- Join: status `approved`, user is not the creator, not already joined (`409 ALREADY_JOINED`), not full (`409 INITIATIVE_FULL`), `event_date` in the future (`409 EVENT_PASSED`). Creator joining → `403 CANNOT_JOIN_OWN`.
- Leave: status `approved`, user is joined (else `409 NOT_JOINED`), event not passed. Deletes the participant row.
- Complete: `attendance` is an array of `{ userId, attended: boolean }`. Every `userId` must be a participant (else `400 VALIDATION_ERROR`). Participants not listed keep `attended = NULL`. Completing does **not** require the event date to have passed (so it works in a live demo).

### A8.4 Strategy measure
No workflow. Admin CRUD with the **honesty rule**: if `status` is `in_progress` or `implemented`, both `sourceUrl` and `verifiedAt` are required, otherwise `400 VALIDATION_ERROR` on field `verifiedAt`. `sourceUrl` is always required (at minimum, the link to the official strategy document).

## A9. API contract

### A9.1 Conventions
- Base path `/api`. JSON in and out. Body limit 50 kb.
- JSON keys are **camelCase**. DB columns are snake_case. Conversion happens only in `lib/serializers.js`.
- IDs in paths are positive integers. Anything else → `404 NOT_FOUND`.
- **Search (`q`) must work with Bosnian letters.** SQLite's built-in `LIKE` / `NOCASE` only ignore case for ASCII, so `openDb()` registers a JS function `normalize_text(text)` with `db.function()`. It lowercases (`toLocaleLowerCase('bs')`) and folds `č ć → c`, `š → s`, `ž → z`, `đ → dj`. Searches run as `normalize_text(title || ' ' || description) LIKE '%' || ? || '%'`, with the search term put through the same JS function. Then "željeznica", "ŽELJEZNICA" and "zeljeznica" all find "Željeznica River Clean-up". Escape `%` and `_` in the term.
- Lists are ordered newest first (`created_at DESC`, then `id DESC`) unless stated otherwise, with a max of 100 items. No pagination.
- Success responses: `200` with `{ ...resource }` or `{ items: [...] }`. Create → `201`. Logout → `204`.
- **Error format (always):**
  ```json
  { "error": { "code": "VALIDATION_ERROR", "message": "Please check the entered data.",
               "fields": { "title": { "rule": "length", "params": { "min": 5, "max": 120 } } } } }
  ```
  - The server is **language-neutral**. The client shows `t('errors.<code>')` in the user's language and uses the English `message` only as a fallback.
  - `fields` appears only for validation errors. Each field error is `{ rule, params }` with one of these rules: `required`, `length {min,max}`, `email`, `enum`, `url`, `range {min,max}`, `step {step}`, `future`, `notFuture`, `requiredForStatus {statuses}`, `invalid`. The client turns each into text with `t('validation.<rule>', params)`, e.g. EN "Must be 5–120 characters." / BS "Mora imati 5–120 znakova.". The zod schemas and the error handler must produce exactly this format.
  - A body that can't be read (malformed JSON, or over 50 kb) → `400 VALIDATION_ERROR` without `fields`, never 500.
  - Stack traces never leave the server.
  - **Client-only code `NETWORK`** (never sent by the server): `lib/api.ts` uses it when `fetch` fails or an error response isn't in this JSON format, e.g. because the server isn't running. `errors.NETWORK`: EN "Can't reach the server. Please try again." / BS "Server nije dostupan. Pokušajte ponovo."

| Code | HTTP | English (`message` + `errors.*` in en.ts) | Bosnian (`errors.*` in bs.ts) |
|---|---|---|---|
| VALIDATION_ERROR | 400 | Please check the entered data. | Provjerite unesene podatke. |
| UNAUTHENTICATED | 401 | You need to log in. | Morate biti prijavljeni. |
| INVALID_CREDENTIALS | 401 | Wrong email or password. | Pogrešan email ili lozinka. |
| FORBIDDEN | 403 | You don't have permission for this action. | Nemate dozvolu za ovu radnju. |
| CANNOT_OFFER_OWN_REQUEST | 403 | You can't offer help on your own request. | Ne možete ponuditi pomoć na vlastiti zahtjev. |
| CANNOT_JOIN_OWN | 403 | You can't sign up for your own action. | Ne možete se prijaviti na vlastitu akciju. |
| NOT_FOUND | 404 | The requested content doesn't exist. | Traženi sadržaj ne postoji. |
| EMAIL_TAKEN | 409 | This email is already registered. | Ovaj email je već registrovan. |
| INVALID_TRANSITION | 409 | This action isn't possible in the current status. | Ova radnja nije moguća u trenutnom statusu. |
| ALREADY_OFFERED | 409 | You have already offered help on this request. | Već ste ponudili pomoć na ovaj zahtjev. |
| ALREADY_JOINED | 409 | You are already signed up for this action. | Već ste prijavljeni na ovu akciju. |
| NOT_JOINED | 409 | You are not signed up for this action. | Niste prijavljeni na ovu akciju. |
| INITIATIVE_FULL | 409 | This action is full. | Akcija je popunjena. |
| EVENT_PASSED | 409 | This action has already taken place. | Akcija je već održana. |
| CODE_TAKEN | 409 | A measure with this code already exists. | Mjera s ovom oznakom već postoji. |
| RATE_LIMITED | 429 | Too many attempts. Try again in a few minutes. | Previše pokušaja. Pokušajte ponovo za nekoliko minuta. |
| INTERNAL | 500 | Something went wrong. Please try again. | Došlo je do greške. Pokušajte ponovo. |

### A9.2 Shared JSON shapes

```ts
// displayName = first name + " " + first letter of the last word + "." → "Amina H."
// (if the name has one word, just that word)
UserSummary   = { id: number, displayName: string }
CurrentUser   = { id, name, email, role: 'user'|'admin', createdAt }   // only ever about yourself (or admin user list)

HelpRequestListItem = {
  id, title, category, status, description, createdAt,
  requester: UserSummary,
  offerCount: number,               // offers with status pending|accepted
  myOffer: Offer | null             // only filled for scope=volunteering, else null
}

HelpRequestDetail = HelpRequestListItem & {
  updatedAt, completedAt: string|null, hours: number|null,
  adminNote: string|null,           // only for owner/admin, else null
  matchedVolunteer: UserSummary|null, // visible to owner, matched volunteer, admin; else null
  offers: Offer[],                  // all offers for owner/admin; [] for everyone else
  viewer: {
    isOwner, isAdmin, isMatchedVolunteer: boolean,
    myOffer: Offer|null,
    canEdit, canCancel, canOffer, canComplete, canReadChat, canWriteChat: boolean
  }
}

Offer = { id, requestId, volunteer: UserSummary, message, status, createdAt, updatedAt }

Message = { id, requestId, sender: UserSummary, body, createdAt, isMine: boolean }

InitiativeListItem = {
  id, title, description, location, eventDate, capacity: number|null, status, createdAt,
  creator: UserSummary, participantCount: number
}
InitiativeDetail = InitiativeListItem & {
  updatedAt, completedAt: string|null,
  adminNote: string|null,                   // creator/admin only
  participants: Participant[],              // creator/admin only, else []
  attendedCount: number|null,               // only when completed
  viewer: { isCreator, isAdmin, isJoined, canEdit, canJoin, canLeave, canCancel, canComplete: boolean }
}
Participant = { user: UserSummary, attended: boolean|null, joinedAt }

StrategyMeasure = {
  id, code, title, area, description, institution, status,
  sourceUrl, evidenceNote: string|null, verifiedAt: string|null, isSample: boolean, updatedAt
}

Stats = {
  help:        { total, open, matched, completed, volunteerHours, activeVolunteers, offers },
  initiatives: { total, upcoming, completed, participants, attended },
  strategy:    { total, byStatus: { not_verified, planned, in_progress, implemented }, sampleCount },
  generatedAt
}
```

The `viewer.can*` flags are computed **on the server** using the same rules the action endpoints enforce. The frontend renders buttons from these flags and never re-implements permission logic.

### A9.3 Validation rules (zod, trimmed strings)

| Field | Rule |
|---|---|
| name | 2–80 chars, no `@` (rule `invalid`): names are public, so nobody should publish their email by accident |
| email | valid email, lowercased, ≤ 120 |
| password | 8–100 chars |
| help.title | 5–120 |
| help.category | enum A7 |
| help.description | 20–2000 |
| offer.message | 0–500 (optional, default "") |
| complete.hours | number, 0.5–100, multiple of 0.5 |
| note (reject/close) | 3–500 |
| message.body | 1–2000 after trim |
| initiative.title | 5–120 |
| initiative.description | 20–2000 |
| initiative.location | 2–120 |
| initiative.eventDate | ISO datetime string, must be in the future on create/edit |
| initiative.capacity | optional integer 1–500, or null |
| strategy.code | 1–20, pattern `^[A-Z0-9.\-]+$` |
| strategy.title | 5–200 |
| strategy.area / status | enums A7 |
| strategy.description | 10–3000 |
| strategy.institution | 2–300 |
| strategy.sourceUrl | valid URL, protocol **http or https only**, ≤ 500 |
| strategy.evidenceNote | optional, ≤ 1000 |
| strategy.verifiedAt | optional `YYYY-MM-DD`, not in the future; required when status is in_progress/implemented |
| strategy.isSample | boolean, default true |
| query `q` | optional, ≤ 100 |

Unknown body fields are stripped (never trust `role`, `status`, `requesterId` etc. from the client).

### A9.4 Endpoints

**Health**
- `GET /api/health` → `{ ok: true }`

**Auth**
- `POST /api/auth/register` `{name, email, password}` → `201 CurrentUser`. Logs the user in immediately. Duplicate email (case-insensitive) → `409 EMAIL_TAKEN`.
- `POST /api/auth/login` `{email, password}` → `200 CurrentUser`. Wrong email **or** wrong password → the same `401 INVALID_CREDENTIALS`. Call `req.session.regenerate()` before setting `userId`.
- `POST /api/auth/logout` → `204`, destroys the session and clears the cookie.
- `GET /api/auth/me` → `200 CurrentUser`, or `401`.

Session: cookie name `hub.sid`, `httpOnly`, `sameSite: 'lax'`, `secure` only in production, `maxAge` 7 days. The session stores only `userId`. The `loadUser` middleware loads the user from the DB on every request, so `req.user` is always fresh. Login and register are rate limited (20 requests / 15 min / IP, off in tests).

**Help requests** (all require login)
- `GET /api/help-requests?scope=&status=&category=&q=` → `{ items: HelpRequestListItem[] }`
  - `scope=board` (default): only `open` requests, from everyone, including your own.
  - `scope=mine`: your own requests, all statuses.
  - `scope=volunteering`: requests where you have an offer (any offer status), with `myOffer` filled.
  - `scope=all`: admin only (else 403), all statuses, optional `status` filter.
  - `category` filter and `q` (diacritic- and case-insensitive search in title + description, see A9.1) work with every scope.
- `POST /api/help-requests` `{title, category, description}` → `201 HelpRequestDetail` (status `pending`)
- `GET /api/help-requests/:id` → `HelpRequestDetail`. Visibility:
  - `open`: any logged-in user
  - `pending`, `rejected`: owner, admin
  - `matched`, `completed`, `cancelled`: owner, admin, and any user who has an offer on it
  - otherwise `404`
- `PATCH /api/help-requests/:id` `{title?, category?, description?}` → `HelpRequestDetail` (owner, pending)
- `POST /api/help-requests/:id/cancel` → `HelpRequestDetail` (owner)
- `POST /api/help-requests/:id/complete` `{hours}` → `HelpRequestDetail` (owner or admin)
- `POST /api/help-requests/:id/offers` `{message?}` → `201 Offer`

**Offers** (login)
- `POST /api/offers/:id/accept` → `HelpRequestDetail` (owner of the offer's request)
- `POST /api/offers/:id/decline` → `Offer` (owner of the request)
- `POST /api/offers/:id/withdraw` → `Offer` (the volunteer)
- Someone who can't see the offer's request gets `404`.

**Chat** (login)
- `GET /api/help-requests/:id/messages?after=<messageId>` → `{ items: Message[] }`, oldest first. With `after`, returns only messages with `id > after`. Allowed for the owner, the accepted volunteer and admins, whenever the request **has an accepted offer** (status `matched`, `completed`, or `cancelled` after a match). A user who can see the request but isn't allowed → `403`. Request without an accepted offer → `409 INVALID_TRANSITION`.
- `POST /api/help-requests/:id/messages` `{body}` → `201 Message`. Only the owner or the accepted volunteer (this also works when that person is an admin), only while `matched`. An admin who is neither → `403`. `completed` or `cancelled` → `409` (chat is read-only).
- Message bodies are stored and returned as plain text. React escapes them on render. Never use `dangerouslySetInnerHTML`.

**Initiatives**
- `GET /api/initiatives?scope=&status=&q=` → `{ items: InitiativeListItem[] }`
  - `scope=public` (default, **no login needed**): `approved` and `completed` only. Order: (1) upcoming approved (`event_date > now`) by `event_date ASC`, (2) past approved, not yet completed ("Awaiting confirmation"), by `event_date DESC`, (3) completed by `completed_at DESC`.
  - `scope=mine` (login): ones you created **or** joined, all statuses.
  - `scope=all`: admin only, optional `status` filter.
- `POST /api/initiatives` (login) → `201 InitiativeDetail` (pending)
- `GET /api/initiatives/:id` → `InitiativeDetail`. `approved` and `completed`: anyone, including visitors. Other statuses: creator, admin, and (for `cancelled`) former participants. Otherwise `404`.
- `PATCH /api/initiatives/:id` (creator, pending)
- `POST /api/initiatives/:id/join` → `InitiativeDetail`
- `POST /api/initiatives/:id/leave` → `InitiativeDetail`
- `POST /api/initiatives/:id/cancel` → `InitiativeDetail` (creator)
- `POST /api/initiatives/:id/complete` `{attendance: [{userId, attended}]}` → `InitiativeDetail` (creator or admin)

**Strategy** (public)
- `GET /api/strategy?area=&status=&q=` → `{ items: StrategyMeasure[] }` ordered by `code ASC`
- `GET /api/strategy/:id` → `StrategyMeasure`

**Stats** (public)
- `GET /api/stats` → `Stats`. Definitions:
  - `help.total` = requests with status `open|matched|completed` (approved ones only)
  - `help.open / matched / completed` = counts per status
  - `help.volunteerHours` = `SUM(hours)` of completed requests (0 if none)
  - `help.activeVolunteers` = distinct `volunteer_id` with an `accepted` offer on a request that is `matched` or `completed` (a match that was later cancelled doesn't count)
  - `help.offers` = offers with status `pending|accepted|declined`
  - `initiatives.total` = `approved + completed`
  - `initiatives.upcoming` = `approved` with `event_date > now`
  - `initiatives.completed`
  - `initiatives.participants` = participant rows of approved + completed initiatives
  - `initiatives.attended` = participant rows with `attended = 1`
  - `strategy.total`, `strategy.byStatus`, `strategy.sampleCount`
  - **No names, emails or IDs of users anywhere in the stats.**

**Admin** (login + admin; non-admin → 403)
- `GET /api/admin/users` → `{ items: (CurrentUser & { requestCount, offerCount, initiativeCount })[] }`
- `POST /api/admin/help-requests/:id/approve` | `/reject {note}` | `/close {note}` → `HelpRequestDetail`
- `POST /api/admin/initiatives/:id/approve` | `/reject {note}` | `/close {note}` → `InitiativeDetail`
- `POST /api/admin/strategy` → `201 StrategyMeasure`
- `PATCH /api/admin/strategy/:id` (partial; the honesty rule is checked on the **merged** result) → `StrategyMeasure`
- `DELETE /api/admin/strategy/:id` → `204`

Unknown `/api/*` route → `404 NOT_FOUND` in the standard error format.

## A10. Seed data (fictional test data, except 6 official strategy measures)

All seed accounts use the password **`Demo1234!`** and the domain `@demo.test`.

| Email | Name | Role | Story |
|---|---|---|---|
| admin@demo.test | Admin Hub | admin | moderator |
| amina@demo.test | Amina Hadžić | user | student asking for help |
| dino@demo.test | Dino Begić | user | student |
| emir@demo.test | Emir Kovač | user | volunteer, organizer |
| lejla@demo.test | Lejla Mehić | user | volunteer |
| sara@demo.test | Sara Omerović | user | mixed |

**Help requests** (dates relative to "now" at seed time):
Seed **content** (titles, descriptions, messages, notes) is in English so the demo reads naturally in English. People's names and place names stay Bosnian, and so do the 6 official strategy measures, which are quoted exactly as published.

1. Amina: "Help with my CV for a student internship", `cv_career`, **open**, one *pending* offer from Lejla.
2. Dino: "Math tutoring for the university entrance exam", `tutoring`, **matched** with Emir (accepted offer), 4 chat messages.
3. Sara: "Preparing for my first job interview", `interview`, **completed** with Lejla, hours 2.
4. Amina: "English language tutoring", `tutoring`, **completed** with Emir, hours 3.
5. Dino: "How do I build a good LinkedIn profile?", `digital_skills`, **pending** (shows in the admin queue).
6. Sara: "Advice on university enrollment", `other`, **open**, no offers.
7. Dino: "Selling used books", `other`, **rejected**, note "This request isn't related to youth support."

Every matched or completed request has exactly one `accepted` offer from the volunteer named above. Request 1's offer from Lejla is `pending`. Expected stats on a fresh seed: help total 5 (open 2, matched 1, completed 2), volunteerHours 5, activeVolunteers 2 (Emir, Lejla), initiatives total 2 (upcoming 1, completed 1), participants 7, attended 3, strategy total 8 (not_verified 1, planned 5, in_progress 1, implemented 1), sampleCount 2.

**Initiatives:**
1. Emir: "Free CV workshop for young people", location "Omladinski centar Ilidža", in +10 days, capacity 15, **approved**, participants Lejla, Dino, Sara. (Not Amina: she joins live in demo step 9.)
2. Lejla: "Željeznica River Clean-up", location "Željeznica riverbank, Ilidža", in −14 days, **completed**, participants Amina, Dino, Emir, Sara (attended: 1, 1, 1, 0).
3. Dino: "Chess tournament for high school students", in +20 days, **pending**.
4. Sara: "Night marathon", in +30 days, **rejected**, note "A safety plan is missing."

**Strategy measures:** 8 rows: 6 official measures (`is_sample = 0`) and 2 invented samples (`is_sample = 1`). Together they cover every area and every status.

**The 6 official measures** come from the strategy summary published by the municipality. Constant `STRATEGY_SOURCE_URL` at the top of `seed.js`, used as their `source_url`:
`https://opcinailidza.ba/dokumenti/76/sluzba-za-obrazovanje-kulturu-sport-i-informisanje/7843/sazetak-strategije-prema-mladima-opcine-ilidza.pdf`

Copy `title`, `institution` and `description` **exactly** as written here. They are quotes from the official document: don't translate, shorten or "correct" them. Only the separator `; ` between institutions is ours (the document uses line breaks or commas).

| code | area | status | title | institution |
|---|---|---|---|---|
| 1.2.1 | education | planned | Smanjiti finansijske barijere za nastavak obrazovanja i usavršavanja. | Općina; Zainteresovani privredni subjekti |
| 1.3.1 | employment | planned | Jačati podršku i povećati broj mladih koji pokreću vlastiti biznis. | Općina Ilidža; Služba za privredu i lokalni ekonomski razvoj; Lokalne biznis asocijacije; NVO sektor |
| 2.3.1 | social | not_verified | Uspostaviti bazu podataka o mladima u riziku i njihovim potrebama. | JU „Kantonalni centar za socijalni rad“ Sarajevo – Služba socijalne zaštite Općine Ilidža; Općina Ilidža; lokalni privrednici; NVO |
| 2.5.1 | health | planned | Unaprijediti zdravstvenu pismenost i dostupnost usluga za mlade. | Općina Ilidža; Dom zdravlja Ilidža/Centar za mentalno zdravlje; JU Zavod za zdravstvenu zaštitu žena i materinstva KS; Uključiti fakultete sa područja Ilidže koji imaju programe vezane za zaštitu zdravlja; Nevladine organizacije; Srednje škole |
| 3.1.2 | participation | planned | Podržati razvoj i jačanje omladinskog sektora. | Općina Ilidža; Služba za obrazovanje, kulturu, sport i mlade; Komisije za obrazovanje, kulturu, sport i pitanja mladih |
| 3.1.4 | culture_sport | planned | Modernizacija postojećih sportskih i kulturnih objekata. | Općina Ilidža; JU „Kulturno – sportski i rekreacioni centar“ Ilidža; Vlada KS i Ministarstvo kulture i sporta KS |

| code | description (the official priority it belongs to) | evidence_note |
|---|---|---|
| 1.2.1 | Prioritet 1.2. Povećanje pristupa obrazovanju i stručnim obukama | Official strategy summary, PDF p. 9 (measure) and p. 15 (institutions, scheduled 2026–2029). |
| 1.3.1 | Prioritet 1.3. Obezbijediti institucionalnu podršku za preduzetništvo mladih | Official strategy summary, PDF p. 9 (measure) and p. 18 (institutions, scheduled 2026–2029). |
| 2.3.1 | Prioritet 2.3. Povećati socijalnu inkluziju i unaprijediti podršku mladima u riziku od marginalizacije | Official strategy summary, PDF p. 9 (measure) and p. 23 (institutions, scheduled 2026 only). |
| 2.5.1 | Prioritet: 2.5. Jačati podršku mladima u oblasti brige o fizičkom i mentalnom zdravlju | Official strategy summary, PDF p. 10 (measure) and p. 27 (institutions, scheduled 2026–2029). |
| 3.1.2 | Prioritet 3.1 Jačanje infrastrukturne i institucionalne podrške mladima | Official strategy summary, PDF p. 10 (measure) and p. 28 (institutions, scheduled 2026–2029). |
| 3.1.4 | Prioritet 3.1 Jačanje infrastrukturne i institucionalne podrške mladima | Official strategy summary, PDF p. 10 (measure) and pp. 29–30 (institutions, scheduled 2026–2029). |

- The PDF has no printed page numbers. "PDF p. 9" means page 9 in the PDF viewer.
- `verified_at` is NULL for all 6. We confirmed that the measure is in the document, not that anyone has carried it out.
- `planned` here means only "scheduled in the official action plan, implementation not checked by us". 2.3.1 was scheduled for 2026 only and we haven't checked whether it happened, so it is `not_verified`.
- Never set an official measure to `in_progress` or `implemented` without a real source that proves it.

**The 2 samples** exist only to show the other two statuses. They must be obviously invented, always carry the "Sample data" badge, and never link to the official document. Their `source_url` is the constant `SAMPLE_SOURCE_URL = 'https://example.org/sample-measure'`.

| code | area | status | title | institution | verified_at |
|---|---|---|---|---|---|
| SAMPLE-1 | employment | in_progress | Sample: internship program for young people in public institutions | Sample institution (invented) | 30 days before seeding |
| SAMPLE-2 | culture_sport | implemented | Sample: free sports sessions for high school students | Sample institution (invented) | 60 days before seeding |

For both, `description` is "Invented example that shows how this status looks. It is not part of the official strategy." and `evidence_note` is "Invented example. Not evidence of real implementation."

The seed must be **idempotent per fresh DB** (it runs only when the DB is new, or via `db:reset`).

## A11. UI / design specification

### A11.1 Design direction: "Vrelo"
Inspired by Vrelo Bosne in Ilidža: clean water, green, fresh, warm and civic. Not corporate, not a template.

- **Palette** (map to shadcn CSS variables in `index.css`):
  - background `#F1F4EE` (morning mist), card `#FFFFFF`, foreground/ink `#0C2A30`
  - primary `#0B6F61` (spring teal-green), primary-foreground `#FFFFFF`
  - accent `#F6AB4F` (morning sun, used sparingly: offers that wait, the active menu link)
  - muted `#E4EBE5`, muted-foreground `#4A6064`, border `#D8E0D9`
  - destructive `#B93C10`
  - The class `dark` changes these colors inside the menu and on the lake. The site itself is light.
- **Background:** a quiet gradient behind every page, from cool mist to warm morning light. On the home page it gets warmer while you follow the river.
- **Typography:** headings Archivo Variable, body Hanken Grotesk Variable. Page titles and the menu use the class `display`: Archivo in its narrow width, extra bold, capitals. Titles written by users are never in capitals. The title of the home page always has two lines and fills the width of the screen. Check that č ć đ š ž render in both fonts.
- **Shapes:** `rounded-2xl` cards, `rounded-full` pills and badges, soft shadows. Sheets of paper have the class `floating` and no outline.
- **The river (our main idea):** the full stop in "From information to action**.**" is the spring. A river flows out of it and leads through the home page. The same pictures mean the same things everywhere:
  - **paper boat** = a help request (white); the volunteer's boat is amber
  - **sheet of paper** with fold lines = the content of a request
  - **stone bridge** = community actions
  - **dark lake** (`--deep`) = the strategy, the footer and other calm, dark sections
- **What makes it feel premium:** something real is always on screen (names, times, numbers, quotes), huge headings next to small text, lots of empty space, light and dark sections, few colors. Avoid template decoration: wavy dividers between sections, rows of three icon cards, stock illustrations. We use no photos.
- **Where the river stops:** forms, chat, tables and the admin panel stay calm and simple. Large numerals for stats.
- **Motion:** page content fades and slides up 8px over 200 ms. Cards lift on hover. Respect `prefers-reduced-motion` (no motion). Never animate on every re-render or poll. The home page river must scroll smoothly (about 60 fps): animate small separate elements, never the big SVG itself. With reduced motion the water and boats stand still and everything is visible immediately.
- **Status badge colors:**
  - pending → amber
  - open → teal
  - matched → blue
  - completed → green
  - rejected and cancelled → gray
  - strategy: not_verified → gray, planned → slate, in_progress → amber, implemented → green
- **Accessibility:** WCAG AA contrast, visible focus rings, every input has a `<Label>`, buttons have text (icon-only buttons need `aria-label`), full keyboard navigation, `document.title` per page, translated ("Help · Ilidža Youth Hub").
- **Responsive:** mobile-first. Check at 375, 768 and 1280 px. The menu is a shadcn `Sheet` at every size, and fills the whole screen on phones.

### A11.2 Labels (enum values → text, in both dictionaries)

`lib/labels.ts` only maps an enum value to a dictionary key (e.g. `helpStatus.open`). The text itself lives in `en.ts` / `bs.ts`.

| Key | English | Bosnian |
|---|---|---|
| helpStatus | pending "Pending", open "Open", matched "Matched", completed "Completed", rejected "Rejected", cancelled "Cancelled" | "Na čekanju", "Otvoreno", "Povezano", "Završeno", "Odbijeno", "Otkazano" |
| offerStatus | pending "Pending", accepted "Accepted", declined "Declined", withdrawn "Withdrawn" | "Na čekanju", "Prihvaćeno", "Odbijeno", "Povučeno" |
| initiativeStatus | pending "Pending", approved "Approved", completed "Completed", rejected "Rejected", cancelled "Cancelled" | "Na čekanju", "Odobreno", "Završeno", "Odbijeno", "Otkazano" |
| category | cv_career "CV & career", tutoring "Tutoring", interview "Interview prep", digital_skills "Digital skills", other "Other" | "CV i karijera", "Instrukcije", "Priprema za intervju", "Digitalne vještine", "Ostalo" |
| area | education "Education", employment "Employment & entrepreneurship", health "Health", culture_sport "Culture & sport", participation "Youth participation", social "Social inclusion" | "Obrazovanje", "Zapošljavanje i poduzetništvo", "Zdravlje", "Kultura i sport", "Učešće mladih", "Socijalna uključenost" |
| strategyStatus | not_verified "Not verified", planned "Planned", in_progress "In progress", implemented "Implemented" | "Nije provjereno", "Planirano", "U toku", "Realizovano" |
| nav | Help, Actions, Strategy, Impact, Log in, Sign up, My activity, Admin panel, Log out | Pomoć, Akcije, Strategija, Uticaj, Prijava, Registracija, Moje aktivnosti, Admin panel, Odjava |

**Dates** go through `lib/format.ts` (`formatDate`, `formatDateTime`, `formatRelative`), which take the current language. **Do not use the `bs-BA` locale:** Chrome and Edge render it wrong (e.g. "2026 M11 12"). Instead:
- Get the day, month, year, hour and minute in the Sarajevo time zone with `Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Sarajevo', ... }).formatToParts()`.
- Build the text from our own month-name arrays in each dictionary:
  - EN: January … December, short Jan … Dec
  - BS: januar, februar, mart, april, maj, juni, juli, august, septembar, oktobar, novembar, decembar; short jan, feb, mar, apr, maj, jun, jul, aug, sep, okt, nov, dec
- `formatDate`: EN "12 November 2026", BS "12. novembar 2026."
- `formatDateTime`: EN "12 Nov 2026, 14:30", BS "12. nov 2026. u 14:30"
- `formatRelative` (our own text, after 7 days it shows the full date):
  - EN: "just now", "5 min ago", "2 h ago", "yesterday", "3 days ago"; future "tomorrow", "in 3 days"
  - BS: "upravo sada", "prije 5 min", "prije 2 h", "jučer", "prije 3 dana"; future "sutra", "za 3 dana"
- Numbers: EN "56.4%", BS "56,4 %" (a small `formatNumber` / `formatPercent` helper).

### A11.3 Routes & pages

| Path | Page | Access |
|---|---|---|
| `/` | HomePage | public |
| `/login` | LoginPage (supports `?next=`) | public (redirect to `/` if logged in) |
| `/register` | RegisterPage | public |
| `/help` | HelpBoardPage | login |
| `/help/new` | HelpNewPage | login |
| `/help/:id` | HelpDetailPage | login |
| `/my` | MyActivityPage | login |
| `/actions` | InitiativesPage | public |
| `/actions/new` | InitiativeNewPage | login |
| `/actions/:id` | InitiativeDetailPage | public (actions need login) |
| `/strategy` | StrategyPage | public |
| `/impact` | ImpactPage | public |
| `/admin` | AdminPage | admin |
| `*` | NotFoundPage | public |

URLs are English and the same in both languages (the language is not part of the URL).

**Top of the page (changed after Phase 16, with the team):**
- A slim picture banner with the demo notice (or the motto). It scrolls away.
- Below it, the logo without text on the left and the menu button on the right. Both stay on the screen, without a bar behind them. They turn light above dark water.
- Next to the menu button: "1 offer is waiting" for people with open offers, or "Ask for help" after scrolling.
- **Menu:** a panel from the right with large links: Home, Help, Actions, Strategy, Impact, and for logged-in users My activity (with the number of waiting offers) and Admin panel. At the bottom: "Log in" and "Sign up", or the name and "Log out", and the **LanguageSwitcher** ("EN | BS").
- A **go-to-top button** at the bottom right, after scrolling.

**Footer:** short mission line, links, the source note "Context: KULT – Analysis of the position and needs of young people in Ilidža (2025)" (BS: "Kontekst: KULT – Analiza položaja i potreba mladih općine Ilidža (2025)"), and "CS412 project · IUS".

### A11.4 Frontend data rules
- `lib/api.ts`: one `request<T>(method, path, body?)` function using `fetch` with `credentials: 'include'` and a JSON body. On a non-2xx response it throws `ApiError { status, code, message, fields }`. If the server can't be reached it throws `ApiError` with `status: 0` and `code: 'NETWORK'` (A9.1). One typed function per endpoint (`api.help.list(params)`, `api.offers.accept(id)` …).
- `hooks/useFetch.ts`: `useFetch<T>(fn, deps)` → `{ data, error, loading, reload }`. It also **refetches when the window regains focus or the tab becomes visible** (at most once every 2 s, silently, without a loading skeleton). In a demo with several windows, switching to a window shows new offers and status changes without a manual reload.
- `AuthContext`: calls `/api/auth/me` on load. Exposes `user`, `loading`, `login`, `register`, `logout`, `refresh`. A `401` from any non-auth call clears the user and redirects to `/login?next=<current path>`.
- Every page has three states: **loading** (skeleton), **error** (ErrorState with the translated message and a "Try again" button), and **empty** (EmptyState with a friendly text and a CTA).
- Every mutation button: disabled plus a spinner while pending (no double submits), a success toast, an error toast with the translated text `t('errors.<code>')` (the English `message` only as a fallback, see A9.1), and translated field errors under inputs from `fields`. After a mutation, `reload()` the affected data.
- Destructive or important actions (cancel, reject, close, delete, withdraw, accept) use a confirm dialog.

### A11.5 Bilingual interface (English + Bosnian)
- **Files:** `client/src/i18n/en.ts` is the source of truth (`export const en = { ... } as const`, nested by area: `nav`, `common`, `errors`, `validation`, `help`, `offers`, `chat`, `actions`, `strategy`, `impact`, `home`, `admin`, `auth`, `months`, `relative` …). `bs.ts` is `export const bs: Translations = { ... }`, with `type Translations` derived from `en`: the same keys, but every text widened to `string`. (Plain `typeof en` doesn't work: with `as const` it would only accept the exact English texts.)
  ```ts
  type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
  export type Translations = Widen<typeof en>;
  ```
  Both files must have **exactly the same keys**. **TypeScript fails the build if a key is missing or extra in Bosnian.**
- **`i18n/index.tsx`:** `I18nProvider` and `useI18n()` → `{ lang, setLang, t }`. `t('help.offerCount', { count: 3 })` replaces `{count}` in the text. Plurals: every counted text has three keys in **both** files: `_one`, `_few` and `_other` (in `en.ts`, `_few` repeats the `_other` text). A tiny `plural(lang, n)` helper picks the key:
  - EN: 1 → `_one`, everything else → `_other`.
  - BS, by the last digits: ends in 1 but not 11 → `_one`; ends in 2–4 but not 12–14 → `_few`; everything else, including numbers that aren't whole → `_other`.
  - Examples: EN "1 offer", "3 offers"; BS "1 ponuda", "3 ponude", "5 ponuda", "12 ponuda", "21 ponuda", "22 ponude".
- **Default language: English.** The choice is saved in `localStorage` key `hub.lang`, wrapped in try/catch, and restored on load. `document.documentElement.lang` is set to `en` or `bs`.
- **LanguageSwitcher:** a small "EN | BS" toggle. Switching changes every visible text instantly without a reload, including dates, relative times, numbers, toasts, error messages, validation messages, page titles and empty states.
- **What is NOT translated:** user-written content and seed content (titles, descriptions, messages, notes, names, places). They show exactly as stored. The official strategy measures (A10) are quoted in Bosnian and stay in Bosnian in EN mode too.
- **Known limit:** the browser's own date pickers (`<input type="datetime-local">`, `<input type="date">`) use the browser's language, not the EN / BS switch. We accept this and don't add a date picker library. Their labels, hints and errors are translated as usual.
- **Server:** language-neutral error codes and field rules (A9.1). No language header is needed.
- **Writing the Bosnian texts:** natural ijekavica, informal but respectful ("Zatraži pomoć", "Želim pomoći"). Where this file gives a Bosnian phrase, use it as written.

### A11.6 Order of the pages (changed after Phase 16, with the team)
These points replace what the phases say about the same places:
- **Home page after logging in:** it starts with a personal overview ("Hi, Amina."): what waits for you, most urgent first. The river comes below it. Visitors see only the river page.
- **Most important button first:** on the page of an action, "Sign up" (or the organizer's buttons) is in the first block, above the bridge. On your own request, offers that wait for an answer come before the timeline. While a chat is open, it comes before the description.
- **Labels that help to decide:** cards on the Help board show "No offers yet" or the number of offers instead of "Open". Cards of upcoming actions show the free spots instead of "Approved". "My activity" still shows the status.
- **The boat ride:** one boat starts alone, the volunteer joins at "Matched", and after the story all the others join: one boat for each further request (white) and volunteer (amber) in the database, up to 8 boats in total. At the end they gather on the lake around one goal: "Many boats. One direction." This goal belongs to the people on the site. The municipality's promises stay a separate section below it, with clear distance, because volunteer work isn't the implementation of the strategy.
- **Details on the riverbank** (reeds, stones, trees, a paper swan, fish) stay thin and quiet, and never touch a text.

---

# PART B — BUILD PHASES

Each phase lists its **Goal**, **Build**, **Tests** (automated, written by the agent), **Checks** (run by you) and a **Commit** message.
Default prompt for every phase:

```
Read docs/BUILD_PLAN.md (all of Part A, plus Phase N in Part B) and docs/PROGRESS.md.
Do Phase N exactly as specified. Stay in scope.
When done, run the checks, fix any failures, update docs/PROGRESS.md and give me the Phase report (A1 rule 11).
```

---

## Phase 0 — Repository scaffold

**Goal:** one command installs everything, one command runs client and server together.

**Build:**
- Root `package.json` with workspaces `["client","server"]` and scripts: `dev` (concurrently runs both, named and colored), `test` (server tests), `build` (client build), `db:reset`.
- `server/`: Express 5 app split into `app.js` (`createApp({ db, sessionSecret })`, for now only JSON parsing and `GET /api/health`) and `index.js` (dotenv, start on PORT). Scripts: `dev` (`node --watch src/index.js`), `start`, `test` (`vitest run`). `.env.example` as in A6. A Vitest config plus one test for `/api/health`.
- `client/`: Vite React TypeScript app. Vite proxy `/api` → `http://localhost:3001`. Tailwind v4 and shadcn initialized following the current official shadcn Vite guide (path alias `@/`). For now `App.tsx` shows "Ilidža Youth Hub" and the result of `GET /api/health`.
- `server/src/config.js` with the `SESSION_SECRET` dev default (A6). `client/.env.development` with `VITE_DEMO_MODE=true`, committed (make sure `.gitignore` ignores `.env` but **not** `.env.development`).
- `.gitignore`, `README.md` (install and run steps), `docs/PROGRESS.md` (checklist of all phases), and `CLAUDE.md` + `AGENTS.md` that each contain: "Before any work, read docs/BUILD_PLAN.md and docs/PROGRESS.md and follow Part A rules."

**Tests:** `GET /api/health` → 200 `{ ok: true }`.

**Checks:**
1. `npm install` at the root succeeds.
2. `npm test` → 1 passed.
3. `npm run dev` → open http://localhost:5173, the page shows the health result.
4. `npm run build` → no errors.

**Commit:** `chore: scaffold monorepo (client + server)`

---

## Phase 1 — Database layer, seed and test harness

**Goal:** the full schema exists, demo data loads, and tests get a fresh in-memory DB.

**Build:**
- `db/schema.sql` exactly as in A7.
- `db/connection.js`: `openDb(path)` opens better-sqlite3, sets `journal_mode = WAL` (not for `:memory:`) and `foreign_keys = ON`, registers the `normalize_text` function (A9.1, export the same JS function as `normalizeText` for use on search terms), runs the schema, returns `db`. Create the `data/` folder if it's missing.
- `db/seed.js`: `seed(db)` inserts all A10 data in one transaction (bcrypt hash with `BCRYPT_ROUNDS`). Dates relative to now.
- `index.js`: if the DB file didn't exist before opening, run `seed(db)` and log "Database created and seeded".
- `scripts/reset-db.js`: deletes `hub.db`, `hub.db-wal` and `hub.db-shm` if present (cross-platform `fs.rmSync`), creates and seeds, prints the login accounts. On Windows, deleting a database the running server holds open fails with `EPERM`/`EBUSY`. Catch those errors and print a clear message: "The database is in use. Stop the server (Ctrl+C in the npm run dev terminal) and run npm run db:reset again." Exit with code 1, and don't print a stack trace.
- `lib/time.js` (`nowIso()`), `lib/errors.js` (`AppError(status, code, message?, fields?)` plus helpers `notFound()`, `forbidden()`, `invalidTransition()`, … using the default messages in A9.1), `middleware/errorHandler.js` (AppError → JSON format; zod errors → VALIDATION_ERROR with `fields` in the `{ rule, params }` format of A9.1; unreadable body (malformed JSON or too large) → 400 VALIDATION_ERROR without `fields`; unknown errors → 500 INTERNAL, logged on the server; unknown `/api` route → 404 NOT_FOUND).
- `tests/helpers.js`: `makeTestApp({ seed: false })` → `{ app, db }` using `:memory:`; `createUser(db, { name, email, password, role })`; `loginAgent(app, email, password)` → supertest agent with the cookie.

**Tests:** `normalizeText("ČIŠĆENJE Đaka")` === `"ciscenje djaka"`; schema creates all 7 tables; `seed()` gives the exact counts from A10 (6 users, 7 requests, 4 initiatives, 8 measures); exactly 6 measures have `is_sample = 0` and each of them has a PDF page number in `evidence_note`, 2 have `is_sample = 1`; the one-accepted-offer index rejects a second accepted offer; foreign keys are enforced; unknown `/api/nope` → 404 JSON format; a POST with malformed JSON → 400 VALIDATION_ERROR, not 500.

**Checks:** `npm test` green. `npm run db:reset` prints the accounts. Open `server/data/hub.db` in a SQLite viewer (e.g. the VS Code "SQLite Viewer" extension) and look at the data.

**Commit:** `feat(db): schema, seed data, error handling, test harness`

---

## Phase 2 — Authentication (backend)

**Goal:** secure register, login, logout and session, plus admin protection.

**Build:**
- Sessions as in A9.4; `helmet`; rate limiters (disabled when `NODE_ENV === 'test'`).
- `middleware/auth.js`: `loadUser` (sets `req.user` or null; if the session's user no longer exists, clear it), `requireAuth` (401), `requireAdmin` (401 / 403).
- `middleware/validate.js`: `validate(schema, source = 'body')` puts the parsed result in `req.valid`.
- `services/users.js`, `routes/auth.js`, serializer `toCurrentUser`, `toUserSummary` (displayName rule A9.2).
- `routes/admin.js` with `GET /api/admin/users` (all admin routes are mounted behind `requireAuth` + `requireAdmin`).

**Tests:**
- Register returns 201 without `passwordHash`/`password_hash`, sets a cookie, and `/me` works afterwards.
- Register with `role: "admin"` in the body still creates `role = 'user'`.
- Duplicate email in different case → 409 EMAIL_TAKEN.
- Invalid name/email/password → 400 with `fields` for each, in the `{ rule, params }` format (e.g. a short password gives `{ rule: "length", params: { min: 8, max: 100 } }`).
- The stored hash starts with `$2`.
- Login with a wrong password and with an unknown email → both 401 INVALID_CREDENTIALS.
- Logout → 204; then `/me` → 401.
- `/api/admin/users`: visitor 401, user 403, admin 200 with counts.
- `displayName("Amina Hadžić") === "Amina H."`, `displayName("Emir") === "Emir"`.

**Checks:** `npm test` green. Optional: test with the VS Code REST Client extension or Thunder Client.

**Commit:** `feat(auth): sessions, register/login/logout, admin guard`

---

## Phase 3 — Frontend foundation and design system

**Goal:** the app shell looks finished, and login/registration work end to end. Every later page plugs into this.

**Build:**
- Fonts, palette and tokens (A11.1) in `index.css`. Install shadcn components: button, card, input, textarea, label, select, badge, dialog, alert-dialog, dropdown-menu, sheet, tabs, table, skeleton, sonner, separator, avatar, tooltip, checkbox.
- **i18n first** (A11.5): `i18n/en.ts`, `i18n/bs.ts`, `i18n/index.tsx`, and the LanguageSwitcher. Fill in every key needed in this phase: nav, common, auth, errors (all codes from A9.1, plus `NETWORK`), validation rules, months, relative time, status/category/area labels. Later phases add their own keys to **both** files.
- `types/index.ts` with every A9.2 type. `lib/labels.ts`, `lib/format.ts` (language-aware), `lib/api.ts` (all endpoints from A9.4 typed now, even if unused yet), `hooks/useFetch.ts`, `context/AuthContext.tsx`.
- Layout: Navbar (desktop + mobile Sheet, with LanguageSwitcher), Footer, DemoBanner (`VITE_DEMO_MODE`), PageShell (max width, padding, page-enter animation), PageHeader.
- Common components: StatusBadge (takes a `kind`: help/offer/initiative/strategy, plus a status), EmptyState, ErrorState, LoadingState (skeletons), SampleBadge ("Sample data" / "Primjer podataka"), ConfirmDialog, StatCard.
- Router with **all** A11.3 routes. Pages not built yet show a tidy "Coming soon" placeholder inside PageShell. ProtectedRoute (redirect to `/login?next=`), AdminRoute (403 view for non-admins).
- **LoginPage and RegisterPage fully working:** translated validation messages, server `fields` errors, redirect to `next` or `/`, toast "Welcome, Amina!" (BS "Dobrodošli, Amina!"). A small "Demo accounts" hint box on the login page listing the seed emails (only when `VITE_DEMO_MODE` is true).
- NotFoundPage.
- If a frontend-design skill/plugin, the shadcn MCP or the 21st.dev MCP is available in this editor (see "Optional: AI design tools"), use it for components and visual quality here and in every later frontend phase. **The A11 design spec (palette, fonts, labels, i18n) still wins**, and don't add libraries outside A4 without asking.

**Tests:** none automated. `npm run build` must pass.

**Checks:**
1. Register a new account → you are logged in, and the navbar shows your name.
2. Log out, then log in as `amina@demo.test` / `Demo1234!`.
3. While logged out, visit `/help` → redirected to login, and after login you land back on `/help`.
4. Amina visiting `/admin` → "no access" view. `admin@demo.test` → placeholder admin page.
5. Resize to 375 px → the navbar becomes a menu button and the layout doesn't break.
6. Switch to **BS** → every text on the screen changes to Bosnian, including the navbar, forms, validation errors and toasts. Reload the page → it stays in Bosnian. Switch back to **EN** → everything is English again.
7. In BS mode, č ć đ š ž look right in headings and body text.

**Commit:** `feat(client): design system, layout, routing, auth pages`

---

## Phase 4 — YouthHelp backend: requests and moderation

**Goal:** help requests can be created, listed, viewed, edited, cancelled and moderated, with correct visibility.

**Build:** `services/helpRequests.js` (list by scope, getDetail with visibility plus `viewer` flags, create, update, cancel, admin approve/reject/close), serializers, `routes/helpRequests.js` (everything except offers/complete/messages), admin routes for approve/reject/close. `offerCount` and `matchedVolunteer` must already be computed correctly from `volunteer_offers` (seed data has offers).

**Tests** (use helpers, fresh DB per test file):
- Visitor `GET /api/help-requests` → 401.
- Create → 201 `pending`; invalid title/category/description → 400 with fields; extra fields like `status: "open"` are ignored.
- A pending request is not on the board; the owner sees it in `scope=mine`; another user's GET → 404; admin GET → 200.
- `scope=all` as a user → 403.
- Admin approve → `open`, and it appears on the board. User approve → 403. Approve again → 409 INVALID_TRANSITION.
- Reject without a note → 400; with a note → `rejected`, and the owner sees `adminNote`.
- Owner PATCH while pending → OK; PATCH while open → 409; another user PATCH on an open request → 403.
- Owner cancel pending → `cancelled`; cancel again → 409.
- Admin close open → `cancelled` with a note.
- `category` and `q` filters work. `q` ignores case **and** diacritics: a request titled "Učenje engleskog" is found by "učenje", "UČENJE" and "ucenje".
- `viewer` flags: owner of a pending request has `canEdit = true` and `canOffer = false`; another user on an open request has `canOffer = true` and `canEdit = false`.
- No response contains `password_hash` or `email` of other users.

**Checks:** `npm test` green (all earlier tests too).

**Commit:** `feat(help): requests, visibility rules, admin moderation`

---

## Phase 5 — YouthHelp backend: offers, matching and completion

**Goal:** the full help lifecycle works in the API.

**Build:** `services/offers.js` (create or reactivate, withdraw, accept **in a transaction**, decline), `complete` in the help service, `routes/offers.js`, `scope=volunteering`. Cancel and close must decline pending offers (update the Phase 4 code if needed).

**Tests:**
- Another user offers on an open request → 201 `pending`, and `offerCount` goes up.
- The owner offering on their own request → 403 CANNOT_OFFER_OWN_REQUEST.
- Second offer from the same user → 409 ALREADY_OFFERED.
- Offer on a pending request (not visible) → 404.
- Withdraw → `withdrawn`; offering again reactivates the **same** offer id as `pending`.
- Another user trying to withdraw someone's offer → 403 or 404.
- The owner sees all offers. A volunteer sees `offers: []` but their own `viewer.myOffer`.
- Accept (owner) → request `matched`, offer `accepted`, all other pending offers `declined`, `matchedVolunteer` set.
- Accepting a second offer afterwards → 409. A non-owner accepting → 403.
- Decline by the owner → `declined`.
- Complete by the matched volunteer → 403. Complete by the owner with hours 2.5 → `completed`, `completedAt` set. Hours 0, 0.3 or 101 → 400.
- Complete on an open request → 409.
- Cancel an open request with pending offers → the offers become `declined`.
- Owner cancels a **matched** request → `cancelled`; the accepted offer stays `accepted`; the volunteer can still open the request (they have an offer).
- `scope=volunteering` returns the requests the user offered on, with `myOffer` filled.
- **Full story test:** A creates → admin approves → B offers → C offers → A accepts B → C is declined → A completes with 2 hours.

**Checks:** `npm test` green.

**Commit:** `feat(help): volunteer offers, matching, completion`

---

## Phase 6 — In-app contact: chat backend

**Goal:** a matched requester and volunteer can talk privately on the site.

**Build:** `services/messages.js`, the message routes in `routes/helpRequests.js`, `toMessage` serializer (`isMine`), and `viewer.canReadChat` / `canWriteChat` flags in the help detail.

**Tests:**
- The owner and the accepted volunteer can GET and POST while `matched`.
- A declined volunteer (who can see the request) GET → 403. An unrelated user → 404. Admin GET → 200, admin POST → 403.
- An admin who is the **accepted volunteer** on a request can POST (role rights apply, see A3).
- After the owner cancels a matched request: GET → 200 (history), POST → 409.
- POST on an open request → 409. POST on completed → 409. GET on completed → 200 (history still readable).
- An empty or whitespace body → 400; 2001 characters → 400.
- `<script>alert(1)</script>` is stored and returned verbatim as text.
- `?after=<id>` returns only newer messages, oldest first.
- `isMine` is correct for both sides.

**Checks:** `npm test` green.

**Commit:** `feat(help): private chat between matched users`

---

## Phase 7 — YouthHelp frontend

**Goal:** the whole help flow is usable in the browser. This is the heart of the demo, so make it feel great.

**Build:**
(All texts below are the English versions. Add each one to `en.ts`, with a Bosnian translation in `bs.ts`. Where a Bosnian phrase is given, use it.)
- **HelpBoardPage** (`/help`): PageHeader "Help" with the subtitle "Free support from young people, for young people" (BS "Besplatna podrška mladih za mlade") and a primary button "Ask for help" (BS "Zatraži pomoć"). Filters: category select and a search input (debounced 300 ms). Responsive grid of **RequestCard**, drawn as a sheet of paper (A11.1) (category icon, title, 2-line description, requester displayName, relative date, StatusBadge, "N offers" with plural rules). Empty and loading states.
- **HelpNewPage** (`/help/new`): **RequestForm** (category as selectable cards with icons, title, description with a character counter). Under the form: "An administrator will review your request before it is published." After submit → the detail page.
- **HelpDetailPage** (`/help/:id`). Everything is driven by the `viewer` flags:
  - Header: title, StatusBadge, category, requester, dates.
  - **StatusTimeline**: Pending → Open → Matched → Completed, with the current step highlighted, drawn as a small river with the paper boat at the current step (from Matched on, the amber boat is next to it). The steps are also readable as text. Rejected or cancelled shows a gray end state, plus the `adminNote` in an alert box if present.
  - Owner: an Edit button (only when `canEdit`) that opens RequestForm in a dialog; a Cancel button with confirm (when `canCancel`); **OfferList** where each offer shows the volunteer, message, date, status and "Accept" / "Decline" buttons (only while open, with confirm); a "Mark as completed" button (when `canComplete`) that opens **CompleteDialog** (hours input, step 0.5, plus the explanation "How many hours did the help take?").
  - Other user: **OfferForm** (optional message, "I want to help" button, BS "Želim pomoći") when `canOffer`. If `myOffer` exists, show its status and "Withdraw offer" (while pending).
  - With `canReadChat`: **ChatBox** with a message list (my messages right/primary, theirs left/muted, sender and time), auto-scroll to the newest, a textarea where Enter sends and Shift+Enter adds a newline, polling every 5 s **only while the tab is visible and the status is matched**, appending via `after`. Read-only with the note "This conversation is closed" when completed or cancelled. An admin who isn't a participant sees "Read only".
  - Privacy note in the chat header: "Contact details are never shared. Arrange everything here." (BS "Kontakt podaci se ne dijele. Dogovorite se ovdje.")
  - **Admin quick-actions box** (only when `viewer.isAdmin`): "Approve" / "Reject" (with a note dialog) while pending, and "Close" (with a note dialog) while pending, open or matched. This lets you test moderation before the admin panel exists (Phase 13).
- **MyActivityPage** (`/my`): Tabs "My requests" (`scope=mine`), "My offers" (`scope=volunteering`, showing myOffer status), and "My actions" (placeholder until Phase 9).

**Tests:** `npm run build` passes.

**Checks** (use two browsers, e.g. a normal window + an incognito window, plus a third for admin):
1. Amina creates a request → it shows "Pending" and is not on the board for Emir.
2. The admin logs in, opens the request's link (`/help/<id>`) and clicks "Approve" in the admin quick-actions box → the request appears on Emir's board.
3. Emir offers with a message → Amina sees the offer and accepts it → the status is "Matched" and the chat appears for both.
4. They exchange messages, and the other window shows each new message within about 5 s.
5. Amina marks it completed with 1.5 hours → the chat becomes read-only, and the timeline shows Completed.
6. Lejla (a third user) cannot open the chat. A random request id like `/help/9999` shows a 404-style message.
7. Every button shows loading, success and error toasts. Double-clicking "Accept" doesn't cause errors.
8. Mobile at 375 px looks good.
9. Switch Amina's window to BS → the detail page, timeline, buttons, chat notes and relative times are all Bosnian. The request text stays as written.

**Commit:** `feat(client): YouthHelp board, request detail, offers, chat`

---

## Phase 8 — Community Action backend

**Goal:** the full initiative lifecycle works in the API.

**Build:** `services/initiatives.js`, `routes/initiatives.js`, admin approve/reject/close, serializers with the `viewer` flags, ordering rules for `scope=public`.

**Tests:**
- A visitor can list public initiatives and open an approved one; a visitor opening a pending one → 404.
- Create → pending (login required, a visitor gets 401); `eventDate` in the past → 400; capacity 0 or 501 → 400.
- Pending is not in public; the creator sees it in `scope=mine`; admin approve → it shows up in public.
- User approve → 403. Reject requires a note.
- Join: OK; join again → 409 ALREADY_JOINED; creator joins → 403 CANNOT_JOIN_OWN; full → 409 INITIATIVE_FULL (capacity 1); join a pending one → 404; event passed (set the date in the past directly in the DB) → 409 EVENT_PASSED.
- Leave: OK; leave when not joined → 409 NOT_JOINED.
- `scope=mine` includes joined initiatives.
- `q` "zeljeznica" and "ŽELJEZNICA" both find the seeded "Željeznica River Clean-up" (seeded DB).
- Public ordering: upcoming approved → past approved (not completed) → completed.
- Complete by the creator with attendance → `completed`, and `attendedCount` is correct; unknown userId in attendance → 400; complete by a participant who isn't the creator → 403; complete a pending one → 409.
- Creator cancel → `cancelled`; admin close with a note.
- Participants are visible to the creator and admin only (`[]` for others), and `participantCount` is visible to everyone.

**Checks:** `npm test` green.

**Commit:** `feat(initiatives): proposals, moderation, sign-ups, attendance`

---

## Phase 9 — Community Action frontend

**Goal:** people can browse, propose, join and complete initiatives.

**Build:**
(English texts given. Add Bosnian translations to `bs.ts`.)
- **InitiativesPage** (`/actions`): header "Community actions" with a "Propose an action" button (asks visitors to log in). Three sections, in this order: "Upcoming" (approved, future date), "Awaiting confirmation" (approved, date passed, not yet completed: a muted card with the hint "The organizer hasn't confirmed it took place yet"), and "Completed". Hide a section when it is empty. **InitiativeCard** shows a date block (day plus month abbreviation in the current language), title, location with a pin icon, "X / capacity signed up" with a small progress bar, and a status badge. Search input.
- **InitiativeNewPage** (`/actions/new`): **InitiativeForm** (title, description, location, `datetime-local` converted to ISO, optional capacity). Note: "An administrator will review your action before it is published."
- **InitiativeDetailPage** (`/actions/:id`): hero block with the date, location, organizer and spots left. Buttons driven by the `viewer` flags: "Sign up" / "Leave" (visitors get "Log in to take part", linking to login with `next`), Edit (pending), Cancel. For the creator/admin: **ParticipantList**. When `canComplete`: "Mark as completed" opens **AttendanceDialog** (a checkbox per participant, all checked by default). Completed initiatives show a summary card: "Signed up N · Attended M". Show `adminNote` for rejected/cancelled.
- Admin quick-actions box on the detail page, same pattern as Phase 7 (Approve / Reject / Close when `viewer.isAdmin`).
- Fill in the "My actions" tab on MyActivityPage (`scope=mine`, with a role tag "Organizer" or "Participant").

**Checks:**
1. Dino proposes an initiative → it is pending and not on `/actions`.
2. The admin opens it and approves it with the admin quick-actions box → it appears.
3. Amina joins → the counter updates. Join again → the button is gone or shows an error. Leave works.
4. Dino completes it and unticks one participant → the summary shows the correct numbers.
5. A visitor sees the page and is asked to log in when trying to join.
6. `npm run build` passes, mobile looks good, and BS mode has no English leftovers.

**Commit:** `feat(client): community actions pages`

---

## Phase 10 — Strategy Tracker backend

**Goal:** a public, honest list of strategy measures, with admin management.

**Build:** `services/strategy.js`, public routes, admin CRUD routes, the honesty rule (A8.4, checked on the merged object for PATCH), `CODE_TAKEN`.

**Tests:**
- A visitor can list and get one measure; the `area`, `status` and `q` filters work; ordering is by code.
- Admin create → 201. User create → 403. Visitor → 401.
- `sourceUrl` set to `javascript:alert(1)` or `ftp://x` → 400.
- `status: "implemented"` without `verifiedAt` → 400 on field `verifiedAt`.
- PATCH only `status: "implemented"` on a measure with no `verifiedAt` → 400. With `verifiedAt` → 200.
- `verifiedAt` in the future → 400.
- Duplicate code → 409 CODE_TAKEN.
- DELETE → 204, then GET → 404.

**Checks:** `npm test` green.

**Commit:** `feat(strategy): public measures + admin CRUD with evidence rule`

---

## Phase 11 — Strategy Tracker frontend

**Goal:** a credible, transparent strategy page.

**Build:**
- **StrategyPage** (`/strategy`): header "Youth Strategy 2025–2029" (BS "Strategija prema mladima 2025–2029") with the subtitle "Public tracking of measures, with a source for every claim." A summary row shows counts per status as small pills. If any measure has `isSample`, show an info banner: "Measures marked 'Sample data' are invented examples. The others are quoted from the official strategy; their status is our own tracking, not official implementation data." Filters: area tabs or a select, a status select and search.
- **MeasureCard**: code (monospace), title, area chip, institution, StatusBadge, `verifiedAt` ("Verified: 12 Nov 2026" or "Not verified"), evidence note, a "Source ↗" link (`target="_blank" rel="noopener noreferrer"`), and SampleBadge when `isSample`. Clicking expands the full description (accordion or dialog).
- Explainer box "How to read the statuses" explaining each status in one line, including that "Planned" means scheduled in the official action plan and not checked further, and that "Not verified" is an honest default, not a failure.

**Checks:** the filters work, the links open in a new tab, it works as a visitor, mobile looks good, and the build passes.

**Commit:** `feat(client): strategy tracker page`

---

## Phase 12 — Impact stats, Impact page and Home page

**Goal:** the demo's ending ("the numbers update") and a strong first impression.

**Build (backend):** `services/stats.js` plus `GET /api/stats` exactly per A9.4.
**Tests:** on a fresh seeded DB the stats match the seed (compute the expected numbers from A10: help total 5 = 2 open + 1 matched + 2 completed, volunteerHours 5, activeVolunteers 2, …); after completing a new request with 2 hours, `completed` goes up by 1 and `volunteerHours` by 2; pending and rejected are not counted; a volunteer whose only match was cancelled is not counted in `activeVolunteers`; strategy total 8, `byStatus` and `sampleCount` 2 as in A10; the response contains no `email`, `name` or `displayName` keys.

**Build (frontend):**
- **ImpactPage** (`/impact`): big StatCards (Help completed, Volunteer hours, Active volunteers, Actions delivered, Attendance), a bar chart of help requests by status, a bar or donut chart of strategy measures by status, and the note "Numbers are calculated live from the database." If demo mode, add "(test data)". Animate the numbers counting up once on first load. Chart labels are translated too.
- **HomePage** (`/`): the river page already exists (built before Phase 5). Keep its idea, order and texts, and add the live parts:
  1. Hero with the spring, 2 buttons ("Ask for help" → `/help/new`, "Offer help" → `/help`). **Exists.**
  2. The story "Amina needs a CV by Saturday." in 4 stops with the real statuses, marked as an example. **Exists.**
  3. **Add:** the live numbers (4 from `/api/stats`) where the story ends, with a link "See the impact →".
  4. Bridge: "Some things need more than two." **Exists. Add** the next 3 approved actions from the API.
  5. **Add:** "Why?" with the two facts we have confirmed, and no others:
     - 385 people aged 15–30 from Ilidža were surveyed, August–November 2024 (PDF p. 2).
     - 56.4% of young people would like to start their own business but aren't able to (PDF p. 4). BS: "56,4 % mladih bi željelo pokrenuti vlastiti biznis, ali nisu u mogućnosti."

     Cite the official strategy summary as the source and link to it. Put the two numbers in one constant at the top of the file, with the texts in the dictionaries.
  6. The lake: "28 promises. Which ones were kept?" (the official document lists 28 measures). **Exists**, with the 6 official measures written in `HomePage.tsx`. **Replace** them with the measures from `/api/strategy` where `isSample` is false.

**Checks:** `npm test` green, the build passes, and the Home page looks impressive on desktop and mobile. Complete a help request in one window, then refresh `/impact` → the numbers changed.

**Commit:** `feat: impact statistics, impact page, home page`

---

## Phase 13 — Admin panel

**Goal:** the admin can do everything from the UI (no API tools needed in the demo).

**Build (`/admin`):** Tabs, each with a count badge:
1. **Pending**: two lists (help requests, initiatives) with a full preview and "Approve" / "Reject" buttons. Reject opens **NoteDialog** (required note).
2. **Requests**: RequestsTable (`scope=all`) with a status filter, columns (title, requester, category, status, offers, created), a row link to the detail page, and a "Close" action with NoteDialog for non-final requests.
3. **Actions**: InitiativesTable, the same pattern.
4. **Strategy**: StrategyTable with "New measure" and edit buttons that open **MeasureForm** in a dialog (all fields, the honesty rule shown inline: when the status is In progress or Implemented, verifiedAt becomes required with a hint), and delete with confirm.
5. **Users**: UsersTable (read-only: name, email, role, counts, joined date).

The admin panel is translated like every other page.

The admin also sees the normal detail pages with "Admin" quick actions where the `viewer.isAdmin` flag allows (e.g. approve buttons on a pending request detail).

**Checks:** run the whole demo script (Part C) with the admin using only the UI. Everything works without Thunder Client.

**Commit:** `feat(client): admin panel`

---

## Phase 14 — UX polish pass

**Goal:** it looks and feels finished. No new features.

**Build / review checklist:**
- Every page: loading skeletons, ErrorState with retry, EmptyState with a CTA, `document.title`.
- Every form: labels, inline errors, disabled submit while pending, Enter submits, focus on the first invalid field.
- Every action: confirm where destructive, a toast for success and errors.
- Responsive at 375, 768 and 1280: no horizontal scroll, tables scroll inside their container on mobile, tap targets ≥ 40 px.
- Motion: page enter, card hover, number count-up, all disabled under `prefers-reduced-motion`. No animation on chat polls.
- Keyboard: tab through the navbar, dialogs trap focus, Esc closes.
- Consistent spacing and typography. **i18n audit:** search the client for hard-coded user-facing strings (every one must come from `t()`), click through every page in BS mode (no English leftovers except user content) and in EN mode (no Bosnian leftovers except user content and place names), and check that long Bosnian words don't break buttons or cards on mobile.
- Favicon (simple SVG drop/wave mark) and meta description.
- No console errors or React key warnings.

**Checks:** click through every page in both viewports, plus Chrome DevTools Lighthouse (Accessibility ≥ 90).

**Commit:** `style: polish states, responsiveness, motion, a11y`

---

## Phase 15 — Hardening, README and demo readiness

**Goal:** nothing breaks during the presentation.

**Build:**
- `tests/security.test.js`: a SQL-injection-looking `q` (`' OR 1=1 --`) returns normal results and no error; the session cookie is `HttpOnly`; helmet headers are present; a crawl of every list and detail endpoint as admin finds no `password_hash` anywhere; the 500 handler returns no stack trace when `NODE_ENV=production`; a non-numeric id → 404.
- Review every service for missing permission or status checks against A3 and A8. List any you fixed.
- README: what the app is, the stack, setup (`npm install`, copy `.env.example`, `npm run dev`), demo accounts, `npm run db:reset`, the demo script, the project structure, and an "API overview" table.
- `npm run demo` = reset the DB, then start dev.

**Checks:** `npm test` all green, `npm run build` green, a fresh clone into a new folder runs with only the README steps, and two full demo rehearsals.

**Commit:** `chore: security tests, README, demo script`

---

## Phase 16 (optional) — End-to-end test of the demo story

**Build:** Playwright in `client/` (or a root `e2e/` folder) with one test that, on a reset DB: logs in as Amina in one browser context and creates a request → logs in as admin in a second context and approves it → logs in as Emir in a third context, offers, and Amina accepts → both send a chat message → Amina completes it with 1 hour → `/impact` shows the increased count. Script: `npm run e2e`.

**Commit:** `test: e2e demo story`

---

# PART C — DEMO SCRIPT (for the presentation)

Prepare: `npm run demo`. Open three browser profiles side by side: **Student** (Amina), **Volunteer** (Emir), **Admin**.

1. **Home** (visitor): hero, live numbers, "Why?" with the two confirmed survey facts. Click **EN → BS** once to show the whole site switch to Bosnian, then back to EN. (30 s)
2. **Student** logs in → Ask for help → "Help preparing for a job interview" → status *Pending*. Mention that nothing is public before moderation.
3. **Admin** → Admin panel → Pending → Approve.
4. **Volunteer** → Help board → the new request appears → "I want to help" with a message.
5. **Student** → sees the offer → Accept → status *Matched*, the chat opens. Point out that no phone numbers or emails are shared.
6. Two quick chat messages back and forth (shows the live update).
7. **Student** → Mark as completed → 1.5 h → *Completed*.
8. **Impact** page → the completed count and hours went up. "The numbers come from the database, they aren't made up."
9. **Actions** → show the approved CV workshop and join it as the student → then the completed river clean-up with attendance numbers.
10. **Strategy** → filters, sources, "Not verified" as an honest status. Show that 6 measures are quoted from the official document (open the source at the page in the evidence note) and 2 are badged samples.
11. Close with the architecture slide: React → fetch → Express (validation, roles) → SQLite → JSON → React.

---

# PART D — Prompt templates for when things go wrong

**A12 — Fix prompt**
```
Phase N check failed. Here is what I did and what happened:
<steps / error message / screenshot description / failing test output>
Find the root cause (don't guess; read the relevant code and the spec in docs/BUILD_PLAN.md),
fix it with the smallest correct change, add or adjust a test that would have caught it,
run the full test suite and the client build, and report what the cause was.
```

**Review prompt** (run after phases 7, 9 and 13)
```
Review the code of phases X–Y against docs/BUILD_PLAN.md Part A (A3 permissions, A8 state machines, A9 API).
List every mismatch, missing check or bug as a table (file, problem, severity). Don't change code yet.
```

**Explain prompt** (for the oral defense)
```
Explain, for a student who must defend this in front of a professor, how <feature> works:
the path from the React component → api.ts → Express route → validation → service → SQL → response → UI update.
Reference the real file names and function names. Keep it under 300 words.
```

**New-chat resume prompt** (first message of every new chat after Phase 0)
```
We are building the project described in docs/BUILD_PLAN.md. Read it fully, plus docs/PROGRESS.md,
`git log --oneline` and `git status`, and skim the repo structure.
Tell me which phase is next and whether anything from previous phases looks unfinished. Don't write code yet.
```

**Mid-phase resume prompt** (if you had to switch chats in the middle of a phase)
```
We were in the middle of Phase N of docs/BUILD_PLAN.md. Read the plan and docs/PROGRESS.md,
then check `git status` and `git diff` to see what is already done. List what's done and what's left
for Phase N, then finish it.
```

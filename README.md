# Ilidža Youth Hub

**From information to action.** A web app for young people in Ilidža (Sarajevo). CS412 project, IUS.

| Page | What you can do |
|---|---|
| **Help** | Ask for free help, or offer it. You agree on the rest in a private chat |
| **Actions** | Propose something for the neighbourhood, or sign up |
| **Help right now** | Guides, a CV template and important numbers. No account needed |
| **Youth map** | Places in Ilidža for sport, learning and free time. The map needs the internet |
| **Volunteers** | See who can help with what, and ask them directly |
| **Ideas** | Say what is missing in Ilidža, support an idea, turn it into an action |
| **Opportunities** | Scholarships, internships and training, until the deadline |
| **Strategy** | See what the municipality promised to young people, with a source for every claim |
| **Impact** | See what it all adds up to, calculated live from the database |

You can ask anonymously, thank your volunteer, and report anything that isn't okay. Volunteers can print a confirmation of their hours.

Nothing is public before an administrator approves it, and nobody sees your surname or email. The whole site is in English and Bosnian: the button next to the menu changes the language.

**Stack:** React, TypeScript, Vite and Tailwind CSS (client). Node.js, Express and SQLite (server).

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```
npm ci
npm run dev
```

Then open http://localhost:5173. The API runs on http://localhost:3001.

The first start creates the database `server/data/hub.db` with demo data. You don't have to configure anything. If you want to change settings, copy `server/.env.example` to `server/.env` and edit it.

Vite forwards browser requests under `/api` to Express. Express stores records in SQLite and returns JSON to the client. Restarting the server keeps those records and ends existing login sessions.

## Demo accounts

The password is always `Demo1234!`. On the login page you can click an account to fill in the form.

| Email | Who |
|---|---|
| `admin@demo.test` | Administrator |
| `amina@demo.test` | Student who asks for help |
| `dino@demo.test` | Student, already matched with Emir |
| `emir@demo.test` | Volunteer, organizes the CV workshop |
| `lejla@demo.test` | Volunteer, organized the river clean-up |
| `sara@demo.test` | A bit of everything |

## Commands

Run these in the root folder:

| Command | What it does |
|---|---|
| `npm run dev` | Starts the server and the client together (stop with Ctrl+C) |
| `npm run demo` | Fresh demo data, then the same as `npm run dev`. Stop a running server first |
| `npm test` | Runs the server tests |
| `npm run build` | Type-checks and builds the client |
| `npm run e2e` | Builds the client and runs Playwright in installed Edge on Windows or Chrome on macOS. Each scenario starts its own in-memory SQLite database and loopback server |
| `npm run db:reset` | Replaces the configured database with the seed. Stop the server first and use this only when you intend to discard its current records |

Backend tests use in-memory databases or temporary files. The browser suite checks anonymous YouthHelp and chat, Community Action attendance and impact, accounts, volunteers and ideas, Strategy source and validation rules, language, retry behavior and representative screen widths. Both suites can run without touching `server/data/hub.db`. There is no configured coverage percentage.

## Demo script

Run `npm run dev` to preserve your current records. Use `npm run demo` only when you want to start over with the seed. Open three browser profiles for **Amina** (student), **Emir** (volunteer) and **Admin**.

1. **Visitor:** the site asks for the language, choose *English*. Scroll through the home page. The button next to the menu switches EN → BS and back.
2. **Amina:** *Ask for help* → "Help preparing for a job interview". The status is *Pending*: nobody else can see it yet.
3. **Admin:** menu → *Admin panel* → *Approve*.
4. **Emir:** *Help* → open the new request → write a message → *I want to help*.
5. **Amina:** click into the window, the offer is there → *Accept*. The chat isn't open yet.
6. **Admin:** *Admin panel* → *Confirm match*. The chat opens for Amina and Emir, without any phone numbers or emails.
7. Write a message in each direction. It arrives within about 5 seconds.
8. **Amina:** *Mark as completed* → 1.5 hours.
9. *Impact*: the numbers went up.
10. *Actions*: sign up for the CV workshop as Amina. Then show the river clean-up with its attendance.
11. *Strategy*: filter by "Not verified" and open a source. 6 measures are quoted from the official document, 2 are marked as invented samples.

Treat the Impact page numbers and printed volunteer confirmations from the localhost demonstration as test data. Official Strategy summaries exclude invented measures. A `Planned` status describes the strategy schedule, with delivery still unverified.

**If there is more time:** *Help right now* → open a guide. *Volunteers* → ask Emir directly and anonymously; one approval by the admin opens the chat. *My activity* as Emir → *Volunteer confirmation*. *Ideas* → support one, then *Turn it into an action*.

New offers and status changes appear when you click into a window. Only the chat updates by itself.

## Project structure

```
client/                 what runs in the browser
  src/pages/            one file per page
  src/components/       parts of pages: help, initiatives, strategy, admin, home...
  src/hooks/            useFetch (load data), useMutation (change data)
  src/i18n/             all texts in English (en.ts) and Bosnian (bs.ts)
  src/lib/api.ts        one function for every API address
server/                 what runs on the server
  src/routes/           addresses of the API
  src/services/         all business rules and SQL
  src/middleware/       login, validation, errors
  src/db/               database schema and demo data
  tests/                automatic tests
e2e/                    browser scenarios and their isolated test fixture
docs/                   CODE_GUIDE.md (start here), plan, progress and report
```

A request goes this way: page → `api.ts` → route → validation → service (rules and SQL) → SQLite → JSON → page.

## API overview

All addresses start with `/api`. Errors always look like `{ "error": { "code", "message", "fields" } }`.

| Address | Who | What |
|---|---|---|
| `GET /health` | everybody | Is the server running? |
| `POST /auth/register`, `/auth/login`, `/auth/logout` | everybody | Account and session |
| `GET /auth/me` | logged in | Who am I? |
| `GET /help-requests?scope=&status=&category=&q=` | logged in | The board, my requests, or where I volunteer |
| `POST /help-requests` | logged in | Ask for help |
| `GET /help-requests/:id` | depends on the status | One request, with what I may do |
| `PATCH /help-requests/:id` | owner | Edit, only while pending |
| `POST /help-requests/:id/cancel` | owner | Cancel |
| `POST /help-requests/:id/complete` | owner, admin | Confirm, with the hours |
| `POST /help-requests/:id/offers` | logged in | Offer help |
| `POST /offers/:id/accept`, `/decline` | owner of the request | Choose a volunteer, or decline |
| `GET /admin/matches`, `POST /admin/offers/:id/approve`, `/reject` | admin | Confirm or refuse a match |
| `POST /offers/:id/withdraw` | the volunteer | Take the offer back |
| `GET /help-requests/:id/messages?after=` | the two people, admin | Read the chat |
| `POST /help-requests/:id/messages` | the two people | Write a message |
| `GET /initiatives?scope=&status=&q=`, `GET /initiatives/:id` | everybody (public ones) | Actions |
| `POST /initiatives` | logged in | Propose an action |
| `PATCH /initiatives/:id`, `POST /initiatives/:id/cancel` | creator | Edit (while pending), cancel |
| `POST /initiatives/:id/join`, `/leave` | logged in | Sign up, leave |
| `POST /initiatives/:id/complete` | creator, admin | Confirm, with the attendance |
| `GET /strategy?area=&status=&q=`, `GET /strategy/:id` | everybody | Strategy measures |
| `GET /skills?scope=`, `POST /skills`, `POST /skills/:id/ask`, `/close` | everybody reads, logged in writes | What volunteers offer. `ask` creates a request for that person |
| `GET /ideas?scope=`, `POST /ideas`, `POST` and `DELETE /ideas/:id/support`, `POST /ideas/:id/close` | everybody reads, logged in writes | Ideas and their supporters |
| `GET /opportunities` | everybody | Open opportunities |
| `GET /volunteering` | logged in | My confirmed hours, for the confirmation |
| `POST /reports` | logged in | Report something you can see |
| `/admin/skills`, `/admin/ideas`, `/admin/reports`, `/admin/opportunities` | admin | Approve, reject, take down, resolve, edit |
| `GET /stats` | everybody | Numbers for the Impact page |
| `GET /admin/users` | admin | All users |
| `POST /admin/help-requests/:id/approve`, `/reject`, `/close` | admin | Moderate requests |
| `POST /admin/initiatives/:id/approve`, `/reject`, `/close` | admin | Moderate actions |
| `POST /admin/strategy`, `PATCH` and `DELETE /admin/strategy/:id` | admin | Manage measures |

## Problems?

- **"Port 5173 is already in use"** or **"Could not start on port 3001"**: another program is using the port, often a dev server from another project. Stop it (Ctrl+C in its terminal) and try again.
- **"The database is in use"**: stop the server before you reset the data.
- **"Too many attempts"** when logging in: 20 attempts in 15 minutes are allowed, for all browsers on your computer together. Restart the server to start again.
- **You are suddenly logged out:** the server was restarted. Just log in again.

## Project docs

- [docs/REPORT.md](docs/REPORT.md): how everything works, why we built it this way, and questions for the defense
- [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md): full specification and build phases
- [docs/PROGRESS.md](docs/PROGRESS.md): notes from every phase

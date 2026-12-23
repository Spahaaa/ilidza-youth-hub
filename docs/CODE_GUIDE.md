# How the code works

A short guide for the team. Read parts 1 to 3 first: they explain almost everything else.

## 1. The big picture

| Part | Folder | Runs in | Job |
|---|---|---|---|
| Client | `client/` | the browser | Shows pages, sends requests |
| Server | `server/` | Node.js | Checks the rules, reads and writes data |
| Database | `server/data/hub.db` | one file | Keeps everything |

The browser never touches the database. It asks the server, and the server decides.

**One request, from click to database.** Example: a student asks for help.

1. `client/src/components/help/RequestForm.tsx`: the form keeps the texts in `useState` and calls `save` when it is sent.
2. `client/src/lib/api.ts`: `api.help.create` sends `POST /api/help-requests` with JSON.
3. `server/src/routes/helpRequests.js`: finds the right function for this address.
4. `server/src/middleware/`: `requireAuth` checks the login, `validate` checks the fields.
5. `server/src/services/helpRequests.js`: `createHelpRequest` runs the SQL `INSERT`.
6. `server/src/lib/serializers.js`: turns the database row into JSON.
7. The JSON goes back, and the browser opens the page of the new request.

**Every feature works like this.** If you understand this one, you can explain the others.

## 2. The server

| Folder | What is in it | Ask yourself |
|---|---|---|
| `routes/` | Addresses | Which address, and who may call it? |
| `services/` | Rules and SQL | What is allowed, and what changes? |
| `middleware/` | Checks before a route runs | Logged in? Admin? Valid input? |
| `validation/schemas.js` | What each form may contain | How long, which options? |
| `lib/serializers.js` | Rows to JSON | What may the browser see? |
| `db/` | `schema.sql` (tables), `seed.js` (demo data) | |

- **Login:** after a login, the server remembers the user's id in a session, and the browser keeps a cookie. `loadUser` puts the user in `req.user` on every request.
- **Passwords** are saved as bcrypt hashes. Nobody can read them, not even us.
- **SQL injection:** values never go into the SQL text. They go in through `?`.
- **Errors:** a service throws one (`throw notFound()`), and `errorHandler.js` turns it into JSON.

## 3. The client

| Folder | What is in it |
|---|---|
| `pages/` | One file per page. `App.tsx` connects addresses with pages |
| `components/` | Parts of pages, in folders by topic |
| `components/ui/` | Ready-made buttons, inputs and windows from shadcn/ui. **We didn't write these** |
| `hooks/` | Logic that several components share |
| `lib/` | Helpers without anything visible |
| `i18n/` | All texts: `en.ts` and `bs.ts` |

Four things appear everywhere:

- `useFetch(() => api.ideas.list(), [])` loads data and gives back `data`, `error` and `reload`.
- `useMutation(api.ideas.create, onSuccess)` sends a change. It blocks double clicks and shows errors.
- `t('nav.help')` gives a text in the current language.
- `useAuth()` tells who is logged in.

A typical page: load with `useFetch`, then show `ErrorState`, `LoadingState` or the data.

**The client only hides buttons. The server checks every rule again.** So nobody gets more rights by changing the page in the browser.

## 4. The features

| Feature | Page | Service | Table |
|---|---|---|---|
| Ask for help, offers, match | `HelpBoardPage`, `HelpDetailPage` | `helpRequests.js`, `offers.js` | `help_requests`, `volunteer_offers` |
| Chat | `components/help/ChatBox` | `messages.js` | `messages` |
| Actions | `InitiativesPage`, `InitiativeDetailPage` | `initiatives.js` | `initiatives`, `initiative_participants` |
| Strategy | `StrategyPage` | `strategy.js` | `strategy_measures` |
| Impact | `ImpactPage` | `stats.js` | counts from the others |
| Volunteers | `VolunteersPage` | `skills.js`, `posts.js` | `skill_offers` |
| Ideas | `IdeasPage` | `ideas.js`, `posts.js` | `ideas`, `idea_supports` |
| Opportunities | `OpportunitiesPage` | `opportunities.js` | `opportunities` |
| Reports | `components/common/ReportButton` | `reports.js` | `reports` |
| Confirmation | `ConfirmationPage` | `volunteering.js` | none of its own |
| Help right now | `NowPage` | none: texts in `lib/contacts.ts` and `lib/guides.ts` | none |
| Youth map | `MapPage` | none: places in `lib/places.ts`. Leaflet draws the map, Esri sends the satellite pictures and OpenStreetMap the streets | none |
| Admin panel | `AdminPage` | `routes/admin.js` | all |

**The life of a help request:** `pending` → an admin approves → `open` → a volunteer offers, the student chooses, an admin confirms → `matched` (the chat opens) → the student enters the hours → `completed`.

**Asked a volunteer directly?** Then the volunteer is already chosen, so one approval goes straight to `matched`.

**Anonymous?** The server sends `requester: null`. The name never reaches the browser of people who may not see it. The rule is in one function: `hideRequester`.

## 5. The one difficult part: the river

`client/src/components/home/river/` draws the river and the boats on the home page. It is only decoration: nothing else depends on it. One person should learn it, and the others need only this:

1. Invisible markers (`data-river`) in the page say where the river should pass.
2. `River.tsx` measures where they are.
3. `riverGeometry.ts` calculates a smooth curve through them.
4. `Fleet.tsx` puts a boat for each request and volunteer on that curve, and `Riverbank.tsx` finds free places for reeds and trees.

## 6. Who could learn what

Everybody: parts 1 to 3. Then one topic each:

| Topic | Start with |
|---|---|
| A. Help and matching | `services/helpRequests.js`, `services/offers.js`, `HelpDetailPage.tsx` |
| B. Login, security, admin | `middleware/auth.js`, `services/users.js`, `routes/admin.js`, `AdminPage.tsx` |
| C. Actions, ideas, volunteers | `services/initiatives.js`, `services/ideas.js`, `services/skills.js` and their pages |
| D. Strategy, impact, opportunities | `services/strategy.js`, `services/stats.js` and their pages |
| E. Home page, languages, design | `HomePage.tsx`, `river/`, `i18n/` |

With fewer people, join C with D, or B with E. A good exercise: open your page, press F12, choose *Network*, click something, and find that request in `api.ts`, in `routes/` and in `services/`.

## 7. Questions you may get

**Why React?** The page is made of small parts that update by themselves when data changes.

**Why SQLite and not a bigger database?** It is one file and needs no installation. Our data has relations (a request has offers), so a relational database fits.

**What is an API?** The list of addresses the server answers. `api.ts` has all of them in one place.

**What does a foreign key do?** It makes sure that an offer always belongs to a request that exists.

**What is a transaction, and where do you use one?** Several changes that happen together or not at all. In `approveMatch`, one offer is accepted, the others are declined and the request becomes matched.

**What if two people click at the same moment?** The server handles one after the other. The second one gets "not possible anymore", and the page loads the new state.

**How do you know that it works?** `npm test` runs the backend tests with in-memory or temporary SQLite databases. `npm run e2e` builds the client and plays browser scenarios with the real API. Read `e2e/fixtures.ts` to see how each scenario starts with the same seed and gets independent login sessions.

**What keeps impact totals accurate?** Completion can happen only once. Attendance accepts each participant ID once, then records attendance and completion in a transaction. `services/stats.js` reads the resulting rows when the page asks for totals. The Impact page marks localhost activity as test data and filters invented Strategy measures out of its official chart.

**What happens when a student signs up or signs out?** Registration validates the password against bcrypt's UTF-8 byte limit before creating the account. The server destroys the session at logout. The client ignores late expiry responses caused by that deliberate logout and returns to Home.

**Why is the admin page a separate JavaScript file?** `App.tsx` requests it only when an authorized user enters the admin route. React displays the ordinary loading placeholder while the file downloads.

More questions are in part 6 of [REPORT.md](REPORT.md).

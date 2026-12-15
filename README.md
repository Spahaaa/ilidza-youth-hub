# Ilidža Youth Hub

A web app for young people in Ilidža (Sarajevo): ask for help, volunteer, join local actions and follow the youth strategy. CS412 project, IUS.

**Stack:** React + TypeScript + Vite + Tailwind (client), Node.js + Express + SQLite (server).

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```
npm install
npm run dev
```

Then open http://localhost:5173. The API runs on http://localhost:3001.

The first start creates `server/data/hub.db` with demo data. All demo accounts (for example `amina@demo.test` and `admin@demo.test`) use the password `Demo1234!`.

No configuration is needed for development. To change settings, copy `server/.env.example` to `server/.env` and edit it.

## Commands

Run these in the root folder:

| Command | What it does |
|---|---|
| `npm run dev` | Starts the server and the client together (stop with Ctrl+C) |
| `npm test` | Runs the server tests |
| `npm run build` | Type-checks and builds the client |
| `npm run db:reset` | Deletes the database and recreates it with the demo data (stop the server first) |

## Problems?

**"Port 5173 is already in use"** or **"Could not start on port 3001"**: another program is using the port, often a dev server from another project. Stop it (Ctrl+C in its terminal) and run `npm run dev` again.

## Project docs

- [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md): full specification and build phases
- [docs/PROGRESS.md](docs/PROGRESS.md): what is done so far

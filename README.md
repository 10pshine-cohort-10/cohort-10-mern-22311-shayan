# Khayal, a notes app

A full-stack notes application for notes, checklists and to-dos. *Khayal* means "thought" in Urdu.

## Features

- Sign up and log in with JWT, passwords hashed with bcrypt
- Rich text notes with checklists, highlights, colours and categories, saved automatically
- Live updates: a change in one window appears in every other open window, with Socket.IO
- Dashboard with a to-do list, a chart of the week, filters, search and pages
- Board view: drag notes around like stickies, and they stay where they were dropped
- Quick search with Ctrl+K, to open any note or run a command from the keyboard
- Voice typing in English and Urdu, in browsers that support it
- A companion that cheers when a to-do is done, and suggests something to write about
- Pin notes, and undo a delete: notes go to the trash first
- Save a note as PDF or as a text file
- Light and dark theme, a layout for phones, and a profile page
- Global error handling and structured logs with Pino

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend | React, React Router, Tiptap, Motion, Vite |
| Backend | Node.js, Express, Socket.IO, mysql2, Pino |
| Database | MySQL 8 |
| Tests | Mocha, Chai, Sinon and Supertest (backend), Jest and Testing Library (frontend) |
| Code quality | SonarQube |

## Run it locally

You need Node.js 22.12 or newer and MySQL 8.

**1. Database and backend**

```bash
cd backend
npm install
```

Copy `.env.example` to `.env`, then set `DB_PASSWORD` and `JWT_SECRET`. Create the tables and start the API:

```bash
npm run db:setup
npm run dev
```

`db:setup` also updates a database from an older version, and keeps its data. The API runs on http://localhost:5000. Open http://localhost:5000/api/health to check it.

**2. Frontend, in a second terminal**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## API

Routes marked with a lock need the header `Authorization: Bearer <token>`.

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in and get a token |
| GET | `/api/auth/me` 🔒 | Current user |
| PUT | `/api/auth/profile` 🔒 | Change name |
| PUT | `/api/auth/password` 🔒 | Change password |
| GET | `/api/notes?view=&category=&search=&page=` 🔒 | List notes, 12 per page. `view` is `all`, `pinned` or `trash` |
| GET | `/api/notes/stats` 🔒 | Totals, categories and notes per day for the last 7 days |
| POST | `/api/notes` 🔒 | Create a note |
| GET | `/api/notes/:id` 🔒 | Read one note |
| PUT | `/api/notes/:id` 🔒 | Update a note |
| PATCH | `/api/notes/:id/pin` 🔒 | Pin or unpin |
| PATCH | `/api/notes/:id/position` 🔒 | Save the place on the board, `x` and `y` in percent |
| POST | `/api/notes/tidy` 🔒 | Put all notes back in rows on the board |
| DELETE | `/api/notes/:id` 🔒 | Move to trash |
| POST | `/api/notes/:id/restore` 🔒 | Take out of the trash |
| DELETE | `/api/notes/:id/forever` 🔒 | Delete a note that is in the trash |
| GET, POST | `/api/todos` 🔒 | List or add to-dos |
| PATCH, DELETE | `/api/todos/:id` 🔒 | Tick or delete a to-do |

Errors always look like `{ "success": false, "message": "..." }`.

## Live updates

Every window opens one Socket.IO connection and sends its token when it connects. The server puts all connections of a user in one private room.

After a successful change, the server sends `notes:changed` or `todos:changed` to that room, and the other windows load their data again. The event itself carries no data, so notes are only ever read through the API above. Requests carry the header `X-Socket-Id`, which lets the server skip the window that made the change.

If the same note is edited in two windows at the same moment, the last save wins.

## Tests

Run these in `backend` and in `frontend`. The tests do not need MySQL.

```bash
npm test
npm run test:coverage
```

## SonarQube

With a SonarQube server on http://localhost:9000, run `npm run test:coverage` in both folders, then from the project root:

```bash
npx @sonar/scan "-Dsonar.host.url=http://localhost:9000" "-Dsonar.token=YOUR_TOKEN"
```

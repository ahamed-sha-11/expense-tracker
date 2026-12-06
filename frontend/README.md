# Budget Tracker frontend

React + TypeScript app for the expense tracker API, built with Vite.

## Run it

The backend must be running on `http://127.0.0.1:8080` (for example `docker compose up -d` in the project root).

```sh
npm install
npm run dev        # http://localhost:5173
```

Open it at **localhost**:5173, not 127.0.0.1: the backend only accepts requests from the origin in `FRONTEND_ORIGINS`.
To use a backend somewhere else, copy `.env.example` to `.env.local` and change `VITE_API_URL`.

## Sample data

On an empty database, `node scripts/seed-demo.mjs` creates a demo account with about six months of
realistic transactions through the API. The login is listed in `../docs/dummy-accounts.md`.

## Check it

```sh
npm test           # unit, component and whole-app tests (Vitest, fake backend)
npm run lint
npm run build
```

## Where things are

| Folder | What's in it |
|---|---|
| `src/api` | `fetch` wrapper, one function per backend endpoint, response types |
| `src/auth` | who is logged in; the token is kept per browser, and tabs stay in step |
| `src/data` | categories and the saved Gemini key, loaded once and shared |
| `src/lib` | plain functions: money, dates in the user's timezone, chart maths, form logic |
| `src/components` | picklist, date picker, dialogs, tables, charts, side rail |
| `src/pages` | Overview, Transactions, Assistant, Settings, Log in, Sign up |
| `src/styles/app.css` | all styles; colours are the tokens at the top |

`.npmrc` sets `legacy-peer-deps`, because npm 10 crashes ("reading 'edgesOut'") while resolving Vitest 5's peer dependencies.

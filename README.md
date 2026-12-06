# Budget Tracker

Track where your money goes, month by month. Record income and expenses, group them into categories,
see each month at a glance, and ask an AI assistant about your spending in plain language.

A FastAPI backend with a React frontend, built while learning FastAPI.

![Overview: the month at a glance, recent transactions, quick actions and monthly charts](screenshots/overview.jpg)

## Screenshots

| | |
|---|---|
| ![Transactions with filters, edit and delete](screenshots/transactions.jpg) | ![Adding a transaction, with a searchable category list and "+ Add category"](screenshots/add-transaction.jpg) |
| **Transactions**: filter by type, category and dates; edit or delete any row. | **Add transaction**: search categories, or create a new one without leaving the form. |
| ![The AI assistant](screenshots/assistant.jpg) | ![Managing categories in Settings](screenshots/categories.jpg) |
| **Assistant**: ask about your spending, or describe a transaction to record. | **Categories**: add, rename and delete your own; the built-in ones are always there. |

The screenshots use the demo account from `node scripts/seed-demo.mjs` (see [Sample data](#sample-data)).

## What it does

- **Accounts.** Sign up with your email and timezone, log in, and stay logged in on that browser until you log out.
  Your data is private: other users can't see it.
- **Transactions.** Add, edit and delete income and expenses, each with an amount, category, note, date and time.
  Filter the list by type, category and date range.
- **Categories.** Create your own (Groceries, Rent, ...) in Settings, or straight from the category list while
  adding a transaction. Rename them, and delete the ones you no longer use.
  Three are built in: **Miscellaneous** (used when you don't pick one), **Owed to me** and **I owe**.
- **Monthly overview.** Earned, spent and left for any month, compared with the month before (within the same year),
  plus spending by category and week by week.
- **Money between friends.** Record money you lend or borrow with the Owed to me / I owe categories,
  and see what's still to be paid back.
- **AI assistant.** Ask things like "What did I spend yesterday?" or "Add ₹450 for lunch today".
  It knows today's date in your timezone, and uses your own Gemini API key, which is stored encrypted.
  Each question is answered on its own: it doesn't remember earlier messages.

Dates and monthly totals follow your timezone, so a late-night expense counts towards the right day.

## Getting started

The app needs **PostgreSQL** and **Redis**. The easiest way to run the backend is **Docker Compose**;
the frontend runs with **Node.js**.

1. Copy `.env.example` to `.env` and fill in the values.
   `LLM_ENCRYPTION_KEY` must be 64 hex characters (32 bytes). Make one with `openssl rand -hex 32`.
2. Start the database, Redis and the API:

   ```bash
   docker compose up --build
   ```

   The API runs at **http://127.0.0.1:8080**.

3. In another terminal, start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. Open **http://localhost:5173** and create an account.
   Use `localhost`, not `127.0.0.1`: the API only accepts requests from the address in `FRONTEND_ORIGINS`.

To use the assistant, open **Settings → Gemini key** and paste your key from Google AI Studio.

### Sample data

On an empty database, this creates a demo account with about six months of realistic transactions:

```bash
cd frontend
node scripts/seed-demo.mjs
```

The login it creates is listed in `docs/dummy-accounts.md`.

### Running the API outside Docker

You'll need **Python 3.14** and **[uv](https://docs.astral.sh/uv/)**. Start only PostgreSQL and Redis with Compose,
then point the app at `localhost` instead of `db`:

```bash
docker compose up -d db redis
uv sync
DATABASE_URL=postgresql+asyncpg://expense_user:<password>@localhost:5432/expense_tracker \
  uv run uvicorn expense_tracker.main:app --reload --port 8080
```

Inside Docker Compose the API reaches PostgreSQL at the hostname `db` and Redis at `redis`.

## Settings

| Variable             | Needed for                                   | Default                     |
|----------------------|----------------------------------------------|-----------------------------|
| `POSTGRES_PASSWORD`  | The database password (Docker Compose)       | —                           |
| `DATABASE_URL`       | Where the database is (outside Docker)       | —                           |
| `LLM_ENCRYPTION_KEY` | Encrypting saved Gemini keys (64 hex chars)  | —                           |
| `REDIS_URL`          | Where Redis keeps login sessions             | `redis://localhost:6379/1`  |
| `FRONTEND_ORIGINS`   | Which web addresses may call the API         | `http://localhost:5173`     |

The frontend reads `VITE_API_URL` (default `http://127.0.0.1:8080`); see `frontend/.env.example`.

## API

Every endpoint except sign-up and log-in needs you to be logged in. Log in with your **email** and password;
the API returns a token, and later requests send it as `Authorization: Bearer <token>`.
Logins last 7 days, or until you log out.

The interactive `/docs` page is turned off.

**Users**

| Method | Endpoint         | What it does                                   |
|--------|------------------|------------------------------------------------|
| POST   | `/users/`        | Create an account (email, username, password, timezone) |
| POST   | `/users/login`   | Log in (form fields `username` = your email, `password`) |
| POST   | `/users/logout`  | Log out                                        |
| GET    | `/users/me`      | See your account                               |

Passwords are 8 to 20 characters: letters, numbers and symbols. The timezone is a name like `Asia/Kolkata`.

**Categories**

| Method | Endpoint            | What it does                                        |
|--------|---------------------|-----------------------------------------------------|
| GET    | `/categories/`      | List your categories, plus the built-in ones        |
| POST   | `/categories/`      | Create a category                                   |
| GET    | `/categories/{id}`  | Get one category                                    |
| PATCH  | `/categories/{id}`  | Rename a category                                   |
| DELETE | `/categories/{id}`  | Delete a category (only if it has no transactions)  |

Category names must be unique for you, and can't reuse a built-in name.
The built-in categories are shared by everyone, so they can't be renamed or deleted.

**Transactions**

| Method | Endpoint                          | What it does                                  |
|--------|-----------------------------------|-----------------------------------------------|
| GET    | `/transactions/`                  | List your transactions, newest first          |
| POST   | `/transactions/`                  | Add a transaction                             |
| GET    | `/transactions/{id}`              | Get one transaction                           |
| PATCH  | `/transactions/{id}`              | Edit a transaction (send only what changes)   |
| DELETE | `/transactions/{id}`              | Delete a transaction                          |
| GET    | `/transactions/monthly-report`    | Totals for one month (`?year=2026&month=11`)  |
| GET    | `/transactions/month-comparison`  | Compare two months of the same year (`?year=2026&month_one=10&month_two=11`) |

`transaction_type` is `1` for income and `2` for expense. Amounts have up to 2 decimal places.
A `transaction_date_time` without a timezone, like `2026-11-30T19:30:00`, is read in your own timezone.

Lists are paged: add `?page=2&size=20` to the URL (at most 100 per page).
`GET /transactions/` returns the page together with paging details:

```json
{
  "items": [ ... ],
  "total": 278,
  "page": 2,
  "size": 20,
  "total_pages": 14,
  "has_next": true,
  "has_previous": true
}
```

`total` counts every transaction that matches your filters, not only the ones on this page.

**Filtering transactions**

`GET /transactions/` accepts these optional filters. Use any of them together; a transaction must match all of them.

| Filter             | Example        | Meaning                                    |
|--------------------|----------------|--------------------------------------------|
| `transaction_type` | `1` or `2`     | `1` = income, `2` = expense                |
| `category`         | `5`, `-1`      | Only this category id                      |
| `start_date`       | `2026-10-01`   | On or after this day, in your timezone     |
| `end_date`         | `2026-10-31`   | On or before this day, in your timezone    |

Example: expenses in category 5 during October 2026:

```
/transactions/?transaction_type=2&category=5&start_date=2026-10-01&end_date=2026-10-31
```

`start_date` after `end_date` returns 422.

**Monthly report**

`/transactions/monthly-report` gives a month's `earned`, `spent` and `left`, totals per day and per category,
and `owed_to_me` / `i_owe`: what's still to be paid back as of the end of that month.

**Assistant**

| Method | Endpoint            | What it does                                             |
|--------|---------------------|----------------------------------------------------------|
| GET    | `/llm/credentials`  | See your saved Gemini key (masked) and model             |
| POST   | `/llm/credentials`  | Save a Gemini key and model                              |
| PATCH  | `/llm/credentials`  | Change the key, the model or the `is_active` flag        |
| DELETE | `/llm/credentials`  | Remove your saved key                                    |
| POST   | `/llm/chat`         | Ask the assistant something (`{"user_prompt": "..."}`)   |

Keys are encrypted with AES-GCM before they're stored, and only the first and last four characters are ever shown again.
The assistant can look up your transactions for a day, compare two months, and add or edit transactions for you.
It only ever sees your own data.

`/llm/chat` answers with an error instead of crashing when something goes wrong:

| Status | When |
|--------|------|
| 404    | No Gemini key is saved, or the transaction to edit doesn't exist |
| 400    | The amount isn't above zero |
| 422    | The category doesn't exist |
| 502    | Calling the AI model failed (wrong key, model error, ...); the full error is written to the server log |

## Project layout

```
src/expense_tracker/
  core/        settings, database, security
  models/      database tables
  schemas/     request and response shapes
  services/    the app's rules
  routers/     the API endpoints
  exceptions/  errors the services raise
  ai/          the assistant: Gemini model and its tools
frontend/      the React app (see frontend/README.md)
```

## Tests

The frontend has unit, component and whole-app tests:

```bash
cd frontend
npm test
```

## Built with

**Backend:** FastAPI, SQLAlchemy 2 (async), PostgreSQL, Redis, LangChain with Google Gemini, uv

**Frontend:** React, TypeScript, Vite, React Router, Vitest

## Note on database changes

There are no automatic migrations. Tables are created on startup, but existing tables are never changed.
If you change a model, either change the table by hand in PostgreSQL or reset the database, then restart the app.

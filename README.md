# Prolance

Prolance is a single-freelancer workspace for keeping client details, project
work, tasks, deliverables, and manually recorded payments together. It is built
in clear, small parts with names and flows that are easy to explain in a college
project review.

## What works

- Register an account, sign in, sign out, and change account details.
- View a private dashboard with live totals, tasks, deadlines, activity, and
  charts calculated from MongoDB records.
- Add, edit, search, sort, view, and safely delete clients.
- Create projects for your own clients; filter, sort, switch card/list views,
  update status, and view a project workspace.
- Add tasks and milestones, change their status, use a Kanban or list view, and
  see overdue and upcoming work.
- Calculate project progress from completed tasks instead of a manually entered
  percentage.
- Track deliverables and status history. Use a public file link, or configure
  Cloudinary for supported file uploads.
- Record payments that have already been received. Prolance does not charge
  clients or process payments. Payment records cannot exceed the agreed project
  amount.
- Filter reports and export the current report as CSV.
- Search clients, projects, tasks, and deliverables from the dashboard header.

## Technology

- Next.js App Router, React, TypeScript, and Tailwind CSS
- Next.js Route Handlers for the backend
- MongoDB with Mongoose
- Zod request validation and React Hook Form account settings
- bcryptjs password hashing, signed JWT sessions in HTTP-only cookies
- Recharts, Lucide React, and date-fns
- Optional Cloudinary uploads

## Run locally

You need Node.js 20.9 or newer and a MongoDB Atlas database.

1. Install packages:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local`.
3. Set `MONGODB_URI` to your MongoDB Atlas connection string.
4. Set `JWT_SECRET` to a private random value with at least 32 characters. For
   example, generate one with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) and create an account.

The app requires a working MongoDB connection to register and manage data.
Dashboard routes are protected and redirect to the sign-in page when you are
not authenticated.

## Development demo data

To load repeatable development data, set `MONGODB_URI` in `.env.local` and run:

```bash
npm run seed
```

Demo sign-in:

- Email: `demo@prolance.local`
- Password: `ProlanceDemo123!`

The seed creates 5 clients, 10 projects, 40 tasks and milestones, 6 deliverables,
and 6 manual payment records. It recreates only the demo account and its data
when run again. It refuses to run when `NODE_ENV=production`. Never use the
demo password in a deployed environment.

## Optional file uploads

File uploads need all three Cloudinary settings in `.env.local`:

```text
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

When they are missing, the app clearly reports that upload is unavailable and
external links can still be saved. Uploads accept PDF, JPG, PNG, WebP, or DOCX
files up to 10 MB.

## Common commands

```bash
npm run dev       # Local development
npm run lint      # ESLint
npm run test      # Business-rule unit tests
npx tsc --noEmit  # TypeScript check
npm run build     # Production build
npm run start     # Run a production build
npm run seed      # Add development demo records
```

## How the code is organized

```text
src/
  app/
    api/                 Route Handlers (the backend endpoints)
    dashboard/           Protected workspace pages
    login/ register/     Authentication pages
  components/            Reusable dashboard, form, and feature UI
  lib/
    auth.ts              Password helpers and session cookie handling
    mongodb.ts           Reused database connection
    schemas.ts           Request validation rules
    services/            Shared dashboard calculations
  models/                Mongoose collections and indexes
scripts/seed.ts          Development-only demo data
tests/                   Business-rule tests
```

Each API route checks the signed-in user and includes their user ID in database
queries. A client or project ID from the browser is never used as proof of
ownership. Route Handlers validate input before creating or changing records.
Reusable calculations live in `src/lib` so the dashboard, reports, and project
pages show the same numbers.

## Main API routes

- `/api/auth/*`: register, sign in/out, and current account
- `/api/clients/*`: client list and client CRUD
- `/api/projects/*`: projects, status updates, and project details
- `/api/tasks/*`: tasks, milestones, and status updates
- `/api/deliverables/*`: deliverables and status history
- `/api/payments/*`: manual payment records and balances
- `/api/dashboard`, `/api/reports`, `/api/search`, `/api/activity`
- `/api/uploads`: authenticated Cloudinary upload (only when configured)

## Deploy

1. Create a MongoDB Atlas database and allow the deployed app to connect to it.
2. Import this repository into Vercel as a Next.js project.
3. Add `MONGODB_URI` and a private `JWT_SECRET` in Vercel's environment settings.
4. Add the Cloudinary credentials only if file uploads are needed.
5. Deploy and create a real account. Do not run `npm run seed` in production.

`AI_API_KEY` is reserved for a future optional AI feature; AI features are not
implemented in this version. No AI credentials are required to run Prolance.

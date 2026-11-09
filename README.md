# Prolance

A beginner-friendly freelance project and client management platform. The app
is being built in phases so each part stays small, testable, and easy to explain.

## Phase 1: Setup

Phase 1 includes the Next.js App Router, TypeScript, Tailwind CSS, a responsive
dashboard shell, working section navigation, and a reusable MongoDB connection
helper. Management pages are intentionally marked as upcoming; they do not show
fake client or payment data.

## Run locally

1. Install Node.js 20.9 or newer.
2. Install project dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env.local` and add a MongoDB Atlas connection string
   when you are ready to connect the database. Phase 1 does not connect to MongoDB
   yet, so the dashboard can run without database credentials.
4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

## Project structure

```text
src/
  app/
    dashboard/        Dashboard layout, overview, and upcoming section routes
    globals.css       Shared Tailwind and base styles
  components/
    dashboard/        Reusable dashboard navigation
  lib/
    mongodb.ts        Reusable Mongoose connection
```

The route page renders the overview. The dashboard layout adds the sidebar and
top bar to all dashboard pages. `connectToDatabase` is only called by backend
code in later phases, so importing the project does not require a live database.

## Useful commands

```bash
npm run dev
npm run lint
npm run build
```

Next phases will add authentication, data models, and the client/project
management features. Do not put database passwords or JWT secrets in source
files or commit `.env.local`.
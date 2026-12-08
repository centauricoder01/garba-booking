# Garba Festival Bookings

A counter booking system for a temple's multi-night Garba festival.

- **Cashiers** sign in, enter a family or group, see the best price update live, and take a (dummy) QR payment.
- **Customers** get a digital ticket: a QR code (share it, copy the link, or download a PDF) that opens the full booking when scanned.
- **Admins** sign in to a separate panel with takings, every booking, a night-by-night **door list** with check-in, and staff accounts.

Built with Next.js 16 (App Router, Server Actions), Neon Postgres, Drizzle ORM and Tailwind CSS 4.

See **[DECISIONS.md](./DECISIONS.md)** for every judgement call: pricing rules, edge cases, and what was left out.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run db:migrate           # create the tables
npm run db:seed              # create the first admin and cashier from .env.local
npm run dev
```

Then open http://localhost:3000. The counter is at `/login`, the admin panel at `/admin/login`.

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Neon (or any Postgres) connection string |
| `SESSION_SECRET` | Random string, 32+ characters: `openssl rand -base64 32` |
| `SEED_*` | Name, email and password for the first admin and cashier (used once by `db:seed`) |
| `APP_URL` | Optional. Public address used inside ticket QR codes; defaults to the address the app is opened on. |
| `SHOW_DEMO_LOGINS` | `true` shows the `SEED_*` logins on the sign-in pages, for reviewers. Keep `false` for real use. |

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm test` | Pricing engine tests |
| `npm run lint` / `npm run typecheck` | Code checks |
| `npm run db:generate` | Create a migration after changing `src/lib/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Create the first staff accounts |

## How the code is organised

```
src/
  app/
    login/                 Cashier sign in
    (cashier)/book/        New booking (the main counter screen)
    (cashier)/bookings/    Cashier's recent bookings and receipts
    admin/login/           Admin sign in
    admin/(panel)/         Dashboard, bookings, door list (+ CSV), staff
    ticket/[token]/        Public ticket page the QR code opens (+ /pdf)
  components/
    booking/               Booking form, live summary, QR payment, receipt
    admin/                 Admin-only pieces (check-in, staff forms, stats)
    ui/                    Small shared UI kit (button, field, card, badge…)
  lib/
    pricing/               Prices and the best-price engine (pure, fully tested)
    booking/               Shared validation rules and soft warnings
    auth/                  Session cookies and "who is signed in"
    db/                    Drizzle schema and client
    festival.ts            Festival name, dates and time zone: edit here
  server/
    *-actions.ts           Server Actions (every one checks the session first)
    queries.ts             Read queries for pages
    booking-store.ts       Saves a booking atomically
```

**How the total stays right:** the form keeps only raw facts (who, age, which nights, sticks). The price is never stored in the form. It is recalculated from those facts on every change by `quoteBooking()`, and recalculated again on the server before anything is saved.

## Deploying to Vercel

1. Push this folder to GitHub and import it in Vercel.
2. Add `DATABASE_URL`, `SESSION_SECRET` (and, for a test deployment, `SHOW_DEMO_LOGINS` plus the `SEED_*` values) under **Project → Settings → Environment Variables**.
3. Deploy. Run `npm run db:migrate` and `npm run db:seed` once from your machine against the same database.

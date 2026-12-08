# Decisions

The brief asked for a short note wherever I had to make a call. Here they are, most important first.

## Pricing

**1. The app always picks the cheapest set of tickets.**
The cashier only records *who* is coming and *which nights*. The pricing engine (`src/lib/pricing/engine.ts`) then chooses day passes, family passes and all-days passes to give the lowest total. Cashiers can't pick a more expensive combination by mistake, and the total stays right however many times the customer changes their mind. Tests cover the rules one by one, and 500 random groups are checked against a brute-force search.

| Example | Price |
| --- | --- |
| Adult, 3 nights | 3 day passes = $45 |
| Adult, 4 nights | All-days = $60 (same as 4 × $15; see 2) |
| Child, 4 nights | All-days = $30 (cheaper than $32) |
| 2 adults + 2 children, 4 nights | 4 family passes = $160 (cheaper than 4 all-days passes at $180) |
| 2 adults + 2 children, all 5 nights | 4 all-days passes = $180 (cheaper than 5 family passes at $200) |

**2. On a tie, the customer gets the more flexible pass.** When an all-days pass costs the same as the day passes it replaces, the all-days pass wins: same money, and they can come on any night.

**3. Family pass = exactly 2 people aged 12+ and 2 children aged 5–11, all on the same night.**
- Under-5s don't count as one of the two children. They are free anyway, and counting them would make a family pay $40 for what costs $38 on separate passes.
- 12–17 year olds count as adults, because they pay the adult price.
- Bigger families get family passes plus day passes for the extra people (for example, 3 children = family pass + 1 child day pass).
- A family pass only covers one night. On nights when not all four come, the others pay day passes.

**4. Ages.** Under 5 = free, 5–11 = child, 12+ = adult, using the age the cashier types. I ask for an age, not a date of birth: it's quicker at a counter, and the festival lasts days, not months.

**5. Money is stored in whole cents**, so totals never pick up floating-point errors.

**6. The server re-prices every booking.** The browser shows a live total, but the server recalculates it from the raw details with the same engine before saving. A tampered request can't change the amount charged.

## Bookings

**7. The payer is one of the people in the booking, and must be 18+.** There is no separate "payer" form. The cashier adds everyone, then taps **Make payer** on an adult (only people 18+ get the button) and enters that person's phone. If nobody in the group is 18 or older, payment is blocked with a message asking an adult to pay. Changing the payer's age to under 18, or removing them, clears the choice so a new payer must be picked.

**8. Under-5s are still added to the booking** at $0, so their names are on the door list.

**9. Children without an adult get a warning, not a block.** If children under 12 are booked on a night with no one 18+ from the same booking, the cashier sees a warning. They may be meeting family who booked separately, and the cashier at the counter can judge that.

**10. Dandiya sticks are per booking, not per night.** They're a one-time purchase handed out at the door, and the door list shows how many pairs each booking paid for.

**11. Nights that have passed can't be booked**, judged in the temple's time zone (America/Chicago), not the server's. Tonight stays bookable all day. The all-days price stays flat late in the festival, but since the engine always picks the cheapest option, late customers automatically get day passes instead.

**12. At most 20 people per booking** (bigger groups split into two bookings). This keeps receipts readable and guarantees the best-price search is instant.

**13. Booking references look like `GRB-7K3P9Q`.** They leave out 0/O and 1/I/L so they're easy to read out at the door.

## Payment

**14. Dummy QR payment.** "Take payment" saves the booking as *awaiting payment* and shows a QR code. After 5 seconds it is marked *paid* automatically.
- Cancelling at the QR screen marks that booking *cancelled* and returns the cashier to the form with every detail still filled in.
- Marking a booking paid is idempotent (safe to repeat): a double click or a retry can't charge twice or pay a cancelled booking.
- Cancelled and awaiting-payment bookings never appear on the door list or in takings.

## Tickets

**15a. Every paid booking gets a digital ticket.** The confirmation page shows a QR code with Share, Copy link and Download PDF buttons. Scanning the code opens a public ticket page with the status (valid, not paid, or cancelled), who is coming on which nights, sticks to collect, and the total. The PDF has the same details and the same QR code.

**15b. Ticket links are signed, not guessable.** A link looks like `/ticket/GRB-ZH34GV.<signature>`. The signature is made with the server's secret, so changing the reference in a link gives "not found": nobody can browse other families' bookings. No login is needed to open a genuine link. The public page shows only the last 4 digits of the payer's phone and never the email.

**15c. The ticket always shows the live status.** Scanning reads the booking fresh each time, so a cancelled booking shows "not valid for entry" even on an old printout.

## Staff and access

**15. Two separate logins.** Cashiers sign in at `/login`, admins at `/admin/login`. Each role has its own cookie, so one browser can hold both without either sign-out affecting the other. A cashier account can't open the admin panel, and vice versa.

**16. Door volunteers use the admin panel's door list.** It has night-by-night lists grouped by family, one-tap check-in (tap again to undo), search, print and CSV export. A separate "door" role would be the next step if volunteers shouldn't see takings.

**17. Sessions last 12 hours (one festival shift)** and are re-checked against the database on every request. Deactivating a staff member signs them out immediately.

**18. No secrets in code.** The database URL, session secret and first-account passwords live only in `.env.local` (ignored by git) or in Vercel's environment settings. Passwords are hashed with bcrypt.

**19. Test logins on the sign-in pages.** So reviewers can try the app without asking for details, the sign-in pages can show the test admin and cashier logins, with a "Fill in" button. The details come from environment variables, never from the code, and only appear when `SHOW_DEMO_LOGINS=true`. Turn it off before real use.

## Left out on purpose

- **Venue capacity:** the brief doesn't mention a limit. It would go in `FESTIVAL` as a per-night cap, checked when a booking is saved.
- **Refunds and editing paid bookings:** an admin can see everything, but changing a paid booking needs a refund policy first.
- **Login rate limiting:** worth adding before this faces the public internet (for example with Vercel's firewall or a small rate limiter).
- **Emailed confirmations:** the receipt page is print-friendly, and the email address is stored for later.

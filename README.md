# Gatepass — QR Ticketing (Next.js + Supabase)

## Run
1. Create a Supabase project → Authentication → Providers → enable **Google** (add the redirect URL `http://localhost:3000/auth/callback`).
2. Open `supabase/schema.sql`, change `CHANGE_ME@example.com` to the Super Admin email, run it in the SQL Editor.
3. `cp .env.example .env.local` and fill the two values.
4. `npm install && npm run dev` → http://localhost:3000

## Roles
- First login = User. The Super Admin email is the only one that becomes Super Admin (set in `settings`).
- Super Admin promotes Users to Admin from **Users**.

## Security notes
- Every sensitive action is a SQL function that checks the role inside the database; the browser cannot write to tickets/logs/profiles.
- Scans use one atomic UPDATE, so a ticket can be used only once even with simultaneous scans.
- The ticket limit counts existing tickets; deleting one frees a slot.
- Camera scanning needs HTTPS (or localhost).

## Ticket email
Creating a ticket needs the attendee's name, phone and email. The QR code is emailed to them automatically (bilingual message, QR inline + attached as PNG).
1. Create a free account at https://resend.com and make an API key.
2. Put `RESEND_API_KEY` and `EMAIL_FROM` in `.env.local`.
3. Until you verify your own domain in Resend, it only delivers to your own account email. Verify a domain to send to any Gmail address.
4. Already ran the old schema? Run `supabase/migration-001-holder.sql` instead of re-running schema.sql.
If sending fails, the ticket is still created and shows "Failed"; use **Resend email** on that row.

# Mustafa Mobiles

Mobile shop and repair booking site: Next.js 15 (App Router), React 19, TypeScript, Tailwind 3, Prisma 6, PostgreSQL (Neon). Read `CONTEXT.md` for business flows and `DEPLOY.md` for hosting.

## Commands
- `npm run dev`: local site on http://localhost:3000
- `npm run build`: production build
- `npx tsc --noEmit`: type check
- `npm test`: API tests. Needs a running local server, a **test** database, `ADMIN_PASSWORD` and `RAZORPAY_KEY_SECRET` (same value on server and test; any random text)

## Where things are
- `src/app/*`: customer pages. `src/app/admin/*`: admin pages. `src/app/api/*`: API
- `src/lib/auth.ts`: login sessions. `src/lib/validate.ts`: input checks. `src/lib/payment.ts`: payments
- `src/lib/rate-limit.ts`: attempt limits. `src/lib/distance.ts`: 20 KM check
- `src/components/admin/admin.css`: admin buttons, tables, dialogs
- `prisma/schema.prisma`: database tables. `tests/flows.test.mjs`: tests

## Rules
- Every API route: check login or owner, validate input with `validate.ts`, return errors with `apiError`.
- Money and stock changes go inside one `prisma.$transaction`.
- Never trust a price, total or payment status sent by the browser.
- Never guess a customer's UPI ID. Refunds need a UTR.
- Never run `db:push`, `db:seed` or tests against the live database. Schema changes go through `prisma migrate`.
- Never commit `.env` or files in `backups/`.
- UI must work from 320px to 1440px with no sideways scroll or cut-off buttons.
- Run the type check and tests before calling work done.

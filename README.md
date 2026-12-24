# Mustafa Mobiles

Online shop and repair booking site for Mustafa Mobiles, Tiruchirappalli.

## Run locally
```bash
npm install
cp .env.example .env     # fill in the two values; use a test database
npm run db:deploy        # empty database only: creates the tables
npm run dev
```
Demo data for an empty test database: set `ADMIN_PASSWORD` (10+ characters), then `npm run db:seed`.

Admin panel: `/admin/login`

## More
- [CONTEXT.md](CONTEXT.md): how the business flows work
- [DEPLOY.md](DEPLOY.md): deploy, database, backup, rollback
- [CLAUDE.md](CLAUDE.md): rules for working on the code

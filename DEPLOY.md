# Deploy, backup, rollback

## Deploy ku munnadi
1. `npm run backup` (live `DATABASE_URL` set pannittu).
2. `npm test` local la pass aaganum.

## Environment variables (ivlo mattum)
| Name | Enna |
|---|---|
| `DATABASE_URL` | Neon connection string (pooled, host la `-pooler` irukkum) |
| `AUTH_SECRET` | Login secret, 64 random characters |

Secret create: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
`AUTH_SECRET` maathina ellarum logout aaguvanga. Yaarukkum share pannaadheenga.

## Live database connect
1. Neon console > project > **Connect** > **Connection pooling** ON > copy.
2. Pazhaiya data venum na, ippo Vercel use pannura **adhe** database string eduthukonga.
3. Adha Netlify la `DATABASE_URL` ah podunga. Code la podaadheenga.

## Netlify manual deploy
First time (project folder la, PowerShell):
```powershell
npm install -g netlify-cli
netlify login
netlify sites:create
```
1. app.netlify.com > project > **Project configuration > Environment variables** > rendu variables add pannunga.
2. Test deploy: `netlify deploy` (draft link varum; adhulayum live database dhaan, so test order apram cancel pannunga).
3. Login, booking, order, UPI, admin approve check pannunga.
4. Live: `netlify deploy --prod`
5. Ellam work aana apram mattum Vercel project ah niruthunga.

Apram code maathina: `npm test` (test database la), aduthu `netlify deploy --prod`.
Environment variable maathinaalum thirumba deploy pannanum.
Git push pannina deploy aagaadhu; command run pannina mattum dhaan.

## Live admin password
```powershell
$env:DATABASE_URL="live string"; $env:ADMIN_PASSWORD="pudhu password"; node scripts/set-admin-password.mjs
```
Mudinja apram andha terminal ah close pannunga.

## Database maathina (migrations)
- Migration commands ku Neon **direct** string venum (Connection pooling OFF). Terminal la mattum: `$env:DATABASE_URL="direct string"`
- Existing live database ku **oru vaati mattum** (tables already irukku):
  `npx prisma migrate resolve --applied 0_init`
  Adhukku munnadi schema same ah nu check: `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma`
- Schema maathina apram (local test database la): `npx prisma migrate dev --name <enna maathineenga>`
- Live ku: `npm run db:deploy`
- Live database la `db push` run panna koodadhu.

## Backup / restore
- Backup: `npm run backup` (PostgreSQL tools venum; illana `PG_BIN` la folder path kudunga).
- Restore: **pudhu empty database** create panni, `RESTORE_DATABASE_URL` set panni `npm run backup -- restore backups/<file>.dump`.
- Maasam oru vaati restore test pannunga. Dump file la customer data irukku, yaarukkum anuppaadheenga.

## Rollback (deploy la problem na)
1. Netlify > Deploys > munnadi work aana deploy > **Publish deploy**. (Vercel na: Deployments > **Instant Rollback**.)
2. Database migration um problem na: pudhu database la backup restore panni `DATABASE_URL` maathunga. Backup ku apram vandha orders adhula irukkaadhu, so bank statement oda check pannunga.

## Monitoring
Free uptime monitor (eg. UptimeRobot) la `https://<site>/api/health` add pannunga. 200 vandha site um database um work aaguthu; 503 na database pirachanai. Down aana email varum.

## Errors paakka
Host oda function logs la `"level":"error"` nu search pannunga. Ovvoru API request um `"level":"info"` line ah irukkum.

## Tests
Local server + test database mattum: `ADMIN_PASSWORD=... RAZORPAY_KEY_SECRET=... npm test`
Live site ku against run aagaadhu.

## Oru vaati: guess panna UPI ID clear

Pazhaiya code, customer UPI ID kudukkalana `phone@upi` nu guess panni save pannuchu. Refund thappana aaluku pogaama irukka, backup eduthutu live DB la oru vaati run pannunga:

```sql
UPDATE "ServiceBooking" SET "customerUpiId" = NULL WHERE "customerUpiId" ~ '^[0-9]{10,12}@upi$';
UPDATE "Payment" SET "customerUpiId" = NULL WHERE "customerUpiId" ~ '^[0-9]{10,12}@upi$';
UPDATE "Refund" SET "customerUpiId" = NULL WHERE status = 'PENDING' AND "customerUpiId" ~ '^[0-9]{10,12}@upi$';
```

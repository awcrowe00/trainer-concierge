# Trainer Concierge

Turns a personal trainer's workout spreadsheet into monthly progress texts for clients.

```
CSV -> parse-workouts -> monthly-report -> message + chart -> preview
         (row errors)                       (comparison)
```

## Run it

Needs Node 22.

Sign-in needs a Google OAuth client:

1. Copy `.env.example` to `.env.local`.
2. In the [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create a project and an
   OAuth client ID of type "Web application".
3. Add this authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
4. While the Google app is in testing, add each person who signs in as a test user.
5. Fill in `.env.local`. For `BETTER_AUTH_SECRET`, run `openssl rand -base64 32`.

```
npm install
npm run dev        # http://localhost:3000
npm test
npm run db:check   # applies migrations to an in-memory Postgres
```

## Status

- [x] CSV parsing, monthly totals, chart and message preview, using made-up data
- [x] Postgres schema and migrations, with a local database (PGlite) holding the sample data
- [x] `pickComparison` in `src/domain/comparison.ts`
- [x] Upload preview: what a new spreadsheet would add and replace
- [x] Save confirmed uploads to the database
- [x] Sign in with Google; each trainer sees only their own clients
- [ ] Email assistant: classify and draft replies for approval
- [ ] Calendar booking
- [ ] Real SMS

Design choices and trade-offs: [docs/decisions.md](docs/decisions.md)

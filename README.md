# Trainer Concierge

Turns a personal trainer's workout spreadsheet into monthly progress texts for clients.

```
CSV -> parse-workouts -> monthly-report -> message + chart -> preview
         (row errors)                       (comparison)
```

## Run it

Needs Node 22.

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
- [ ] Email assistant: classify and draft replies for approval
- [ ] Calendar booking
- [ ] Real SMS

Design choices and trade-offs: [docs/decisions.md](docs/decisions.md)

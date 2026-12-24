# Design decisions

| Decision | Why | Cost |
|---|---|---|
| Core logic is plain functions in `src/domain` | Tested without a database, browser or network | Data has to be mapped in and out |
| Bad rows are reported and good rows kept | One typo shouldn't block a month of reports | The trainer must notice the list, or totals run low |
| Workout dates are calendar days, not timestamps | A 9pm workout on the 30th must not move to next month | No time of day |
| Weight and unit are stored as entered | Conversions can be fixed later without losing the original | Every total has to convert |
| Unique constraints on imports and reports | The database stops duplicates even when two requests race | Code has to handle the conflict |
| Consent is stored as a timestamp | Proves when a client agreed; empty means never text | Trainers must collect it |

## Open: re-uploading an edited spreadsheet

The content hash stops an identical file being imported twice. If the trainer fixes one
typo and uploads again, the hash differs and every other row would count twice.

- **A. Replace:** a new upload replaces that trainer's rows for the dates it covers.
- **B. Match rows:** derive a key from date, client, exercise and order, then upsert.
- **C. Sync:** treat the live spreadsheet as the source of truth and re-read it.

Decision:
Why:

## 12/24/16
| Decision | Why | Cost |
|---|---|---|
| We have to use npm  ci to set up the project| My tests passed locally but failed in CI, because the lockfile was missing Linux dependencies | We need to use a larger package-lock.json file
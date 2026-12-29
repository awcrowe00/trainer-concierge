# Design decisions

| Decision | Why | Cost |
|---|---|---|
| Core logic is plain functions in `src/domain` | Tested without a database, browser or network | Data has to be mapped in and out |
| Bad rows are reported and good rows kept | One typo shouldn't block a month of reports | The trainer must notice the list, or totals run low |
| Workout dates are calendar days, not timestamps | A 9pm workout on the 30th must not move to next month | No time of day |
| Weight and unit are stored as entered | Conversions can be fixed later without losing the original | Every total has to convert |
| Unique constraint on reports: one per client per month | The database stops duplicates even when two requests race | Code has to handle the conflict |
| Consent is stored as a timestamp | Proves when a client agreed; empty means never text | Trainers must collect it |

## 12/24/16
| Decision | Why | Cost |
|---|---|---|
| We have to use npm  ci to set up the project| My tests passed locally but failed in CI, because the lockfile was missing Linux dependencies | We need to use a larger package-lock.json file

## Decided: re-uploading an edited spreadsheet

The content hash stops an identical file being imported twice. If the trainer fixes one
typo and uploads again, the hash differs and every other row would count twice.

- **A. Replace:** a new upload replaces that trainer's rows for the dates it covers.
- **B. Match rows:** derive a key from date, client, exercise and order, then upsert.
- **C. Sync:** treat the live spreadsheet as the source of truth and re-read it.

| Decision | Why | Cost |
|---|---|---|
| A. Replace rows only for clients in the file, within the dates the file covers. Do it in one transaction, after the trainer confirms a preview. | Matching rows breaks when the trainer corrects a field used in the key. Limiting it to clients in the file means a partial upload can't delete anyone else's history. Correcting a client's name leaves the old name behind, so the preview must list clients who have workouts in those dates but aren't in the file. | If a row that used to be valid now has a typo, its old version is deleted and nothing replaces it, so the total runs low. The trainer should see the errors before confirming - so that's kind of time consuming for the trainer

## Decided: uploading the same file twice

A trainer uploads version 1, then version 2, then realizes version 1 was right and uploads
it again. The unique content hash would have rejected that last upload.

| Decision | Why | Cost |
|---|---|---|
| Allow it. The content hash and its unique constraint are removed. | Uploads replace rows, so a repeat can't double a total. The latest upload is assumed to be correct. | Two uploads at the same moment could still both add rows, so saving must handle one upload per trainer at a time. |

## Decided: confirming an out-of-date preview

Saved workouts can change between the preview and the confirm, for example in another tab.

| Decision | Why | Cost |
|---|---|---|
| Save only if a fingerprint of the exact rows still matches the preview. Otherwise save nothing and show a new preview. | The trainer should never delete rows they weren't shown. Comparing counts would miss rows that were swapped. | The file is sent twice, and the trainer may occasionally have to confirm again. |

## Decided: how trainers sign in

| Decision | Why | Cost |
|---|---|---|
| Sign in with Google, using Better Auth | No passwords to store or reset, and email and calendar features will need a Google account anyway | Every trainer needs a Google account |
| Sessions are saved in the database | A session can be ended from the server | Every page load checks the database |
| A new Google account gets its own empty trainer | Nobody sees another trainer's clients by default | Anyone Google lets through can create an account, so decide who is allowed before launch |

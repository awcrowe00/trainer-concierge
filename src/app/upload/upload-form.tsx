"use client";

import Link from "next/link";
import { useActionState } from "react";
import { type Preview, confirmUpload, previewUpload } from "./actions";

// Next.js rejects requests over 1 MB, so stop larger files here with a clear message.
const MAX_BYTES = 900_000;

// The file is kept with its preview, so Confirm sends the same file the trainer previewed.
type State = { error: string } | { preview: Preview; file: File; outOfDate: boolean } | { savedRows: number } | null;

async function submit(previous: State, formData: FormData): Promise<State> {
  try {
    if (formData.get("intent") === "confirm" && previous && "preview" in previous) {
      const { file, preview } = previous;
      const approval = new FormData();
      approval.set("file", file);
      approval.set("fingerprint", preview.fingerprint);
      const result = await confirmUpload(approval);
      return "preview" in result ? { ...result, file, outOfDate: true } : result;
    }

    const file = formData.get("file");
    if (!(file instanceof File)) return { error: "Choose a CSV file." };
    if (file.size > MAX_BYTES) return { error: "That file is too large. The limit is 900 KB." };
    const result = await previewUpload(formData);
    return "preview" in result ? { ...result, file, outOfDate: false } : result;
  } catch {
    return { error: "Something went wrong. Please choose the file and preview it again." };
  }
}

export function UploadForm() {
  const [state, formAction, pending] = useActionState(submit, null);
  return (
    <>
      <form action={formAction} className="upload">
        <label htmlFor="file">Workout spreadsheet (CSV)</label>
        <input id="file" name="file" type="file" accept=".csv,text/csv" required />
        <button disabled={pending}>{pending ? "Working…" : "Preview changes"}</button>
      </form>
      <div aria-live="polite">
        {state && "error" in state && <p>{state.error}</p>}
        {state && "savedRows" in state && (
          <p>
            Saved {state.savedRows.toLocaleString("en-US")} {state.savedRows === 1 ? "workout row" : "workout rows"}.{" "}
            <Link href="/">See the reports</Link>
          </p>
        )}
        {state && "preview" in state && (
          <>
            {state.outOfDate && (
              <p className="notice">
                Nothing was saved. Your saved workouts changed since this preview, so please check it again.
              </p>
            )}
            <PreviewResult preview={state.preview} />
            {state.preview.clients.length > 0 && (
              <form action={formAction} className="upload">
                <button name="intent" value="confirm" disabled={pending}>
                  {pending ? "Working…" : "Confirm and save"}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </>
  );
}

function PreviewResult({ preview: p }: { preview: Preview }) {
  return (
    <div className="preview">
      <section>
        <h2>{p.fileName}</h2>
        {p.clients.length === 0 ? (
          <p>No valid workouts in this file, so nothing would change.</p>
        ) : (
          <>
            <p>
              Covers {p.from} to {p.to}. Saved workouts in those dates would be replaced for these clients:
            </p>
            <table>
              <thead>
                <tr>
                  <th scope="col">Client</th>
                  <th scope="col">Rows removed</th>
                  <th scope="col">Rows added</th>
                </tr>
              </thead>
              <tbody>
                {p.clients.map((c) => (
                  <tr key={c.name}>
                    <th scope="row">{c.name}</th>
                    <td>{c.removed}</td>
                    <td>{c.added}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
      {p.errors.length > 0 && (
        <section>
          <h2>Spreadsheet rows to fix</h2>
          <p>These rows would be left out, so totals could run low. Fix them and choose the file again.</p>
          <ul>
            {p.errors.map((e) => (
              <li key={e.sourceRow}>
                Row {e.sourceRow}: {e.message}
              </li>
            ))}
          </ul>
        </section>
      )}
      {p.missingClients.length > 0 && (
        <section>
          <h2>Not in this file</h2>
          <p>These clients have saved workouts in those dates, which would be kept. Check for a changed name.</p>
          <ul>
            {p.missingClients.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </section>
      )}
      <p className="hint">Nothing from this file has been saved yet.</p>
    </div>
  );
}

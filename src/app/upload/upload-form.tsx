"use client";

import { useActionState } from "react";
import { type Preview, type PreviewState, previewUpload } from "./actions";

// Next.js rejects requests over 1 MB, so stop larger files here with a clear message.
const MAX_BYTES = 900_000;

async function submit(_previous: PreviewState, formData: FormData): Promise<PreviewState> {
  const file = formData.get("file");
  if (file instanceof File && file.size > MAX_BYTES) return { error: "That file is too large. The limit is 900 KB." };
  try {
    return await previewUpload(formData);
  } catch {
    return { error: "Something went wrong reading that file. Please try again." };
  }
}

export function UploadForm() {
  const [state, formAction, pending] = useActionState(submit, null);
  return (
    <>
      <form action={formAction} className="upload">
        <label htmlFor="file">Workout spreadsheet (CSV)</label>
        <input id="file" name="file" type="file" accept=".csv,text/csv" required />
        <button disabled={pending}>{pending ? "Checking…" : "Preview changes"}</button>
      </form>
      <div aria-live="polite">
        {state && "error" in state && <p>{state.error}</p>}
        {state && "preview" in state && <PreviewResult preview={state.preview} />}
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
      <p className="hint">Preview only. Nothing has been saved.</p>
    </div>
  );
}

import { readFile } from "node:fs/promises";
import path from "node:path";
import Link from "next/link";
import { Suspense } from "react";
import { pickComparison } from "@/domain/comparison";
import { buildMessage, monthName } from "@/domain/message";
import { buildMonthlyReport } from "@/domain/monthly-report";
import { parseWorkouts } from "@/domain/parse-workouts";
import { VolumeChart } from "./volume-chart";

type Props = { searchParams: Promise<{ client?: string }> };

export default function Page({ searchParams }: Props) {
  return (
    <Suspense fallback={<main>Loading reports…</main>}>
      <Reports searchParams={searchParams} />
    </Suspense>
  );
}

async function Reports({ searchParams }: Props) {
  // Next milestone: read this from Postgres after an upload instead of from the sample file.
  const csv = await readFile(path.join(process.cwd(), "data/sample-workouts.csv"), "utf8");
  const { entries, errors } = parseWorkouts(csv);
  const clients = [...new Set(entries.map((e) => e.client))].sort();
  const month = entries.map((e) => e.date.slice(0, 7)).sort().at(-1);
  if (!month) return <main>No valid workouts in the spreadsheet.</main>;

  const requested = (await searchParams).client;
  const client = clients.find((c) => c === requested) ?? clients[0];
  const report = buildMonthlyReport(entries, client, month);
  const message = buildMessage(report, pickComparison(report.totalLb));

  return (
    <main>
      <h1>{monthName(month)} progress reports</h1>
      <nav aria-label="Clients">
        {clients.map((c) => (
          <Link key={c} href={`/?client=${encodeURIComponent(c)}`} aria-current={c === client ? "page" : undefined}>
            {c}
          </Link>
        ))}
      </nav>
      <div className="columns">
        <section aria-label="Text message preview" className="phone">
          <p className="hint">Preview. Nothing is sent.</p>
          <div className="bubble">
            <VolumeChart history={report.history} />
          </div>
          <p className="bubble">{message}</p>
        </section>
        <section>
          <h2>For the trainer</h2>
          <dl>
            <dt>Total</dt>
            <dd>{report.totalLb.toLocaleString("en-US")} lb</dd>
            <dt>Change from last month</dt>
            <dd>{report.changePct === null ? "No earlier data" : `${report.changePct > 0 ? "+" : ""}${report.changePct}%`}</dd>
            <dt>Training days</dt>
            <dd>{report.trainingDays}</dd>
            <dt>Bodyweight reps</dt>
            <dd>{report.bodyweightReps}</dd>
          </dl>
          {errors.length > 0 && (
            <>
              <h2>Spreadsheet rows to fix</h2>
              <ul>
                {errors.map((e) => (
                  <li key={e.sourceRow}>
                    Row {e.sourceRow}: {e.message}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

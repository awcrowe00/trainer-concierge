import Link from "next/link";
import { Suspense } from "react";
import { loadWorkouts } from "@/db/workouts";
import { pickComparison } from "@/domain/comparison";
import { buildMessage, monthName } from "@/domain/message";
import { buildMonthlyReport } from "@/domain/monthly-report";
import { AccountBar } from "./account-bar";
import { requireTrainer } from "./session";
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
  const { db, trainerId, email } = await requireTrainer();
  const entries = await loadWorkouts(db, trainerId);
  const clients = [...new Set(entries.map((e) => e.client))].sort();
  const month = entries.map((e) => e.date.slice(0, 7)).sort().at(-1);
  if (!month) {
    return (
      <main>
        <AccountBar email={email} />
        <h1>No saved workouts yet</h1>
        <p>
          <Link href="/upload">Upload a spreadsheet</Link>
        </p>
      </main>
    );
  }

  const requested = (await searchParams).client;
  const client = clients.find((c) => c === requested) ?? clients[0];
  const report = buildMonthlyReport(entries, client, month);
  const message = buildMessage(report, pickComparison(report.totalLb));

  return (
    <main>
      <AccountBar email={email} />
      <h1>{monthName(month)} progress reports</h1>
      <p>
        <Link href="/upload">Upload a spreadsheet</Link>
      </p>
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
        </section>
      </div>
    </main>
  );
}

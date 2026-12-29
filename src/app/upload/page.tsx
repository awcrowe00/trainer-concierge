import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountBar } from "../account-bar";
import { requireTrainer } from "../session";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "Upload a spreadsheet | Trainer Concierge" };

export default function UploadPage() {
  return (
    <Suspense fallback={<main>Loading…</main>}>
      <Upload />
    </Suspense>
  );
}

async function Upload() {
  const { email } = await requireTrainer();
  return (
    <main>
      <AccountBar email={email} />
      <h1>Upload a spreadsheet</h1>
      <p>
        <Link href="/">Back to reports</Link>
      </p>
      <UploadForm />
    </main>
  );
}

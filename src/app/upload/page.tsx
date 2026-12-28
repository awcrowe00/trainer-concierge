import type { Metadata } from "next";
import Link from "next/link";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "Upload a spreadsheet | Trainer Concierge" };

export default function UploadPage() {
  return (
    <main>
      <h1>Upload a spreadsheet</h1>
      <p>
        <Link href="/">Back to reports</Link>
      </p>
      <UploadForm />
    </main>
  );
}

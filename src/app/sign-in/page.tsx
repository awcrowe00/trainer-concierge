import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { missingSettings } from "@/auth/auth";
import { findTrainer } from "../session";
import { signInWithGoogle } from "./actions";

export const metadata: Metadata = { title: "Sign in | Trainer Concierge" };

type Props = { searchParams: Promise<{ error?: string }> };

export default function SignInPage({ searchParams }: Props) {
  return (
    <main>
      <h1>Trainer Concierge</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <SignIn searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SignIn({ searchParams }: Props) {
  const { error } = await searchParams;
  if (await findTrainer()) redirect("/");

  const missing = missingSettings();
  if (missing.length > 0) {
    return <p>Sign-in isn&apos;t set up yet. Add these to .env.local (see the README): {missing.join(", ")}</p>;
  }
  return (
    <form action={signInWithGoogle} className="upload">
      {error && <p className="notice">Sign-in didn&apos;t finish. Please try again.</p>}
      <p>Sign in to see your clients and upload workouts.</p>
      <button>Sign in with Google</button>
    </form>
  );
}

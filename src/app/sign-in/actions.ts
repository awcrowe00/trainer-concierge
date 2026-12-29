"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/auth/auth";

export async function signInWithGoogle() {
  const auth = await getAuth();
  const { url } = await auth.api.signInSocial({
    body: { provider: "google", callbackURL: "/", errorCallbackURL: "/sign-in" },
    headers: await headers(),
  });
  if (!url) throw new Error("Google sign-in didn't return an address.");
  redirect(url);
}

export async function signOut() {
  const auth = await getAuth();
  await auth.api.signOut({ headers: await headers() });
  redirect("/sign-in");
}

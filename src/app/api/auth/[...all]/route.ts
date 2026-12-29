import { getAuth } from "@/auth/auth";

// Better Auth handles everything under /api/auth, including the return trip from Google.
async function handler(request: Request) {
  return (await getAuth()).handler(request);
}

export { handler as GET, handler as POST };

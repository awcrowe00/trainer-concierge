import { signOut } from "./sign-in/actions";

export function AccountBar({ email }: { email: string }) {
  return (
    <form action={signOut} className="account">
      <span>{email}</span>
      <button>Sign out</button>
    </form>
  );
}

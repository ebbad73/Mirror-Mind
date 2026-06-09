import Link from "next/link";
import { AuthForm } from "@/components/auth/AuthForm";

export default function LoginPage() {
  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_420px] lg:px-8">
      <div className="premium-surface rounded-md border border-white/10 bg-white/[0.035] p-6">
        <p className="text-sm uppercase text-cyan-100">Account</p>
        <h1 className="mt-2 text-3xl font-semibold">Return to your reasoning OS</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Sign in to keep sessions scoped to your personal workspace, classroom,
          or debate club.
        </p>
        <p className="mt-6 text-sm text-muted-foreground">
          New here?{" "}
          <Link href="/register" className="font-medium text-cyan-100">
            Create an account
          </Link>
        </p>
      </div>
      <AuthForm mode="login" />
    </div>
  );
}

import Link from "next/link";
import { BrainCircuit, LayoutDashboard, PlusCircle, Users } from "lucide-react";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils/cn";

export async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-background/72 shadow-[0_18px_70px_rgba(0,0,0,0.24)] backdrop-blur-2xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-3 font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-cyan-200"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-md border border-cyan-300/35 bg-cyan-300/10 shadow-[0_0_38px_rgba(34,211,238,0.16)] transition group-hover:border-cyan-200/65 group-hover:bg-cyan-300/16">
            <BrainCircuit className="h-5 w-5 text-cyan-200" />
          </span>
          <span className="min-w-0 leading-none">
            MirrorMind
            <span className="block text-[10px] font-medium text-muted-foreground">
              Reasoning OS
            </span>
          </span>
        </Link>
        <nav className="hidden items-center rounded-md border border-white/10 bg-white/[0.045] p-1 text-sm text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] md:flex">
          <Link
            href="/dashboard"
            className="rounded-sm px-3 py-1.5 transition hover:bg-white/[0.075] hover:text-foreground"
          >
            Dashboard
          </Link>
          <Link
            href="/about"
            className="rounded-sm px-3 py-1.5 transition hover:bg-white/[0.075] hover:text-foreground"
          >
            Method
          </Link>
          {user && (
            <Link
              href="/workspaces"
              className="rounded-sm px-3 py-1.5 transition hover:bg-white/[0.075] hover:text-foreground"
            >
              Workspaces
            </Link>
          )}
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {user ? (
            <Link
              href="/workspaces"
              aria-label="Open workspaces"
              className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
            >
              <Users className="h-4 w-4" />
            </Link>
          ) : (
            <Link href="/login" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
              Sign in
            </Link>
          )}
          <Link
            href="/dashboard"
            aria-label="Open dashboard"
            className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
          >
            <LayoutDashboard className="h-4 w-4" />
          </Link>
          <Link
            href="/new"
            aria-label="Start a new reflection session"
            className={cn(buttonVariants(), "h-10 w-10 shrink-0 px-0 sm:w-auto sm:px-4")}
          >
            <PlusCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Start Reflecting</span>
          </Link>
          {user ? (
            <LogoutButton />
          ) : (
            <Link
              href="/register"
              className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
            >
              Join
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

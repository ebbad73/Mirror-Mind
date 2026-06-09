import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { WorkspaceManager } from "@/components/workspaces/WorkspaceManager";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export const dynamic = "force-dynamic";

export default async function WorkspacesPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="premium-surface rounded-md border border-white/10 bg-white/[0.035] p-6">
          <p className="text-sm uppercase text-cyan-100">Workspaces</p>
          <h1 className="mt-2 text-3xl font-semibold">Sign in to collaborate</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Classroom and debate-club spaces are available after authentication.
          </p>
          <Link href="/login" className={cn(buttonVariants(), "mt-5")}>
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    include: {
      workspace: {
        include: {
          _count: { select: { sessions: true, members: true } }
        }
      }
    }
  });

  const workspaces = memberships.map((membership) => ({
    id: membership.workspace.id,
    name: membership.workspace.name,
    description: membership.workspace.description,
    type: membership.workspace.type,
    role: membership.role,
    sessions: membership.workspace._count.sessions,
    members: membership.workspace._count.members
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 premium-surface rounded-md border border-white/10 bg-white/[0.035] p-6">
        <p className="text-sm uppercase text-cyan-100">Collaboration</p>
        <h1 className="mt-2 text-3xl font-semibold">Workspaces</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Organize reasoning sessions for private study, classroom discussion,
          or debate-club preparation.
        </p>
      </div>
      <WorkspaceManager initialWorkspaces={workspaces} />
    </div>
  );
}

import { ensurePersonalWorkspace, getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { NewSessionForm } from "@/components/session/NewSessionForm";
import { SafetyNotice } from "@/components/session/SafetyNotice";

export default async function NewSessionPage() {
  const user = await getCurrentUser();
  if (user) await ensurePersonalWorkspace(user.id, user.name);
  const workspaces = user
    ? await prisma.workspaceMember.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "asc" },
        select: {
          workspace: {
            select: { id: true, name: true, type: true }
          }
        }
      })
    : [];

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_360px] lg:px-8">
      <div className="min-w-0">
        <div className="premium-surface min-w-0 rounded-md border border-white/10 bg-white/[0.035] p-5 sm:p-6">
          <p className="text-sm uppercase text-cyan-100">New analysis</p>
          <h1 className="mt-2 max-w-full text-wrap text-3xl font-semibold leading-tight">
            Create a reflection session
          </h1>
          <p className="mt-3 max-w-2xl text-wrap text-sm leading-6 text-muted-foreground">
            Enter the strongest honest version of what you currently think. The
            analysis works best when you include context, reasons, and uncertainty.
          </p>
        </div>
        <div className="mt-6">
          <NewSessionForm workspaces={workspaces.map((item) => item.workspace)} />
        </div>
      </div>
      <aside className="space-y-4">
        <SafetyNotice />
        <div className="rounded-md border border-white/10 bg-white/[0.04] p-4 text-sm leading-6 text-muted-foreground">
          Political mode analyzes reasoning structure without persuading toward
          a side. Relationship mode focuses on communication and assumptions,
          not diagnosis.
        </div>
      </aside>
    </div>
  );
}

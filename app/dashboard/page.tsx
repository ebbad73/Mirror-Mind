import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { hydrateAnalysis } from "@/lib/analysis/analysis-enricher";
import { getCurrentUser, memberWorkspaceIds } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { DashboardClient } from "@/components/session/DashboardClient";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const workspaceIds = memberWorkspaceIds(user);
  const sessions = await prisma.session.findMany({
    where: user
      ? {
          OR: [
            { userId: user.id },
            { workspaceId: { in: workspaceIds } },
            { userId: null, workspaceId: null }
          ]
        }
      : { userId: null, workspaceId: null },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      mode: true,
      analysisJson: true,
      clarityScore: true,
      evidenceScore: true,
      empathyScore: true,
      biasAwarenessScore: true,
      counterargumentHandlingScore: true,
      empathyUnlocked: true,
      revisionNumber: true,
      parentSessionId: true,
      workspace: { select: { name: true, type: true } },
      createdAt: true
    }
  });

  const normalizedSessions = sessions.map((session) => {
    try {
      const { analysisJson, ...summary } = session;
      const analysis = hydrateAnalysis(JSON.parse(analysisJson));
      return {
        ...summary,
        clarityScore: analysis.scores.clarity,
        evidenceScore: analysis.scores.evidence,
        empathyScore: analysis.scores.empathy,
        biasAwarenessScore: analysis.scores.biasAwareness,
        counterargumentHandlingScore: analysis.scores.counterargumentHandling,
        tags: [
          analysis.evidenceTriangulation?.overallSupportLabel?.replaceAll("_", " "),
          analysis.mode === "rubric" ? "rubric" : undefined,
          summary.workspace?.name,
          analysis.languageProfile?.detectedInputLanguage !== "english"
            ? analysis.languageProfile?.detectedInputLanguage?.replaceAll("_", " ")
            : undefined,
          summary.revisionNumber > 0 ? `revision ${summary.revisionNumber}` : undefined
        ].filter((tag): tag is string => Boolean(tag))
      };
    } catch {
      return {
        id: session.id,
        title: session.title,
        mode: session.mode,
        clarityScore: session.clarityScore,
        evidenceScore: session.evidenceScore,
        empathyScore: session.empathyScore,
        biasAwarenessScore: session.biasAwarenessScore,
        counterargumentHandlingScore: session.counterargumentHandlingScore,
        empathyUnlocked: session.empathyUnlocked,
        revisionNumber: session.revisionNumber,
          parentSessionId: session.parentSessionId,
          workspace: session.workspace,
          createdAt: session.createdAt
        };
    }
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 premium-surface rounded-md border border-white/10 bg-white/[0.035] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm uppercase text-cyan-100">Session archive</p>
          <h1 className="mt-2 text-3xl font-semibold">Dashboard</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Reopen previous analyses, compare scores, and revisit unfinished
            empathy work.
          </p>
        </div>
        <Link href="/new" className={cn(buttonVariants())}>
          <PlusCircle className="h-4 w-4" />
          Create new session
        </Link>
        </div>
      </div>
      <DashboardClient
        initialSessions={normalizedSessions.map((session) => ({
          ...session,
          createdAt: session.createdAt.toISOString()
        }))}
      />
    </div>
  );
}

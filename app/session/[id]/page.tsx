import { notFound } from "next/navigation";
import { hydrateAnalysis } from "@/lib/analysis/analysis-enricher";
import { getCurrentUser, memberWorkspaceIds } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { SessionAnalysis } from "@/components/session/SessionAnalysis";

export const dynamic = "force-dynamic";

type Params = {
  params: Promise<{ id: string }>;
};

export default async function SessionPage({ params }: Params) {
  const { id } = await params;
  const session = await prisma.session.findUnique({ where: { id } });

  if (!session) notFound();
  const user = await getCurrentUser();
  const workspaceIds = memberWorkspaceIds(user);
  const canAccess =
    !session.userId && !session.workspaceId
      ? true
      : Boolean(
          user &&
            (session.userId === user.id ||
              (session.workspaceId && workspaceIds.includes(session.workspaceId)))
        );
  if (!canAccess) notFound();

  const revisionRootId = session.parentSessionId ?? session.id;
  const childRevisions = await prisma.session.findMany({
    where: { parentSessionId: revisionRootId },
    orderBy: { revisionNumber: "asc" },
    select: {
      id: true,
      title: true,
      revisionNumber: true,
      revisionSummaryJson: true,
      createdAt: true
    }
  });
  const savedAnalysis = JSON.parse(session.analysisJson);
  const savedCitations = session.citationReportJson
    ? JSON.parse(session.citationReportJson)
    : savedAnalysis.citations;
  const revisionSummary = session.revisionSummaryJson
    ? JSON.parse(session.revisionSummaryJson)
    : savedAnalysis.revisionSummary;
  const analysis = hydrateAnalysis(
    {
      ...savedAnalysis,
      citations: savedCitations,
      revisionSummary
    },
    {
      originalText: session.originalInput,
      citations: savedCitations,
      revisionSummary,
      empathyUnlocked: session.empathyUnlocked
    }
  );
  const revisionTimeline = childRevisions.map((revision) => ({
    id: revision.id,
    title: revision.title,
    revisionNumber: revision.revisionNumber,
    createdAt: revision.createdAt.toISOString(),
    revisionSummary: revision.revisionSummaryJson
      ? JSON.parse(revision.revisionSummaryJson)
      : null
  }));

  return (
    <SessionAnalysis
      sessionId={session.id}
      originalInput={session.originalInput}
      initialUnlocked={session.empathyUnlocked}
      analysis={analysis}
      revisionTimeline={revisionTimeline}
    />
  );
}

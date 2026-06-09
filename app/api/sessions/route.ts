import { NextResponse } from "next/server";
import { hydrateAnalysis } from "@/lib/analysis/analysis-enricher";
import { getCurrentUser, memberWorkspaceIds } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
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

  return NextResponse.json({
    sessions: sessions.map((session) => {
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
            analysis.languageProfile?.detectedInputLanguage !== "english"
              ? analysis.languageProfile?.detectedInputLanguage?.replaceAll("_", " ")
              : undefined,
            summary.revisionNumber > 0 ? `revision ${summary.revisionNumber}` : undefined
          ].filter(Boolean)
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
          createdAt: session.createdAt
        };
      }
    })
  });
}

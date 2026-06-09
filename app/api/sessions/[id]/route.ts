import { NextResponse } from "next/server";
import { hydrateAnalysis } from "@/lib/analysis/analysis-enricher";
import { getCurrentUser, memberWorkspaceIds } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type Params = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const session = await prisma.session.findUnique({
    where: { id },
    include: {
      steelmanAttempts: {
        orderBy: { createdAt: "desc" }
      }
    }
  });

  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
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
  if (!canAccess) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
  const savedAnalysis = JSON.parse(session.analysisJson);
  const savedCitations = session.citationReportJson
    ? JSON.parse(session.citationReportJson)
    : savedAnalysis.citations;
  const revisionSummary = session.revisionSummaryJson
    ? JSON.parse(session.revisionSummaryJson)
    : savedAnalysis.revisionSummary;

  return NextResponse.json({
    session: {
      ...session,
      analysisJson: hydrateAnalysis(
        { ...savedAnalysis, citations: savedCitations, revisionSummary },
        {
          originalText: session.originalInput,
          citations: savedCitations,
          revisionSummary,
          empathyUnlocked: session.empathyUnlocked
        }
      ),
      citationReportJson: savedCitations ?? null,
      finalReportJson: session.finalReportJson
        ? JSON.parse(session.finalReportJson)
        : null,
      revisionSummaryJson: revisionSummary ?? null,
      rubricJson: session.rubricJson ? JSON.parse(session.rubricJson) : null,
      languageProfileJson: session.languageProfileJson
        ? JSON.parse(session.languageProfileJson)
        : null,
      steelmanAttempts: session.steelmanAttempts.map((attempt) => ({
        ...attempt,
        evaluationJson: JSON.parse(attempt.evaluationJson)
      }))
    }
  });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;

  try {
    const user = await getCurrentUser();
    const session = await prisma.session.findUnique({
      where: { id },
      select: { userId: true, workspaceId: true }
    });
    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }
    const workspaceIds = memberWorkspaceIds(user);
    const canDelete =
      !session.userId && !session.workspaceId
        ? true
        : Boolean(
            user &&
              (session.userId === user.id ||
                (session.workspaceId && workspaceIds.includes(session.workspaceId)))
          );
    if (!canDelete) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }
    await prisma.session.updateMany({
      where: { parentSessionId: id },
      data: { parentSessionId: null }
    });
    await prisma.session.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
}

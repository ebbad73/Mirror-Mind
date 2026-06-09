import { NextResponse } from "next/server";
import { analyzeArgument } from "@/lib/ai/analysis";
import {
  buildRevisionSummary,
  enrichAnalysis,
  hydrateAnalysis
} from "@/lib/analysis/analysis-enricher";
import { getCurrentUser, memberWorkspaceIds } from "@/lib/auth/session";
import { lookupCitations, unavailableCitationReport } from "@/lib/citations/lookup";
import { prisma } from "@/lib/db/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { analyzeRequestSchema } from "@/lib/validation/schemas";

type Params = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, { params }: Params) {
  try {
    const limit = await rateLimit(request, "revision", {
      limit: Number(process.env.ANALYZE_RATE_LIMIT ?? 12),
      windowMs: 60 * 60 * 1000
    });
    if (limit.limited) {
      return NextResponse.json(
        { error: "Too many revisions. Please wait before trying again." },
        { status: 429 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const input = analyzeRequestSchema.parse(body);
    const user = await getCurrentUser();
    const parentSession = await prisma.session.findUnique({ where: { id } });

    if (!parentSession) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }
    const workspaceIds = memberWorkspaceIds(user);
    const canAccess =
      !parentSession.userId && !parentSession.workspaceId
        ? true
        : Boolean(
            user &&
              (parentSession.userId === user.id ||
                (parentSession.workspaceId &&
                  workspaceIds.includes(parentSession.workspaceId)))
          );
    if (!canAccess) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const parentAnalysis = hydrateAnalysis(JSON.parse(parentSession.analysisJson), {
      originalText: parentSession.originalInput,
      empathyUnlocked: parentSession.empathyUnlocked
    });
    const rawAnalysis = await analyzeArgument(input);
    const citationReadyAnalysis = enrichAnalysis(rawAnalysis, { input });
    const citations =
      process.env.CITATION_LOOKUP_ENABLED === "false"
        ? unavailableCitationReport("Citation lookup is disabled for this environment.")
        : await lookupCitations(citationReadyAnalysis).catch((error) =>
            unavailableCitationReport(
              error instanceof Error
                ? error.message
                : "Citation lookup failed before sources could be retrieved."
            )
          );
    let analysis = enrichAnalysis(
      { ...citationReadyAnalysis, citations },
      { input, citations, rubricCriteria: input.rubricCriteria }
    );
    const revisionRootId = parentSession.parentSessionId ?? parentSession.id;
    const latestRevision = await prisma.session.aggregate({
      where: { parentSessionId: revisionRootId },
      _max: { revisionNumber: true }
    });
    const revisionNumber = (latestRevision._max.revisionNumber ?? 0) + 1;

    const created = await prisma.session.create({
      data: {
        title: analysis.title,
        mode: input.mode,
        originalInput: input.text,
        userId: user?.id ?? parentSession.userId,
        workspaceId: parentSession.workspaceId,
        parentSessionId: revisionRootId,
        revisionNumber,
        analysisJson: JSON.stringify(analysis),
        citationReportJson: JSON.stringify(citations),
        citationStatus: citations.status,
        rubricJson: input.rubricCriteria
          ? JSON.stringify(input.rubricCriteria)
          : parentSession.rubricJson,
        languageProfileJson: JSON.stringify(analysis.languageProfile),
        clarityScore: analysis.scores.clarity,
        evidenceScore: analysis.scores.evidence,
        empathyScore: analysis.scores.empathy,
        biasAwarenessScore: analysis.scores.biasAwareness,
        counterargumentHandlingScore: analysis.scores.counterargumentHandling
      }
    });

    const revisionSummary = buildRevisionSummary({
      previousSessionId: parentSession.id,
      newSessionId: created.id,
      previous: parentAnalysis,
      next: analysis
    });
    analysis = enrichAnalysis(
      { ...analysis, revisionSummary },
      { input, citations, revisionSummary }
    );

    await prisma.session.update({
      where: { id: created.id },
      data: {
        analysisJson: JSON.stringify(analysis),
        revisionSummaryJson: JSON.stringify(revisionSummary)
      }
    });

    return NextResponse.json({
      sessionId: created.id,
      analysis,
      revisionSummary
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to analyze this revision.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

import { NextResponse } from "next/server";
import { analyzeArgument } from "@/lib/ai/analysis";
import { enrichAnalysis } from "@/lib/analysis/analysis-enricher";
import {
  ensurePersonalWorkspace,
  getCurrentUser,
  memberWorkspaceIds
} from "@/lib/auth/session";
import { lookupCitations, unavailableCitationReport } from "@/lib/citations/lookup";
import { prisma } from "@/lib/db/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { analyzeRequestSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  try {
    const limit = await rateLimit(request, "analyze", {
      limit: Number(process.env.ANALYZE_RATE_LIMIT ?? 12),
      windowMs: 60 * 60 * 1000
    });
    if (limit.limited) {
      return NextResponse.json(
        { error: "Too many analyses. Please wait before trying again." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const input = analyzeRequestSchema.parse(body);
    const user = await getCurrentUser();
    const workspaceIds = memberWorkspaceIds(user);
    const personalWorkspace =
      user && !input.workspaceId
        ? await ensurePersonalWorkspace(user.id, user.name)
        : null;
    const workspaceId =
      user && input.workspaceId && workspaceIds.includes(input.workspaceId)
        ? input.workspaceId
        : personalWorkspace?.id;
    const initialAnalysis = await analyzeArgument(input);
    const citationLimit = await rateLimit(request, "source-lookup", {
      limit: Number(process.env.SOURCE_LOOKUP_RATE_LIMIT ?? 8),
      windowMs: 60 * 60 * 1000
    });
    const citationReadyAnalysis = enrichAnalysis(initialAnalysis, { input });
    const citations =
      process.env.CITATION_LOOKUP_ENABLED === "false"
        ? unavailableCitationReport("Citation lookup is disabled for this environment.")
        : citationLimit.limited
          ? unavailableCitationReport(
              "Citation lookup rate limit reached. The reasoning analysis still completed."
            )
          : await lookupCitations(citationReadyAnalysis).catch((error) =>
              unavailableCitationReport(
                error instanceof Error
                  ? error.message
                  : "Citation lookup failed before sources could be retrieved."
              )
            );
    const analysisWithCitations = enrichAnalysis(
      { ...citationReadyAnalysis, citations },
      { input, citations, rubricCriteria: input.rubricCriteria }
    );

    const session = await prisma.session.create({
      data: {
        title: analysisWithCitations.title,
        mode: input.mode,
        originalInput: input.text,
        userId: user?.id,
        workspaceId,
        analysisJson: JSON.stringify(analysisWithCitations),
        citationReportJson: JSON.stringify(citations),
        citationStatus: citations.status,
        rubricJson: input.rubricCriteria
          ? JSON.stringify(input.rubricCriteria)
          : null,
        languageProfileJson: JSON.stringify(analysisWithCitations.languageProfile),
        clarityScore: analysisWithCitations.scores.clarity,
        evidenceScore: analysisWithCitations.scores.evidence,
        empathyScore: analysisWithCitations.scores.empathy,
        biasAwarenessScore: analysisWithCitations.scores.biasAwareness,
        counterargumentHandlingScore:
          analysisWithCitations.scores.counterargumentHandling
      }
    });

    return NextResponse.json({ sessionId: session.id, analysis: analysisWithCitations });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to analyze this argument.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

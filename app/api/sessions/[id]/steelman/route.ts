import { NextResponse } from "next/server";
import { evaluateSteelman } from "@/lib/ai/analysis";
import { detectLanguageProfile, hydrateAnalysis } from "@/lib/analysis/analysis-enricher";
import { getCurrentUser, memberWorkspaceIds } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { steelmanRequestSchema } from "@/lib/validation/schemas";

type Params = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, { params }: Params) {
  try {
    const limit = await rateLimit(request, "steelman", {
      limit: Number(process.env.STEELMAN_RATE_LIMIT ?? 30),
      windowMs: 60 * 60 * 1000
    });
    if (limit.limited) {
      return NextResponse.json(
        { error: "Too many steelman checks. Please wait before trying again." },
        { status: 429 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const input = steelmanRequestSchema.parse(body);

    const session = await prisma.session.findUnique({ where: { id } });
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

    const analysis = hydrateAnalysis(JSON.parse(session.analysisJson), {
      originalText: session.originalInput,
      empathyUnlocked: session.empathyUnlocked
    });
    const counterargument = [
      analysis.strongestCounterargument.claim,
      ...analysis.strongestCounterargument.reasons
    ].join(" ");

    const evaluation = await evaluateSteelman({
      originalArgument: session.originalInput,
      counterargument,
      userSteelman: input.userText
    });
    const languageProfile = detectLanguageProfile({
      text: input.userText,
      selectedInputLanguage: input.inputLanguage,
      outputLanguage: input.outputLanguage
    });
    const evaluationWithLanguage = {
      ...evaluation,
      languageProfile
    };

    await prisma.steelmanAttempt.create({
      data: {
        sessionId: session.id,
        userText: input.userText,
        evaluationJson: JSON.stringify(evaluationWithLanguage),
        passed: evaluationWithLanguage.passed,
        empathyScore: evaluationWithLanguage.empathyScore
      }
    });

    if (evaluationWithLanguage.passed) {
      await prisma.session.update({
        where: { id: session.id },
        data: {
          empathyUnlocked: true,
          empathyScore: evaluationWithLanguage.empathyScore,
          finalReportJson: JSON.stringify({
            completedAt: new Date().toISOString(),
            evaluation: evaluationWithLanguage,
            note: "Final report unlocked after a fair steelman attempt."
          })
        }
      });
    }

    return NextResponse.json({
      evaluation: evaluationWithLanguage,
      unlocked: evaluationWithLanguage.passed
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to evaluate steelman.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

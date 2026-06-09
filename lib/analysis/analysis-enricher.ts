import {
  analysisSchema,
  type AnalysisJson,
  type AnalyzeRequest,
  type CitationReportJson,
  type ClaimGenomeJson,
  type EvidenceTriangulationJson,
  type LanguageProfileJson,
  type ReasoningReplayJson,
  type ReasoningRiskAuditJson,
  type RevisionSummaryJson,
  type RubricCriterionJson,
  type RubricEvaluationJson
} from "@/lib/validation/schemas";

type EnrichmentContext = {
  input?: AnalyzeRequest;
  originalText?: string;
  citations?: CitationReportJson;
  revisionSummary?: RevisionSummaryJson;
  rubricCriteria?: RubricCriterionJson[];
  empathyUnlocked?: boolean;
};

const ROMAN_URDU_MARKERS = [
  "ko",
  "ka",
  "ki",
  "ke",
  "mein",
  "nahi",
  "haan",
  "chahiye",
  "hona",
  "hota",
  "hoti",
  "kyun",
  "agar",
  "lekin",
  "magar",
  "aur",
  "se",
  "par",
  "log",
  "taleem",
  "ijazat",
  "karna",
  "karne",
  "hai",
  "tha",
  "thi"
];

const URDU_LABELS = {
  title: "مرر مائنڈ استدلالی رپورٹ",
  summary: "خلاصہ",
  mainClaim: "مرکزی دعویٰ",
  claimGenome: "دعوے کی درجہ بندی",
  evidenceTriangulation: "شواہد کا تقابلی جائزہ",
  riskAudit: "استدلالی خطرات کا جائزہ"
};

function clampScore(value: unknown, fallback = 0) {
  const score = Number(value);
  if (!Number.isFinite(score)) return fallback;
  return Math.max(0, Math.min(100, Math.round(score)));
}

function asArray<T>(value: T[] | undefined | null): T[] {
  return Array.isArray(value) ? value : [];
}

function hasUrduScript(text: string) {
  return /[\u0600-\u06FF]/.test(text);
}

export function detectLanguageProfile(args: {
  text: string;
  selectedInputLanguage?: AnalyzeRequest["inputLanguage"];
  outputLanguage?: AnalyzeRequest["outputLanguage"];
}): LanguageProfileJson {
  const selectedInputLanguage = args.selectedInputLanguage ?? "auto";
  const outputLanguage = args.outputLanguage ?? "english";
  const lower = args.text.toLowerCase();
  const markerCount = ROMAN_URDU_MARKERS.filter((marker) =>
    new RegExp(`\\b${marker}\\b`, "i").test(lower)
  ).length;
  const englishWordCount = (lower.match(/\b[a-z]{4,}\b/g) ?? []).length;
  const urduScript = hasUrduScript(args.text);

  const detectedInputLanguage =
    selectedInputLanguage !== "auto"
      ? selectedInputLanguage === "mixed"
        ? "mixed"
        : selectedInputLanguage
      : urduScript && englishWordCount > 1
        ? "mixed"
        : urduScript
          ? "urdu"
          : markerCount >= 2 && englishWordCount >= 2
            ? "mixed"
            : markerCount >= 2
              ? "roman_urdu"
              : "english";

  const normalizedEnglishText = normalizeToEnglish(args.text, detectedInputLanguage);
  const translationWarnings =
    detectedInputLanguage === "english"
      ? []
      : [
          "MirrorMind normalized multilingual input for analysis. Review the normalized English version before relying on the result."
        ];

  return {
    detectedInputLanguage,
    selectedInputLanguage,
    outputLanguage,
    confidence: detectedInputLanguage === "english" ? 88 : markerCount >= 2 || urduScript ? 72 : 58,
    originalText: args.text,
    normalizedEnglishText,
    romanUrduText:
      detectedInputLanguage === "roman_urdu" || detectedInputLanguage === "mixed"
        ? args.text
        : undefined,
    urduScriptText: urduScript ? args.text : undefined,
    translationWarnings,
    feedbackNote:
      detectedInputLanguage === "english"
        ? "Input appears to be English."
        : "Analysis uses a best-effort English normalization while preserving the original input."
  };
}

function normalizeToEnglish(text: string, detected: LanguageProfileJson["detectedInputLanguage"]) {
  if (detected === "english") return text;
  return text
    .replace(/\bchahiye\b/gi, "should")
    .replace(/\bnahi\b/gi, "not")
    .replace(/\bmein\b/gi, "in")
    .replace(/\bkyun\b/gi, "why")
    .replace(/\bagar\b/gi, "if")
    .replace(/\blekin|magar\b/gi, "but")
    .replace(/\baur\b/gi, "and")
    .replace(/\bijazat\b/gi, "permission")
    .replace(/\btaleem\b/gi, "education")
    .replace(/\blog\b/gi, "people")
    .trim();
}

function classifyClaim(text: string): ClaimGenomeJson["claims"][number]["type"] {
  const lower = text.toLowerCase();
  if (/\b(should|must|need to|allowed|ban|policy|require|permit)\b/.test(lower)) {
    return "policy";
  }
  if (/\b(cause|causes|caused|leads to|results in|because of|impact)\b/.test(lower)) {
    return "causal";
  }
  if (/\b(will|future|soon|eventually|likely|predict|prepare|less prepared)\b/.test(lower)) {
    return "prediction";
  }
  if (/\b(i believe|i think|personally|in my opinion)\b/.test(lower)) {
    return "personal_belief";
  }
  if (/\b(feel|hurts|love|hate|fear|angry|upset|worried)\b/.test(lower)) {
    return "emotional";
  }
  if (/\b(good|bad|right|wrong|fair|unfair|ethical|moral|better)\b/.test(lower)) {
    return "value";
  }
  return "factual";
}

function evidenceNeed(
  type: ClaimGenomeJson["claims"][number]["type"]
): ClaimGenomeJson["claims"][number]["evidenceNeed"] {
  if (type === "factual" || type === "causal" || type === "prediction") return "high";
  if (type === "policy") return "medium";
  if (type === "value") return "low";
  return "not_directly_provable";
}

function claimExplanation(type: ClaimGenomeJson["claims"][number]["type"]) {
  const explanations: Record<ClaimGenomeJson["claims"][number]["type"], string> = {
    factual: "This claim presents something as true and should be checked against evidence.",
    value: "This claim depends on values or ethics rather than simple factual proof.",
    causal: "This claim links cause and effect, so it needs evidence and careful wording.",
    prediction: "This claim forecasts an outcome and should include uncertainty markers.",
    personal_belief: "This claim expresses a personal view and may not be directly provable.",
    emotional: "This claim expresses feeling or impact and should be handled reflectively.",
    policy: "This claim recommends an action and needs tradeoff analysis."
  };
  return explanations[type];
}

export function buildClaimGenome(analysis: AnalysisJson, sourceText?: string): ClaimGenomeJson {
  const candidates = [
    analysis.mainClaim,
    ...asArray(analysis.supportingReasons).map((reason) => reason.text),
    ...asArray(analysis.hiddenAssumptions),
    ...asArray(analysis.evidenceNeeded),
    ...(sourceText ?? "")
      .split(/[.!?;]+/)
      .map((item) => item.trim())
      .filter((item) => item.length > 18)
  ];
  const seen = new Set<string>();
  const claims = candidates
    .filter((text) => {
      const key = text.toLowerCase();
      if (!text || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 9)
    .map((text, index) => {
      const type = classifyClaim(text);
      const need = evidenceNeed(type);
      return {
        id: `claim-${index + 1}`,
        type,
        text,
        explanation: claimExplanation(type),
        evidenceNeed: need,
        citationEligible: type === "factual" || type === "causal" || type === "prediction",
        confidence: type === "factual" ? 64 : 78
      };
    });
  const counts = claims.reduce<Record<string, number>>((acc, claim) => {
    acc[claim.type] = (acc[claim.type] ?? 0) + 1;
    return acc;
  }, {});
  const dominantClaimType =
    Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "factual";

  return {
    claims,
    dominantClaimType,
    notes:
      "Claim Genome separates source-seeking claims from value, emotional, personal, and policy reasoning needs."
  };
}

export function buildEvidenceTriangulation(
  analysis: AnalysisJson,
  citations?: CitationReportJson
): EvidenceTriangulationJson {
  const sources = citations?.sources ?? analysis.citations?.sources ?? [];
  const supportCount = sources.filter((source) => source.stance === "supports").length;
  const challengeCount = sources.filter((source) => source.stance === "challenges").length;
  const contextCount = sources.filter((source) => source.stance === "context").length;
  const evidenceClaims = analysis.claimGenome?.claims.filter((claim) => claim.citationEligible) ?? [];
  const emptyCount = Math.max(0, evidenceClaims.length - new Set(sources.map((s) => s.matchedClaim)).size);
  const total = supportCount + challengeCount + contextCount;
  const disagreementLevel =
    challengeCount >= supportCount && challengeCount > 1
      ? "high"
      : challengeCount > 0
        ? "medium"
        : "low";
  const researchDepth = total >= 7 ? "strong" : total >= 3 ? "moderate" : "thin";
  const evidenceConfidence =
    total >= 6 && supportCount > challengeCount
      ? "high"
      : total >= 2
        ? "moderate"
        : "low";
  const overallSupportLabel =
    total === 0
      ? "needs_better_evidence"
      : challengeCount > supportCount
        ? "highly_disputed"
        : supportCount >= 3 && challengeCount === 0
          ? "well_supported"
          : supportCount > challengeCount
            ? "weakly_supported"
            : "mixed";

  return {
    supportCount,
    challengeCount,
    contextCount,
    emptyCount,
    evidenceConfidence,
    disagreementLevel,
    researchDepth,
    overallSupportLabel,
    summary:
      total === 0
        ? "MirrorMind did not retrieve enough relevant evidence yet; this argument needs better evidence before public use."
        : `MirrorMind retrieved and classified ${total} relevant source${total === 1 ? "" : "s"}: ${supportCount} appear to support, ${challengeCount} appear to challenge, and ${contextCount} provide context.`,
    claimBreakdown: evidenceClaims.map((claim) => {
      const matched = sources.filter(
        (source) =>
          source.matchedClaim === claim.text ||
          source.matchedClaim.toLowerCase().includes(claim.text.toLowerCase().slice(0, 24))
      );
      const claimSupport = matched.filter((source) => source.stance === "supports").length;
      const claimChallenge = matched.filter((source) => source.stance === "challenges").length;
      const claimContext = matched.filter((source) => source.stance === "context").length;
      return {
        claimId: claim.id,
        claimText: claim.text,
        supportCount: claimSupport,
        challengeCount: claimChallenge,
        contextCount: claimContext,
        label:
          matched.length === 0
            ? "needs better evidence"
            : claimChallenge > claimSupport
              ? "disputed"
              : claimSupport > 0
                ? "appears supported"
                : "context only"
      };
    })
  };
}

function buildRiskAudit(
  analysis: AnalysisJson,
  languageProfile: LanguageProfileJson,
  citations?: CitationReportJson
): ReasoningRiskAuditJson {
  const risks: ReasoningRiskAuditJson["risks"] = [];
  if (analysis.scores.evidence < 60 || (citations?.sources.length ?? 0) === 0) {
    risks.push({
      type: "weak_evidence",
      severity: analysis.scores.evidence < 40 ? "high" : "medium",
      explanation: "The argument needs stronger evidence before it should be used confidently."
    });
  }
  if (analysis.scores.biasAwareness < 65) {
    risks.push({
      type: "one_sided_framing",
      severity: "medium",
      explanation: "The argument may underrepresent a reasonable opposing perspective."
    });
  }
  if (analysis.emotionalTone.intensity > 70) {
    risks.push({
      type: "emotional_generalization",
      severity: "medium",
      explanation: "Strong emotional framing may be doing more work than the evidence."
    });
  }
  if (analysis.strongestCounterargument.reasons.length === 0) {
    risks.push({
      type: "missing_stakeholder",
      severity: "medium",
      explanation: "A stakeholder or opposing concern may be missing."
    });
  }
  if (languageProfile.translationWarnings.length > 0) {
    risks.push({
      type: "translation_uncertainty",
      severity: "medium",
      explanation: languageProfile.translationWarnings[0]
    });
  }
  if ((citations?.sources.length ?? 0) === 0) {
    risks.push({
      type: "citation_gap",
      severity: "medium",
      explanation: "No citation providers returned source metadata for the key claims."
    });
  }
  if (risks.length === 0) {
    risks.push({
      type: "overconfidence",
      severity: "low",
      explanation: "The argument is relatively balanced, but conclusions should still be held with appropriate uncertainty."
    });
  }
  const high = risks.some((risk) => risk.severity === "high");
  const medium = risks.some((risk) => risk.severity === "medium");
  return {
    risks,
    reliabilityLevel: high ? "low" : medium ? "moderate" : "high",
    recommendedNextStep:
      "Review the normalized claim, check source-seeking claims against credible evidence, and revise wording before using the argument publicly."
  };
}

function buildReasoningReplay(
  analysis: AnalysisJson,
  empathyUnlocked = false,
  revisionSummary?: RevisionSummaryJson
): ReasoningReplayJson {
  const rounds: ReasoningReplayJson["rounds"] = [
    {
      id: "replay-claim",
      title: "Original claim",
      type: "claim",
      content: analysis.mainClaim,
      status: "complete"
    },
    ...analysis.supportingReasons.slice(0, 2).map((reason, index) => ({
      id: `replay-reason-${index + 1}`,
      title: `Supporting reason ${index + 1}`,
      type: "reason" as const,
      content: reason.text,
      status: "complete" as const
    })),
    {
      id: "replay-assumption",
      title: "Assumption check",
      type: "assumption",
      content: analysis.hiddenAssumptions[0] ?? "No major hidden assumption was detected.",
      status: analysis.hiddenAssumptions.length > 0 ? "needs_work" : "complete"
    },
    {
      id: "replay-counterargument",
      title: "Opposing view",
      type: "counterargument",
      content: analysis.strongestCounterargument.claim,
      status: "complete"
    },
    {
      id: "replay-evidence",
      title: "Evidence pressure",
      type: "evidence_gap",
      content: analysis.evidenceNeeded[0] ?? "No evidence gap was listed.",
      status: analysis.evidenceNeeded.length > 0 ? "needs_work" : "complete"
    },
    {
      id: "replay-steelman",
      title: "Empathy Lock",
      type: "steelman",
      content: empathyUnlocked
        ? "A fair steelman attempt unlocked the final report."
        : "The final report remains locked until the opposing view is represented fairly.",
      status: empathyUnlocked ? "complete" : "pending"
    }
  ];
  if (revisionSummary) {
    rounds.push({
      id: "replay-revision",
      title: "Revision improvement",
      type: "revision",
      content: revisionSummary.summary,
      status: revisionSummary.declined.length > 0 ? "needs_work" : "improved"
    });
  }
  rounds.push({
    id: "replay-final",
    title: "Current reasoning state",
    type: "final_state",
    content:
      "MirrorMind reconstructs this journey from structured analysis data rather than inventing a debate transcript.",
    status: "complete"
  });
  return {
    rounds,
    summary:
      "Reasoning Replay shows how the argument moved from claim, to assumptions, to opposition, to evidence needs, and then to revision or final state."
  };
}

export function buildRevisionSummary(args: {
  previousSessionId: string;
  newSessionId: string;
  previous: AnalysisJson;
  next: AnalysisJson;
}): RevisionSummaryJson {
  const scoreDelta = {
    clarity: args.next.scores.clarity - args.previous.scores.clarity,
    evidence: args.next.scores.evidence - args.previous.scores.evidence,
    empathy: args.next.scores.empathy - args.previous.scores.empathy,
    biasAwareness: args.next.scores.biasAwareness - args.previous.scores.biasAwareness,
    counterargumentHandling:
      args.next.scores.counterargumentHandling -
      args.previous.scores.counterargumentHandling
  };
  const labels: Record<keyof typeof scoreDelta, string> = {
    clarity: "Clarity",
    evidence: "Evidence",
    empathy: "Empathy",
    biasAwareness: "Bias awareness",
    counterargumentHandling: "Counterargument handling"
  };
  const improved = Object.entries(scoreDelta)
    .filter(([, value]) => value > 0)
    .map(([key, value]) => `${labels[key as keyof typeof scoreDelta]} improved by ${value}.`);
  const declined = Object.entries(scoreDelta)
    .filter(([, value]) => value < 0)
    .map(([key, value]) => `${labels[key as keyof typeof scoreDelta]} declined by ${Math.abs(value)}.`);
  const stillNeedsWork = Object.entries(args.next.scores)
    .filter(([, value]) => value < 70)
    .map(([key]) => `${labels[key as keyof typeof scoreDelta] ?? key} still needs work.`);

  return {
    previousSessionId: args.previousSessionId,
    newSessionId: args.newSessionId,
    scoreDelta,
    improved,
    declined,
    stillNeedsWork,
    summary:
      improved.length > 0
        ? `The revision improved ${improved.length} reasoning area${improved.length === 1 ? "" : "s"}.`
        : "The revision did not improve the measured reasoning scores yet."
  };
}

function buildRubricEvaluation(
  analysis: AnalysisJson,
  criteria: RubricCriterionJson[] = []
): RubricEvaluationJson | undefined {
  if (criteria.length === 0) return undefined;
  const scoreAverage =
    (analysis.scores.clarity +
      analysis.scores.evidence +
      analysis.scores.empathy +
      analysis.scores.biasAwareness +
      analysis.scores.counterargumentHandling) /
    5;
  const evaluated = criteria.map((criterion) => {
    const awardedMarks = Math.min(
      criterion.maxMarks,
      Math.max(0, Math.round((criterion.maxMarks * scoreAverage) / 100))
    );
    return {
      name: criterion.name,
      maxMarks: criterion.maxMarks,
      awardedMarks,
      feedback: `Awarded based on overall reasoning quality, clarity, evidence, empathy, and counterargument handling.`
    };
  });
  const totalMarks = evaluated.reduce((sum, item) => sum + item.maxMarks, 0);
  const awardedMarks = evaluated.reduce((sum, item) => sum + item.awardedMarks, 0);
  return {
    criteria: evaluated,
    totalMarks,
    awardedMarks,
    percentage: totalMarks > 0 ? Math.round((awardedMarks / totalMarks) * 100) : 0,
    teacherStyleFeedback:
      "Rubric evaluation is an educational aid and should be reviewed by a human teacher."
  };
}

function buildLocalizedAnalysis(analysis: AnalysisJson) {
  return {
    urdu: {
      title: analysis.localizedAnalysis?.urdu?.title ?? analysis.title,
      summary: analysis.localizedAnalysis?.urdu?.summary ?? analysis.summary,
      mainClaim: analysis.localizedAnalysis?.urdu?.mainClaim ?? analysis.mainClaim,
      supportingReasons:
        analysis.localizedAnalysis?.urdu?.supportingReasons ??
        analysis.supportingReasons.map((reason) => reason.text),
      hiddenAssumptions:
        analysis.localizedAnalysis?.urdu?.hiddenAssumptions ?? analysis.hiddenAssumptions,
      evidenceNeeded: analysis.localizedAnalysis?.urdu?.evidenceNeeded ?? analysis.evidenceNeeded,
      possibleFallacies:
        analysis.localizedAnalysis?.urdu?.possibleFallacies ?? analysis.possibleFallacies,
      strongestCounterargument:
        analysis.localizedAnalysis?.urdu?.strongestCounterargument ??
        analysis.strongestCounterargument,
      reflectionQuestions:
        analysis.localizedAnalysis?.urdu?.reflectionQuestions ?? analysis.reflectionQuestions,
      reasoningRiskAudit: {
        risks: analysis.reasoningRiskAudit?.risks.map((risk) => risk.explanation) ?? [],
        reliabilityLevel: analysis.reasoningRiskAudit?.reliabilityLevel ?? "moderate",
        recommendedNextStep: analysis.reasoningRiskAudit?.recommendedNextStep ?? ""
      },
      claimGenome: {
        claims:
          analysis.claimGenome?.claims.map((claim) => ({
            text: claim.text,
            type: claim.type,
            explanation: claim.explanation,
            evidenceNeed: claim.evidenceNeed
          })) ?? [],
        notes: analysis.claimGenome?.notes ?? ""
      },
      evidenceTriangulation: {
        summary: analysis.evidenceTriangulation?.summary ?? "",
        overallSupportLabel: analysis.evidenceTriangulation?.overallSupportLabel ?? "needs_better_evidence",
        evidenceConfidence: analysis.evidenceTriangulation?.evidenceConfidence ?? "low",
        disagreementLevel: analysis.evidenceTriangulation?.disagreementLevel ?? "low"
      }
    }
  };
}

export function hydrateAnalysis(raw: unknown, context: EnrichmentContext = {}): AnalysisJson {
  const parsed = analysisSchema.parse(sanitizeRawAnalysis(raw));
  return enrichAnalysis(parsed, context);
}

function sanitizeRawAnalysis(raw: unknown) {
  if (!raw || typeof raw !== "object") return raw;
  const value = raw as Record<string, unknown>;
  const scores =
    value.scores && typeof value.scores === "object"
      ? (value.scores as Record<string, unknown>)
      : undefined;
  return {
    ...value,
    scores: scores
      ? {
          ...scores,
          clarity: clampScore(scores.clarity),
          evidence: clampScore(scores.evidence),
          empathy: clampScore(scores.empathy),
          biasAwareness: clampScore(scores.biasAwareness),
          counterargumentHandling: clampScore(scores.counterargumentHandling)
        }
      : value.scores
  };
}

export function enrichAnalysis(
  analysis: AnalysisJson,
  context: EnrichmentContext = {}
): AnalysisJson {
  const sourceText =
    context.input?.text ??
    context.originalText ??
    analysis.languageProfile?.originalText ??
    analysis.mainClaim;
  const detectedLanguageProfile = detectLanguageProfile({
    text: sourceText,
    selectedInputLanguage: context.input?.inputLanguage,
    outputLanguage: context.input?.outputLanguage
  });
  const languageProfile = context.input
    ? detectedLanguageProfile
    : (analysis.languageProfile ?? detectedLanguageProfile);
  const scores = {
    clarity: clampScore(analysis.scores.clarity),
    evidence: clampScore(analysis.scores.evidence),
    empathy: clampScore(analysis.scores.empathy),
    biasAwareness: clampScore(analysis.scores.biasAwareness),
    counterargumentHandling: clampScore(analysis.scores.counterargumentHandling)
  };
  const base: AnalysisJson = {
    ...analysis,
    analysisVersion: 2,
    mode: analysis.mode,
    summary: analysis.summary.replace(
      /\b(proves|proven|verified|confirms|confirmed|definitively falsifies)\b/gi,
      "suggests"
    ),
    supportingReasons: asArray(analysis.supportingReasons),
    hiddenAssumptions: asArray(analysis.hiddenAssumptions),
    evidenceNeeded: asArray(analysis.evidenceNeeded),
    possibleFallacies: asArray(analysis.possibleFallacies),
    biasIndicators: asArray(analysis.biasIndicators),
    reflectionQuestions: asArray(analysis.reflectionQuestions),
    scores,
    argumentMap: {
      nodes: asArray(analysis.argumentMap?.nodes),
      edges: asArray(analysis.argumentMap?.edges)
    },
    citations: context.citations ?? analysis.citations,
    languageProfile
  };
  const claimGenome =
    base.claimGenome && base.claimGenome.claims.length > 0
      ? base.claimGenome
      : buildClaimGenome(base, languageProfile.normalizedEnglishText);
  const withGenome = { ...base, claimGenome };
  const evidenceTriangulation = buildEvidenceTriangulation(
    withGenome,
    context.citations ?? withGenome.citations
  );
  const reasoningRiskAudit =
    withGenome.reasoningRiskAudit ??
    buildRiskAudit(withGenome, languageProfile, context.citations ?? withGenome.citations);
  const revisionSummary = context.revisionSummary ?? withGenome.revisionSummary;
  const reasoningReplay = buildReasoningReplay(
    { ...withGenome, reasoningRiskAudit, evidenceTriangulation },
    context.empathyUnlocked,
    revisionSummary
  );
  const rubricEvaluation =
    withGenome.rubricEvaluation ??
    buildRubricEvaluation(withGenome, context.rubricCriteria ?? context.input?.rubricCriteria);
  const enriched: AnalysisJson = {
    ...withGenome,
    evidenceTriangulation,
    reasoningRiskAudit,
    reasoningReplay,
    revisionSummary,
    rubricEvaluation,
    localizedAnalysis: buildLocalizedAnalysis({
      ...withGenome,
      evidenceTriangulation,
      reasoningRiskAudit,
      rubricEvaluation
    })
  };

  return analysisSchema.parse(enriched);
}

export { URDU_LABELS };

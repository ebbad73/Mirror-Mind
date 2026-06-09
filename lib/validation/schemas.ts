import { z } from "zod";

export const modes = [
  "debate",
  "self_reflection",
  "relationship",
  "academic",
  "political",
  "rubric"
] as const;

export const opponentTypes = [
  "logical_critic",
  "professor",
  "friend",
  "debate_judge",
  "neutral_mediator",
  "political_opponent"
] as const;

export const analyzeRequestSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(20, "Please add more detail so MirrorMind can analyze the reasoning."),
    mode: z.enum(modes),
    opponentType: z.enum(opponentTypes),
    inputLanguage: z
      .enum(["auto", "english", "urdu", "roman_urdu", "mixed"])
      .optional()
      .default("auto"),
    outputLanguage: z.enum(["english", "urdu", "bilingual"]).optional().default("english"),
    workspaceId: z.string().optional(),
    rubricCriteria: z
      .array(
        z.object({
          name: z.string().trim().min(1, "Criterion name is required."),
          maxMarks: z.coerce.number().int().min(1).max(100),
          description: z.string().trim().optional().default("")
        })
      )
      .min(1)
      .max(8)
      .optional()
  })
  .superRefine((value, ctx) => {
    if (value.mode === "rubric" && !value.rubricCriteria?.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rubricCriteria"],
        message: "Rubric mode requires 1-8 criteria."
      });
    }
  });

export const steelmanRequestSchema = z.object({
  userText: z
    .string()
    .trim()
    .min(30, "Write a fuller version of the opposing view before evaluating."),
  inputLanguage: z
    .enum(["auto", "english", "urdu", "roman_urdu", "mixed"])
    .optional()
    .default("auto"),
  outputLanguage: z.enum(["english", "urdu", "bilingual"]).optional().default("english")
});

export const scoreSchema = z.coerce
  .number()
  .transform((score) => (score > 0 && score <= 10 ? score * 10 : score))
  .pipe(z.number().min(0).max(100))
  .transform((score) => Math.round(score));

export const argumentNodeSchema = z.object({
  id: z.string(),
  type: z.enum([
    "claim",
    "reason",
    "assumption",
    "counterargument",
    "evidence_gap",
    "fallacy"
  ]),
  label: z.string(),
  description: z.string()
});

export const argumentEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  label: z.string()
});

export const citationSourceSchema = z.object({
  id: z.string(),
  title: z.string(),
  authors: z.array(z.string()),
  publisher: z.string(),
  year: z.number().int().nullable(),
  url: z.string().url(),
  doi: z.string().optional(),
  sourceType: z.enum([
    "journal",
    "preprint",
    "government",
    "university",
    "book",
    "conference",
    "repository",
    "other"
  ]),
  credibility: z.enum(["high", "medium", "low"]),
  relevance: scoreSchema,
  stance: z.enum(["supports", "challenges", "context"]),
  matchedClaim: z.string(),
  summary: z.string(),
  retrievedAt: z.string()
});

export const citationReportSchema = z.object({
  status: z.enum(["ready", "partial", "empty", "unavailable"]),
  generatedAt: z.string(),
  queries: z.array(z.string()),
  sources: z.array(citationSourceSchema),
  providerIssues: z.array(z.string())
});

export const claimTypeSchema = z.enum([
  "factual",
  "value",
  "causal",
  "prediction",
  "personal_belief",
  "emotional",
  "policy"
]);

export const languageProfileSchema = z.object({
  detectedInputLanguage: z.enum(["english", "urdu", "roman_urdu", "mixed"]),
  selectedInputLanguage: z.enum(["auto", "english", "urdu", "roman_urdu", "mixed"]),
  outputLanguage: z.enum(["english", "urdu", "bilingual"]),
  confidence: scoreSchema,
  originalText: z.string(),
  normalizedEnglishText: z.string(),
  romanUrduText: z.string().optional(),
  urduScriptText: z.string().optional(),
  translationWarnings: z.array(z.string()),
  feedbackNote: z.string()
});

export const claimGenomeSchema = z.object({
  claims: z.array(
    z.object({
      id: z.string(),
      type: claimTypeSchema,
      text: z.string(),
      explanation: z.string(),
      evidenceNeed: z.enum(["high", "medium", "low", "not_directly_provable"]),
      citationEligible: z.boolean(),
      confidence: scoreSchema
    })
  ),
  dominantClaimType: claimTypeSchema.or(z.string()),
  notes: z.string()
});

export const evidenceTriangulationSchema = z.object({
  supportCount: z.number().int().min(0),
  challengeCount: z.number().int().min(0),
  contextCount: z.number().int().min(0),
  emptyCount: z.number().int().min(0),
  evidenceConfidence: z.enum(["low", "moderate", "high"]),
  disagreementLevel: z.enum(["low", "medium", "high"]),
  researchDepth: z.enum(["thin", "moderate", "strong"]),
  overallSupportLabel: z.enum([
    "well_supported",
    "mixed",
    "weakly_supported",
    "highly_disputed",
    "needs_better_evidence"
  ]),
  summary: z.string(),
  claimBreakdown: z.array(
    z.object({
      claimId: z.string(),
      claimText: z.string(),
      supportCount: z.number().int().min(0),
      challengeCount: z.number().int().min(0),
      contextCount: z.number().int().min(0),
      label: z.string()
    })
  )
});

export const reasoningRiskAuditSchema = z.object({
  risks: z.array(
    z.object({
      type: z.enum([
        "overconfidence",
        "weak_evidence",
        "one_sided_framing",
        "emotional_generalization",
        "missing_stakeholder",
        "translation_uncertainty",
        "citation_gap"
      ]),
      severity: z.enum(["low", "medium", "high"]),
      explanation: z.string()
    })
  ),
  reliabilityLevel: z.enum(["low", "moderate", "high"]),
  recommendedNextStep: z.string()
});

export const reasoningReplaySchema = z.object({
  rounds: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      type: z.enum([
        "claim",
        "reason",
        "assumption",
        "counterargument",
        "evidence_gap",
        "steelman",
        "revision",
        "final_state"
      ]),
      content: z.string(),
      status: z.enum(["complete", "pending", "improved", "needs_work"]).optional()
    })
  ),
  summary: z.string()
});

export const revisionSummarySchema = z.object({
  previousSessionId: z.string(),
  newSessionId: z.string(),
  scoreDelta: z.object({
    clarity: z.number(),
    evidence: z.number(),
    empathy: z.number(),
    biasAwareness: z.number(),
    counterargumentHandling: z.number()
  }),
  improved: z.array(z.string()),
  declined: z.array(z.string()),
  stillNeedsWork: z.array(z.string()),
  summary: z.string()
});

export const rubricCriterionSchema = z.object({
  name: z.string().trim().min(1),
  maxMarks: z.coerce.number().int().min(1).max(100),
  description: z.string().optional().default("")
});

export const rubricEvaluationSchema = z.object({
  criteria: z.array(
    z.object({
      name: z.string(),
      maxMarks: z.number().int().min(1).max(100),
      awardedMarks: z.number().min(0),
      feedback: z.string()
    })
  ),
  totalMarks: z.number().min(0),
  awardedMarks: z.number().min(0),
  percentage: scoreSchema,
  teacherStyleFeedback: z.string()
});

export const localizedAnalysisSchema = z.object({
  urdu: z
    .object({
      title: z.string(),
      summary: z.string(),
      mainClaim: z.string(),
      supportingReasons: z.array(z.string()),
      hiddenAssumptions: z.array(z.string()),
      evidenceNeeded: z.array(z.string()),
      possibleFallacies: z.array(
        z.object({
          name: z.string(),
          explanation: z.string(),
          confidence: scoreSchema
        })
      ),
      strongestCounterargument: z.object({
        claim: z.string(),
        reasons: z.array(z.string()),
        whyItMatters: z.string()
      }),
      reflectionQuestions: z.array(z.string()),
      reasoningRiskAudit: z
        .object({
          risks: z.array(z.string()),
          reliabilityLevel: z.string(),
          recommendedNextStep: z.string()
        })
        .optional(),
      claimGenome: z
        .object({
          claims: z.array(
            z.object({
              text: z.string(),
              type: z.string(),
              explanation: z.string(),
              evidenceNeed: z.string()
            })
          ),
          notes: z.string()
        })
        .optional(),
      evidenceTriangulation: z
        .object({
          summary: z.string(),
          overallSupportLabel: z.string(),
          evidenceConfidence: z.string(),
          disagreementLevel: z.string()
        })
        .optional()
    })
    .optional()
});

export const analysisSchema = z.object({
  analysisVersion: z.number().int().optional().default(1),
  analysisMode: z.string().optional(),
  title: z.string(),
  summary: z.string(),
  mode: z.string(),
  mainClaim: z.string(),
  supportingReasons: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      strength: scoreSchema,
      assumptions: z.array(z.string())
    })
  ),
  hiddenAssumptions: z.array(z.string()),
  evidenceNeeded: z.array(z.string()),
  possibleFallacies: z.array(
    z.object({
      name: z.string(),
      explanation: z.string(),
      confidence: scoreSchema
    })
  ),
  strongestCounterargument: z.object({
    claim: z.string(),
    reasons: z.array(z.string()),
    whyItMatters: z.string()
  }),
  emotionalTone: z.object({
    primaryTone: z.string(),
    intensity: scoreSchema,
    notes: z.string()
  }),
  biasIndicators: z.array(z.string()),
  reflectionQuestions: z.array(z.string()),
  scores: z.object({
    clarity: scoreSchema,
    evidence: scoreSchema,
    empathy: scoreSchema,
    biasAwareness: scoreSchema,
    counterargumentHandling: scoreSchema
  }),
  argumentMap: z.object({
    nodes: z.array(argumentNodeSchema),
    edges: z.array(argumentEdgeSchema)
  }),
  citations: citationReportSchema.optional(),
  languageProfile: languageProfileSchema.optional(),
  localizedAnalysis: localizedAnalysisSchema.optional(),
  claimGenome: claimGenomeSchema.optional(),
  evidenceTriangulation: evidenceTriangulationSchema.optional(),
  reasoningRiskAudit: reasoningRiskAuditSchema.optional(),
  reasoningReplay: reasoningReplaySchema.optional(),
  rubricEvaluation: rubricEvaluationSchema.optional(),
  revisionSummary: revisionSummarySchema.optional()
});

export const steelmanEvaluationSchema = z.object({
  passed: z.boolean(),
  empathyScore: scoreSchema,
  feedback: z.string(),
  missingElements: z.array(z.string()),
  improvedExample: z.string(),
  languageProfile: languageProfileSchema
    .pick({
      detectedInputLanguage: true,
      normalizedEnglishText: true,
      translationWarnings: true
    })
    .optional()
});

export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;
export type SteelmanRequest = z.infer<typeof steelmanRequestSchema>;
export type AnalysisJson = z.infer<typeof analysisSchema>;
export type ArgumentMapJson = AnalysisJson["argumentMap"];
export type CitationReportJson = z.infer<typeof citationReportSchema>;
export type CitationSourceJson = z.infer<typeof citationSourceSchema>;
export type SteelmanEvaluationJson = z.infer<typeof steelmanEvaluationSchema>;
export type ClaimGenomeJson = z.infer<typeof claimGenomeSchema>;
export type EvidenceTriangulationJson = z.infer<typeof evidenceTriangulationSchema>;
export type LanguageProfileJson = z.infer<typeof languageProfileSchema>;
export type ReasoningRiskAuditJson = z.infer<typeof reasoningRiskAuditSchema>;
export type ReasoningReplayJson = z.infer<typeof reasoningReplaySchema>;
export type RevisionSummaryJson = z.infer<typeof revisionSummarySchema>;
export type RubricCriterionJson = z.infer<typeof rubricCriterionSchema>;
export type RubricEvaluationJson = z.infer<typeof rubricEvaluationSchema>;

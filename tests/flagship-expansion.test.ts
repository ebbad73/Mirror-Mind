import { describe, expect, it } from "vitest";
import {
  buildEvidenceTriangulation,
  buildRevisionSummary,
  detectLanguageProfile,
  hydrateAnalysis
} from "@/lib/analysis/analysis-enricher";
import { generateCitationQueries } from "@/lib/citations/query";
import {
  analyzeRequestSchema,
  type AnalysisJson,
  type CitationReportJson
} from "@/lib/validation/schemas";

function oldAnalysisFixture(overrides: Partial<AnalysisJson> = {}) {
  return {
    title: "School phone policy",
    summary: "The argument needs more evidence and stakeholder balance.",
    mode: "academic",
    mainClaim: "Schools should ban phones because they cause distraction.",
    supportingReasons: [
      {
        id: "r1",
        text: "Phones cause lower attention during class.",
        strength: 65,
        assumptions: ["Attention can be measured fairly."]
      }
    ],
    hiddenAssumptions: ["A ban will be enforceable."],
    evidenceNeeded: ["Studies comparing phone bans and learning outcomes."],
    possibleFallacies: [],
    strongestCounterargument: {
      claim: "Phones may be useful for safety and learning access.",
      reasons: ["Students may need phones for emergencies."],
      whyItMatters: "A total ban may create unintended harms."
    },
    emotionalTone: {
      primaryTone: "concerned",
      intensity: 58,
      notes: "The argument is practical but firm."
    },
    biasIndicators: ["May underweight student autonomy."],
    reflectionQuestions: ["Would a partial restriction solve the same problem?"],
    scores: {
      clarity: 70,
      evidence: 48,
      empathy: 55,
      biasAwareness: 50,
      counterargumentHandling: 52
    },
    argumentMap: { nodes: [], edges: [] },
    ...overrides
  };
}

function citationReport(): CitationReportJson {
  return {
    status: "ready",
    generatedAt: "2026-06-06T00:00:00.000Z",
    queries: ["school phone ban distraction learning outcomes"],
    providerIssues: [],
    sources: [
      {
        id: "source-1",
        title: "Phone Restrictions and Classroom Attention",
        authors: ["A. Scholar"],
        publisher: "Education Research Journal",
        year: 2025,
        url: "https://example.org/phones",
        doi: "10.1000/phones",
        sourceType: "journal",
        credibility: "high",
        relevance: 82,
        stance: "supports",
        matchedClaim: "Phones cause lower attention during class.",
        summary: "Retrieved metadata suggests relevance to classroom attention.",
        retrievedAt: "2026-06-06T00:00:00.000Z"
      }
    ]
  };
}

describe("flagship analysis enrichment", () => {
  it("hydrates old v1 analyses into bounded v2 fields", () => {
    const hydrated = hydrateAnalysis(oldAnalysisFixture({ scores: { ...oldAnalysisFixture().scores, evidence: 105 } }));

    expect(hydrated.analysisVersion).toBe(2);
    expect(hydrated.scores.evidence).toBe(100);
    expect(hydrated.claimGenome?.claims.length).toBeGreaterThan(0);
    expect(hydrated.reasoningRiskAudit?.risks.length).toBeGreaterThan(0);
    expect(hydrated.reasoningReplay?.rounds.length).toBeGreaterThan(0);
  });

  it("classifies source-seeking claims and evidence triangulation from real citations", () => {
    const hydrated = hydrateAnalysis(oldAnalysisFixture(), {
      citations: citationReport()
    });
    const triangulation = buildEvidenceTriangulation(hydrated, citationReport());

    expect(hydrated.claimGenome?.claims.some((claim) => claim.type === "causal")).toBe(true);
    expect(hydrated.claimGenome?.claims.some((claim) => claim.citationEligible)).toBe(true);
    expect(triangulation.supportCount).toBe(1);
    expect(triangulation.overallSupportLabel).toMatch(/supported|mixed|evidence/);
  });

  it("detects Urdu, Roman Urdu, mixed input, and normalized English fallback", () => {
    expect(detectLanguageProfile({ text: "یہ دلیل اہم ہے" }).detectedInputLanguage).toBe("urdu");
    expect(
      detectLanguageProfile({ text: "students ko phones class mein nahi chahiye" })
        .detectedInputLanguage
    ).toBe("mixed");
    expect(
      detectLanguageProfile({ text: "phones ko school mein ban karna chahiye" })
        .normalizedEnglishText
    ).toContain("should");
    expect(
      hydrateAnalysis(oldAnalysisFixture(), {
        input: {
          text: "students ko phones class mein nahi chahiye",
          mode: "academic",
          opponentType: "professor",
          inputLanguage: "auto",
          outputLanguage: "bilingual"
        }
      }).languageProfile?.outputLanguage
    ).toBe("bilingual");
  });

  it("requires valid rubric criteria in rubric mode and totals marks safely", () => {
    expect(() =>
      analyzeRequestSchema.parse({
        text: "Students should learn debate skills because it improves confidence.",
        mode: "rubric",
        opponentType: "professor"
      })
    ).toThrow();

    const request = analyzeRequestSchema.parse({
      text: "Students should learn debate skills because it improves confidence.",
      mode: "rubric",
      opponentType: "professor",
      rubricCriteria: [{ name: "Evidence", maxMarks: 10, description: "Uses evidence" }]
    });
    const hydrated = hydrateAnalysis(oldAnalysisFixture({ mode: "rubric" }), {
      input: request
    });

    expect(hydrated.rubricEvaluation?.totalMarks).toBe(10);
    expect(hydrated.rubricEvaluation?.awardedMarks).toBeLessThanOrEqual(10);
  });

  it("summarizes revision deltas and citation queries use normalized English", () => {
    const previous = hydrateAnalysis(oldAnalysisFixture());
    const next = hydrateAnalysis(
      oldAnalysisFixture({
        scores: {
          clarity: 80,
          evidence: 62,
          empathy: 70,
          biasAwareness: 66,
          counterargumentHandling: 73
        }
      })
    );
    const summary = buildRevisionSummary({
      previousSessionId: "previous",
      newSessionId: "next",
      previous,
      next
    });
    const multilingual = hydrateAnalysis(oldAnalysisFixture(), {
      input: {
        text: "students ko phones class mein nahi chahiye",
        mode: "academic",
        opponentType: "professor",
        inputLanguage: "auto",
        outputLanguage: "english"
      }
    });
    const queries = generateCitationQueries(multilingual);

    expect(summary.scoreDelta.evidence).toBe(14);
    expect(summary.improved.length).toBeGreaterThan(0);
    expect(queries.map((query) => query.query).join(" ")).toContain("students");
  });
});

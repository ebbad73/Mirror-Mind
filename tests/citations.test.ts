import { afterEach, describe, expect, it, vi } from "vitest";
import { lookupCitations } from "@/lib/citations/lookup";
import { generateCitationQueries } from "@/lib/citations/query";
import { normalizeDoi, scoreCredibility, scoreRelevance } from "@/lib/citations/scoring";
import type { AnalysisJson } from "@/lib/validation/schemas";

const baseAnalysis: AnalysisJson = {
  title: "Hybrid grading",
  summary: "Hybrid grading can balance individual and team incentives.",
  mode: "academic",
  mainClaim:
    "Universities should combine individual and teamwork grading for group projects.",
  supportingReasons: [
    {
      id: "r1",
      text: "Individual grading reduces unfairness from uneven contributions.",
      strength: 82,
      assumptions: ["Instructors can measure individual contribution."]
    },
    {
      id: "r2",
      text: "Structured teamwork teaches coordination and accountability.",
      strength: 78,
      assumptions: ["Teamwork skills transfer beyond class."]
    }
  ],
  hiddenAssumptions: ["Group grading accurately reflects individual effort."],
  evidenceNeeded: ["Research comparing individual and team-based grading outcomes."],
  possibleFallacies: [],
  strongestCounterargument: {
    claim: "Hybrid systems may undermine cooperation by fostering competition.",
    reasons: ["Students may optimize individual grades over shared learning."],
    whyItMatters: "It tests whether the grading design harms teamwork."
  },
  emotionalTone: {
    primaryTone: "measured",
    intensity: 42,
    notes: "The argument is mostly academic."
  },
  biasIndicators: ["Preference for measurable fairness."],
  reflectionQuestions: ["What evidence would change your view?"],
  scores: {
    clarity: 82,
    evidence: 64,
    empathy: 74,
    biasAwareness: 69,
    counterargumentHandling: 71
  },
  argumentMap: {
    nodes: [],
    edges: []
  }
};

describe("citation query generation", () => {
  it("extracts balanced support, challenge, and context searches", () => {
    const queries = generateCitationQueries(baseAnalysis);

    expect(queries).toHaveLength(5);
    expect(queries.some((query) => query.stance === "supports")).toBe(true);
    expect(queries.some((query) => query.stance === "challenges")).toBe(true);
    expect(queries.some((query) => query.stance === "context")).toBe(true);
    expect(queries[0].query).toContain("universities");
  });
});

describe("citation scoring helpers", () => {
  it("normalizes DOI values and scores credible scholarly sources higher", () => {
    expect(normalizeDoi("https://doi.org/10.1000/ABC")).toBe("10.1000/abc");
    expect(
      scoreCredibility({
        sourceType: "journal",
        doi: "10.1000/example",
        publisher: "Journal of Education",
        year: 2024
      })
    ).toBe("high");
  });

  it("uses claim/source token overlap for relevance", () => {
    const relevant = scoreRelevance({
      title: "Team grading and individual accountability in higher education",
      matchedClaim: "Individual accountability improves team grading fairness",
      providerScore: 80
    });
    const weak = scoreRelevance({
      title: "Campus architecture and student housing",
      matchedClaim: "Individual accountability improves team grading fairness",
      providerScore: 5
    });

    expect(relevant).toBeGreaterThan(weak);
  });
});

describe("citation lookup", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses provider metadata, dedupes DOI matches, and never fabricates URLs", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const href = String(url);
        if (href.includes("openalex.org")) {
          return new Response(
            JSON.stringify({
              results: [
                {
                  display_name: "Individual Accountability in Team-Based Learning",
                  doi: "https://doi.org/10.5555/team",
                  publication_year: 2023,
                  type: "journal-article",
                  relevance_score: 90,
                  primary_location: {
                    source: { display_name: "Journal of Higher Education" }
                  },
                  authorships: [
                    { author: { display_name: "Dana Scholar" } }
                  ]
                }
              ]
            }),
            { status: 200 }
          );
        }

        if (href.includes("crossref.org")) {
          return new Response(
            JSON.stringify({
              message: {
                items: [
                  {
                    title: ["Individual Accountability in Team-Based Learning"],
                    DOI: "10.5555/team",
                    URL: "https://doi.org/10.5555/team",
                    type: "journal-article",
                    score: 80,
                    publisher: "Education Publisher",
                    "container-title": ["Journal of Higher Education"],
                    issued: { "date-parts": [[2023]] },
                    author: [{ given: "Dana", family: "Scholar" }]
                  }
                ]
              }
            }),
            { status: 200 }
          );
        }

        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      })
    );

    const report = await lookupCitations(baseAnalysis);

    expect(report.status).toBe("ready");
    expect(report.sources).toHaveLength(1);
    expect(report.sources[0].doi).toBe("10.5555/team");
    expect(report.sources[0].url).toBe("https://doi.org/10.5555/team");
    expect(report.sources[0].title).toBe(
      "Individual Accountability in Team-Based Learning"
    );
  });
});

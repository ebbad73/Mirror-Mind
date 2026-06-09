import { PDFDocument } from "pdf-lib";
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { createReportPdfBlob } from "@/lib/utils/pdf";
import type { AnalysisJson } from "@/lib/validation/schemas";

function analysisFixture(overrides: Partial<AnalysisJson> = {}): AnalysisJson {
  return {
    analysisMode: "Offline Reasoning Engine",
    title: "Analysis of Hybrid Grading Models in Higher Education",
    summary:
      "Hybrid grading can balance individual accountability with teamwork, but the argument needs stronger empirical evidence and clearer safeguards.",
    mode: "academic",
    mainClaim:
      "Universities should combine individual and teamwork grading to reward both personal mastery and collaboration.",
    supportingReasons: [
      {
        id: "reason-1",
        text: "Individual grading protects fairness when contributions are uneven.",
        strength: 72,
        assumptions: [
          "The instructor can measure individual contribution reliably.",
          "Students understand how the two grading components interact."
        ]
      },
      {
        id: "reason-2",
        text: "Team grading encourages coordination and accountability.",
        strength: 68,
        assumptions: ["Teamwork skills are a legitimate learning outcome."]
      }
    ],
    hiddenAssumptions: [
      "Students have equal access to teammates and resources.",
      "Hybrid grading will not create excessive administrative burden."
    ],
    evidenceNeeded: [
      "Comparative studies on hybrid grading outcomes.",
      "Student satisfaction and fairness data across course types."
    ],
    possibleFallacies: [
      {
        name: "False balance risk",
        explanation: "The argument may assume both grading forms always deserve equal weight.",
        confidence: 48
      }
    ],
    strongestCounterargument: {
      claim:
        "Hybrid grading can confuse incentives and still fail to resolve free-riding.",
      reasons: [
        "Students may optimize for the easier grading component.",
        "Peer contribution data can be biased or incomplete."
      ],
      whyItMatters:
        "If the policy does not solve the fairness problem, it adds complexity without improving learning."
    },
    emotionalTone: {
      primaryTone: "Analytical",
      intensity: 42,
      notes: "The argument is measured and policy-focused."
    },
    biasIndicators: ["May favor institutional assessment needs over student workload."],
    reflectionQuestions: [
      "What weight should individual work have relative to team work?",
      "How would the policy protect students from unfair peer evaluations?"
    ],
    scores: {
      clarity: 76,
      evidence: 54,
      empathy: 66,
      biasAwareness: 61,
      counterargumentHandling: 69
    },
    argumentMap: {
      nodes: [],
      edges: []
    },
    citations: {
      status: "ready",
      generatedAt: "2026-06-06T00:00:00.000Z",
      queries: ["hybrid grading teamwork individual accountability"],
      providerIssues: [],
      sources: [
        {
          id: "source-1",
          title: "Team-Based Learning and Student Accountability",
          authors: ["Jane Smith", "Alex Chen"],
          publisher: "Journal of Higher Education Practice",
          year: 2021,
          url: "https://example.org/team-learning",
          doi: "10.1234/example",
          sourceType: "journal",
          credibility: "high",
          relevance: 88,
          stance: "supports",
          matchedClaim: "Team grading encourages coordination and accountability.",
          summary:
            "The study reports that structured team assessment can improve accountability when evaluation criteria are explicit.",
          retrievedAt: "2026-06-06T00:00:00.000Z"
        }
      ]
    },
    ...overrides
  };
}

async function pdfRawText(blob: Blob) {
  return blob.text();
}

async function pdfDecodedText(blob: Blob) {
  const buffer = Buffer.from(await blob.arrayBuffer());
  const raw = buffer.toString("binary");
  const decoded: string[] = [raw, decodeHexTextRuns(raw)];
  const streamPattern = /\/Filter \/FlateDecode[\s\S]*?stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;

  while ((match = streamPattern.exec(raw))) {
    const stream = inflateSync(Buffer.from(match[1], "binary")).toString("utf8");
    decoded.push(stream, decodeHexTextRuns(stream));
  }

  return decoded.join("\n");
}

function decodeHexTextRuns(text: string) {
  return Array.from(text.matchAll(/<([0-9A-Fa-f]+)>/g))
    .map((match) => {
      const hex = match[1];
      if (hex.startsWith("FEFF")) {
        const chars: string[] = [];
        for (let index = 4; index < hex.length; index += 4) {
          chars.push(String.fromCharCode(Number.parseInt(hex.slice(index, index + 4), 16)));
        }
        return chars.join("");
      }
      return Buffer.from(hex, "hex").toString("utf8");
    })
    .join("\n");
}

describe("PDF export", () => {
  it("creates a downloadable professional PDF blob with a valid PDF structure", async () => {
    const blob = await createReportPdfBlob(analysisFixture());
    const text = await pdfRawText(blob);

    expect(blob.type).toBe("application/pdf");
    expect(text.startsWith("%PDF-1.7")).toBe(true);
    expect(text).toContain("/Type /Catalog");
    expect(text).toContain("/Type /Pages");
    expect(text).toContain("xref");
    expect(text).toContain("%%EOF");
  });

  it("includes report scores and real citation metadata in the PDF bytes", async () => {
    const blob = await createReportPdfBlob(analysisFixture());
    const text = await pdfDecodedText(blob);

    expect(text).toContain("REASONING SCORES");
    expect(text).toContain("EVIDENCE & CITATIONS");
    expect(text).toContain("Clarity");
    expect(text).toContain("76");
    expect(text).toContain("Team-Based Learning and Student Accountability");
    expect(text).toContain("10.1234/example");
  });

  it("paginates long reports without breaking PDF structure", async () => {
    const longItems = Array.from({ length: 80 }, (_, index) =>
      `Evidence requirement ${index + 1}: compare student outcomes, fairness perceptions, and grading workload across different course designs.`
    );
    const blob = await createReportPdfBlob(
      analysisFixture({
        evidenceNeeded: longItems,
        reflectionQuestions: longItems
      })
    );
    const bytes = await blob.arrayBuffer();
    const pdf = await PDFDocument.load(bytes);

    expect(pdf.getPageCount()).toBeGreaterThan(1);
  });

  it("normalizes unicode punctuation so the PDF remains portable", async () => {
    const blob = await createReportPdfBlob(
      analysisFixture({
        title: "Curly “quotes” and long — dashes",
        summary: "Smart punctuation shouldn’t break a portable PDF report."
      })
    );
    const text = await pdfDecodedText(blob);

    expect(text).toContain('Curly "quotes" and long - dashes');
    expect(text).toContain("shouldn't break");
  });
});

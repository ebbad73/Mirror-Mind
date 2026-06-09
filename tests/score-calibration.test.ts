import { describe, expect, it } from "vitest";
import { calibrateAnalysisScores } from "@/lib/ai/score-calibration";
import type { AnalysisJson } from "@/lib/validation/schemas";

function baseAnalysis(): AnalysisJson {
  return {
    analysisMode: "Test",
    title: "Test",
    summary: "Test summary",
    mode: "academic",
    mainClaim: "Universities should use flexible attendance policies.",
    supportingReasons: [
      {
        id: "r1",
        text: "Students face health, commuting, work, and emergency constraints.",
        strength: 50,
        assumptions: ["Those constraints materially affect attendance."]
      }
    ],
    hiddenAssumptions: ["Flexible policies can be administered fairly."],
    evidenceNeeded: ["Outcome data comparing strict and flexible attendance."],
    possibleFallacies: [],
    strongestCounterargument: {
      claim: "Strict attendance supports consistent learning and classroom community.",
      reasons: [
        "In-person participation may improve learning.",
        "Flexible rules can be abused without safeguards."
      ],
      whyItMatters: "It shows why flexibility needs limits."
    },
    emotionalTone: {
      primaryTone: "Pragmatic",
      intensity: 40,
      notes: "Balanced."
    },
    biasIndicators: [],
    reflectionQuestions: ["What evidence would change your view?"],
    scores: {
      clarity: 10,
      evidence: 10,
      empathy: 10,
      biasAwareness: 10,
      counterargumentHandling: 10
    },
    argumentMap: {
      nodes: [],
      edges: []
    }
  };
}

describe("score calibration", () => {
  it("raises scores for nuanced arguments with evidence and opposing-view signals", () => {
    const calibrated = calibrateAnalysisScores(baseAnalysis(), {
      text: "Universities should allow flexible attendance because students may face health issues and jobs. However, strict attendance can support classroom community, so flexible policies need evidence, clear limits, and data from student outcomes."
    });

    expect(calibrated.scores.clarity).toBeGreaterThanOrEqual(70);
    expect(calibrated.scores.empathy).toBeGreaterThanOrEqual(60);
    expect(calibrated.scores.counterargumentHandling).toBeGreaterThanOrEqual(55);
  });

  it("penalizes unsupported absolute claims", () => {
    const calibrated = calibrateAnalysisScores(baseAnalysis(), {
      text: "Attendance rules are always stupid and every professor who uses them is ridiculous."
    });

    expect(calibrated.scores.evidence).toBeLessThan(50);
    expect(calibrated.scores.empathy).toBeLessThan(45);
    expect(calibrated.scores.biasAwareness).toBeLessThan(45);
  });
});

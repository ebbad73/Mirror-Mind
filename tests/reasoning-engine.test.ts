import { describe, expect, it } from "vitest";
import { detectEvidence } from "@/lib/reasoning-engine/evidence-detector";
import { detectFallacies } from "@/lib/reasoning-engine/fallacy-detector";
import { evaluateSteelmanOffline } from "@/lib/reasoning-engine/steelman-evaluator";
import { classifyTopic } from "@/lib/reasoning-engine/topic-classifier";
import { analyzeOffline } from "@/lib/reasoning-engine/analyzer";

describe("Offline Reasoning Engine", () => {
  it("classifies education topics from keyword signals", () => {
    expect(
      classifyTopic("University attendance should be strict because students need regular classes.")
    ).toBe("education");
  });

  it("detects evidence-like language without claiming verification", () => {
    const result = detectEvidence(
      "A 2023 survey and report found that attendance policies affect student outcomes."
    );

    expect(result.hasEvidence).toBe(true);
    expect(result.notes[0]).toContain("does not verify");
  });

  it("detects possible fallacy patterns", () => {
    const result = detectFallacies(
      "Everyone knows this is true, and if we allow one exception everything will collapse."
    );

    expect(result.map((item) => item.name)).toContain("Possible overgeneralization");
    expect(result.map((item) => item.name)).toContain("Possible slippery slope");
  });

  it("evaluates fair steelman attempts higher than mocking attempts", () => {
    const counterargument =
      "Strict attendance may ignore students with health issues, jobs, commuting problems, or family responsibilities.";
    const fair = evaluateSteelmanOffline({
      counterargument,
      userText:
        "The other side may argue that strict attendance can be unfair for students with health issues, jobs, long commutes, family responsibilities, or emergencies, even if those students still care about learning."
    });
    const weak = evaluateSteelmanOffline({
      counterargument,
      userText: "The other side just wants students to be lazy and avoid responsibility."
    });

    expect(fair.empathyScore).toBeGreaterThan(weak.empathyScore);
    expect(fair.passed).toBe(true);
    expect(weak.passed).toBe(false);
  });

  it("returns the same analysis shape required by the UI", () => {
    const analysis = analyzeOffline({
      text: "Attendance should be flexible because students may have health issues, jobs, or family emergencies.",
      mode: "academic",
      opponentType: "professor"
    });

    expect(analysis.analysisMode).toBe("Offline Reasoning Engine");
    expect(analysis.argumentMap.nodes.length).toBeGreaterThan(4);
    expect(analysis.scores.clarity).toBeGreaterThan(0);
  });
});

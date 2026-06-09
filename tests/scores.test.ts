import { describe, expect, it } from "vitest";
import {
  clampScore,
  getScoreDescription,
  getScoreLabel
} from "@/lib/utils/scores";

describe("score utilities", () => {
  it("clamps invalid and out-of-range values", () => {
    expect(clampScore(-4)).toBe(0);
    expect(clampScore(101)).toBe(100);
    expect(clampScore(Number.NaN)).toBe(0);
  });

  it("returns the expected labels", () => {
    expect(getScoreLabel(0)).toBe("Weak");
    expect(getScoreLabel(31)).toBe("Developing");
    expect(getScoreLabel(56)).toBe("Good");
    expect(getScoreLabel(76)).toBe("Strong");
    expect(getScoreLabel(91)).toBe("Excellent");
  });

  it("returns category-aware descriptions", () => {
    expect(getScoreDescription(80, "evidence")).toContain("evidence");
    expect(getScoreDescription(20, "empathy")).toContain("opposing view");
  });
});

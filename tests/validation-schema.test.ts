import { describe, expect, it } from "vitest";
import { scoreSchema } from "@/lib/validation/schemas";

describe("score schema", () => {
  it("normalizes 0-10 model scores to the app's 0-100 scale", () => {
    expect(scoreSchema.parse(8)).toBe(80);
    expect(scoreSchema.parse("7.5")).toBe(75);
  });

  it("keeps 0-100 scores on the same scale", () => {
    expect(scoreSchema.parse(65)).toBe(65);
    expect(scoreSchema.parse(100)).toBe(100);
  });
});

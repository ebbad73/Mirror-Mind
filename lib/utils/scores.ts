export type ScoreCategory =
  | "clarity"
  | "evidence"
  | "empathy"
  | "biasAwareness"
  | "counterargumentHandling";

export function clampScore(score: number) {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function getScoreLabel(score: number) {
  const value = clampScore(score);
  if (value <= 30) return "Weak";
  if (value <= 55) return "Developing";
  if (value <= 75) return "Good";
  if (value <= 90) return "Strong";
  return "Excellent";
}

export function getScoreDescription(score: number, category: ScoreCategory) {
  const label = getScoreLabel(score);
  const descriptions: Record<ScoreCategory, Record<string, string>> = {
    clarity: {
      Weak: "The core claim is hard to separate from emotion or context.",
      Developing: "The claim is visible, but it needs sharper boundaries.",
      Good: "The claim is mostly clear and understandable.",
      Strong: "The claim is precise and easy to evaluate.",
      Excellent: "The claim is sharply framed with minimal ambiguity."
    },
    evidence: {
      Weak: "The argument mostly depends on assertion or assumption.",
      Developing: "Some support appears, but stronger evidence is needed.",
      Good: "The argument has reasonable support with a few gaps.",
      Strong: "The argument uses relevant evidence and clear support.",
      Excellent: "The argument is well supported and evidence-conscious."
    },
    empathy: {
      Weak: "The opposing view is barely represented or is weakened.",
      Developing: "The opposing view is acknowledged but thinly stated.",
      Good: "The argument shows a fair basic grasp of other perspectives.",
      Strong: "The opposing view is represented with care and nuance.",
      Excellent: "The argument treats other perspectives with notable fairness."
    },
    biasAwareness: {
      Weak: "Possible bias or one-sided framing is not acknowledged.",
      Developing: "Some bias indicators are visible but underexamined.",
      Good: "The argument notices several possible blind spots.",
      Strong: "The argument actively accounts for bias and uncertainty.",
      Excellent: "The argument shows mature awareness of its own limits."
    },
    counterargumentHandling: {
      Weak: "The strongest counterargument is not meaningfully addressed.",
      Developing: "A counterargument is present but not handled deeply.",
      Good: "The argument responds to the opposing view in a useful way.",
      Strong: "The strongest objection is handled with serious attention.",
      Excellent: "The argument engages counterarguments with intellectual honesty."
    }
  };

  return descriptions[category][label];
}

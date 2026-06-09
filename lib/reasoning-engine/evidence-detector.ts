import { countMatches } from "./text";

export const evidencePatterns = [
  /\bstud(?:y|ies)\b/i,
  /\bresearch\b/i,
  /\bsurvey\b/i,
  /\bdata\b/i,
  /\bstatistics?\b/i,
  /\bpercentage\b/i,
  /\breport\b/i,
  /\bexample\b/i,
  /\bcase\b/i,
  /\baccording to\b/i,
  /\b\d+(?:\.\d+)?%?\b/
];

export function detectEvidence(text: string) {
  const count = countMatches(text, evidencePatterns);
  const hasEvidence = count > 0;

  return {
    count,
    hasEvidence,
    notes: hasEvidence
      ? [
          "The argument includes evidence-like language. The Offline Reasoning Engine does not verify whether sources are real.",
          "Check source quality, sample size, context, and whether the evidence directly supports the claim."
        ]
      : [
          "Add concrete evidence such as data, examples, research, cases, or clearly named sources.",
          "Separate what is observed from what is assumed."
        ]
  };
}

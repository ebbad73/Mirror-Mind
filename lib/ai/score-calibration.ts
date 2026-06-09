import type { AnalysisJson, AnalyzeRequest } from "@/lib/validation/schemas";
import { clamp, splitSentences, tokenize } from "@/lib/reasoning-engine/text";

const reasonMarkers = [
  /\bbecause\b/i,
  /\bsince\b/i,
  /\btherefore\b/i,
  /\bfor example\b/i,
  /\bevidence\b/i,
  /\bdata\b/i,
  /\bstudy\b/i,
  /\bresearch\b/i
];

const evidenceMarkers = [
  /\b\d+(\.\d+)?%?\b/,
  /\bdata\b/i,
  /\bstudy\b/i,
  /\bstudies\b/i,
  /\bresearch\b/i,
  /\bsurvey\b/i,
  /\breport\b/i,
  /\bexample\b/i,
  /\bcase\b/i,
  /https?:\/\//i
];

const uncertaintyMarkers = [
  /\bmay\b/i,
  /\bmight\b/i,
  /\bcould\b/i,
  /\bsometimes\b/i,
  /\bdepends\b/i,
  /\blikely\b/i,
  /\bpossibly\b/i,
  /\bin some cases\b/i
];

const opposingMarkers = [
  /\bbut\b/i,
  /\bhowever\b/i,
  /\balthough\b/i,
  /\bon the other hand\b/i,
  /\bopponents?\b/i,
  /\bcounterargument\b/i,
  /\bcritics?\b/i
];

const absoluteMarkers = [
  /\balways\b/i,
  /\bnever\b/i,
  /\beveryone\b/i,
  /\bno one\b/i,
  /\bobviously\b/i,
  /\bclearly\b/i,
  /\bmust\b/i
];

const hostileMarkers = [
  /\bstupid\b/i,
  /\bridiculous\b/i,
  /\bidiot\b/i,
  /\bdumb\b/i,
  /\bnonsense\b/i
];

function countPatterns(text: string, patterns: RegExp[]) {
  return patterns.reduce((count, pattern) => count + (pattern.test(text) ? 1 : 0), 0);
}

function keywordOverlap(left: string, right: string) {
  const leftWords = new Set(tokenize(left).filter((word) => word.length > 5));
  const rightWords = tokenize(right).filter((word) => word.length > 5);
  if (leftWords.size === 0 || rightWords.length === 0) return 0;
  return rightWords.filter((word) => leftWords.has(word)).length / leftWords.size;
}

function average(numbers: number[]) {
  if (numbers.length === 0) return 0;
  return numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
}

export function calibrateAnalysisScores(
  analysis: AnalysisJson,
  input: Pick<AnalyzeRequest, "text">
): AnalysisJson {
  const text = input.text.trim();
  const sentences = splitSentences(text);
  const supportingReasonCount = analysis.supportingReasons.length;
  const evidenceMarkerCount = countPatterns(text, evidenceMarkers);
  const reasonMarkerCount = countPatterns(text, reasonMarkers);
  const uncertaintyCount = countPatterns(text, uncertaintyMarkers);
  const opposingCount = countPatterns(text, opposingMarkers);
  const absoluteCount = countPatterns(text, absoluteMarkers);
  const hostileCount = countPatterns(text, hostileMarkers);
  const counterargumentText = [
    analysis.strongestCounterargument.claim,
    ...analysis.strongestCounterargument.reasons
  ].join(" ");
  const counterOverlap = keywordOverlap(text, counterargumentText);
  const averageReasonStrength = average(
    analysis.supportingReasons.map((reason) => reason.strength)
  );

  const clarity = clamp(
    35 +
      Math.min(20, sentences.length * 4) +
      Math.min(18, supportingReasonCount * 7) +
      (analysis.mainClaim.length > 30 ? 12 : 0) +
      (reasonMarkerCount > 0 ? 10 : 0) -
      (text.length < 80 ? 12 : 0)
  );

  const evidence = clamp(
    25 +
      Math.min(32, evidenceMarkerCount * 12) +
      Math.min(18, averageReasonStrength / 5) -
      Math.min(25, analysis.evidenceNeeded.length * 7) +
      (analysis.evidenceNeeded.length === 0 ? 10 : 0)
  );

  const empathy = clamp(
    35 +
      Math.min(25, opposingCount * 12) +
      Math.min(20, counterOverlap * 70) +
      Math.min(15, uncertaintyCount * 5) -
      hostileCount * 22 -
      Math.max(0, absoluteCount - 1) * 7
  );

  const biasAwareness = clamp(
    40 +
      Math.min(20, uncertaintyCount * 7) +
      Math.min(18, opposingCount * 6) +
      Math.min(12, analysis.hiddenAssumptions.length * 3) -
      absoluteCount * 7 -
      hostileCount * 15
  );

  const counterargumentHandling = clamp(
    30 +
      Math.min(32, opposingCount * 14) +
      Math.min(24, counterOverlap * 90) +
      (analysis.strongestCounterargument.reasons.length >= 2 ? 8 : 0) -
      hostileCount * 18
  );

  return {
    ...analysis,
    supportingReasons: analysis.supportingReasons.map((reason) => ({
      ...reason,
      strength: clamp(
        35 +
          (reason.text.length > 45 ? 15 : 0) +
          (reason.assumptions.length > 0 ? 8 : 0) +
          (countPatterns(reason.text, evidenceMarkers) > 0 ? 18 : 0) +
          (countPatterns(reason.text, reasonMarkers) > 0 ? 8 : 0)
      )
    })),
    possibleFallacies: analysis.possibleFallacies.map((fallacy) => ({
      ...fallacy,
      confidence: clamp(fallacy.confidence)
    })),
    emotionalTone: {
      ...analysis.emotionalTone,
      intensity: clamp(
        analysis.emotionalTone.intensity +
          hostileCount * 8 +
          absoluteCount * 4 -
          uncertaintyCount * 3
      )
    },
    scores: {
      clarity,
      evidence,
      empathy,
      biasAwareness,
      counterargumentHandling
    }
  };
}

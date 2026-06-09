import { clamp } from "./text";

export function scoreAnalysis(args: {
  hasClaimMarker: boolean;
  hasReasonMarker: boolean;
  sentenceCount: number;
  textLength: number;
  evidenceCount: number;
  hasEmotionalClaims: boolean;
  hasOpposingView: boolean;
  hasUncertainty: boolean;
  hasExceptions: boolean;
  absoluteCount: number;
  insultCount: number;
}) {
  const clarity = clamp(
    50 +
      (args.hasClaimMarker ? 15 : 0) +
      (args.hasReasonMarker ? 10 : 0) +
      (args.sentenceCount > 1 ? 10 : 0) -
      (args.textLength < 80 ? 15 : 0)
  );

  const evidence = clamp(
    40 +
      (args.evidenceCount > 0 ? 15 : -15) +
      (args.evidenceCount > 1 ? 15 : 0) +
      (/\d/.test(String(args.evidenceCount)) && args.evidenceCount > 0 ? 5 : 0) -
      (args.hasEmotionalClaims ? 10 : 0)
  );

  const empathy = clamp(
    50 +
      (args.hasOpposingView ? 25 : 0) +
      (args.hasUncertainty ? 10 : 0) +
      (args.hasExceptions ? 10 : 0) -
      (args.insultCount > 0 ? 25 : 0) -
      (args.absoluteCount > 1 ? 10 : 0)
  );

  const biasAwareness = clamp(
    50 +
      (args.hasUncertainty ? 15 : 0) +
      (args.hasExceptions ? 15 : 0) +
      (args.hasOpposingView ? 10 : 0) -
      (args.absoluteCount > 0 ? 15 : 0)
  );

  const counterargumentHandling = clamp(
    40 + (args.hasOpposingView ? 30 : 0) + (args.hasExceptions ? 10 : 0)
  );

  return {
    clarity,
    evidence,
    empathy,
    biasAwareness,
    counterargumentHandling
  };
}

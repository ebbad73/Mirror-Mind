import type { AnalysisJson, AnalyzeRequest } from "@/lib/validation/schemas";
import { generateAssumptions } from "./assumption-generator";
import { detectBias } from "./bias-detector";
import { generateCounterargument } from "./counterargument-generator";
import { detectEvidence } from "./evidence-detector";
import { detectFallacies } from "./fallacy-detector";
import { extractClaim, hasClaimMarker } from "./claim-extractor";
import { extractReasons, hasReasonMarker } from "./reason-extractor";
import { scoreAnalysis } from "./scoring";
import { classifyTopic } from "./topic-classifier";
import { detectTone } from "./tone-detector";
import { splitSentences, toTitle } from "./text";

export function analyzeOffline(input: AnalyzeRequest): AnalysisJson {
  const topic = classifyTopic(input.text);
  const claim = extractClaim(input.text);
  const reasons = extractReasons(input.text);
  const evidence = detectEvidence(input.text);
  const fallacies = detectFallacies(input.text);
  const bias = detectBias(input.text);
  const tone = detectTone(input.text);
  const counterargument = generateCounterargument(topic);
  const assumptions = generateAssumptions({ claim, topic, reasons });
  const sentenceCount = splitSentences(input.text).length;
  const opposingView =
    bias.counterCount > 0 ||
    /\b(however|but|although|on the other hand|some may argue|opposing)\b/i.test(input.text);
  const insultCount = /\b(stupid|idiot|dumb|crazy|evil|lazy|ridiculous)\b/i.test(input.text)
    ? 1
    : 0;

  const scores = scoreAnalysis({
    hasClaimMarker: hasClaimMarker(input.text),
    hasReasonMarker: hasReasonMarker(input.text),
    sentenceCount,
    textLength: input.text.length,
    evidenceCount: evidence.count,
    hasEmotionalClaims: tone.intensity > 65,
    hasOpposingView: opposingView,
    hasUncertainty: bias.uncertaintyCount > 0,
    hasExceptions: bias.exceptionCount > 0,
    absoluteCount: bias.absoluteCount,
    insultCount
  });

  return {
    analysisVersion: 2,
    analysisMode: "Offline Reasoning Engine",
    title: toTitle(claim),
    summary:
      "This offline analysis uses rule-based reasoning patterns. It can be useful for reflection but may miss nuance. It does not verify factual sources.",
    mode: input.mode,
    mainClaim: claim,
    supportingReasons: reasons.map((reason, index) => ({
      id: `reason-${index + 1}`,
      text: reason,
      strength: Math.max(35, Math.min(85, scores.clarity - index * 8)),
      assumptions: assumptions.slice(index, index + 2)
    })),
    hiddenAssumptions: assumptions,
    evidenceNeeded: evidence.notes,
    possibleFallacies: fallacies,
    strongestCounterargument: counterargument,
    emotionalTone: tone,
    biasIndicators: bias.indicators,
    reflectionQuestions: [
      "What evidence would make you reduce confidence in this claim?",
      "Which exception or edge case is most important to consider?",
      "How would a thoughtful opponent explain their concern?",
      "Can the claim be narrowed so it keeps its strength but avoids overreach?"
    ],
    scores,
    argumentMap: {
      nodes: [
        {
          id: "claim-1",
          type: "claim",
          label: "Main claim",
          description: claim
        },
        ...reasons.slice(0, 2).map((reason, index) => ({
          id: `reason-${index + 1}`,
          type: "reason" as const,
          label: `Reason ${index + 1}`,
          description: reason
        })),
        {
          id: "assumption-1",
          type: "assumption",
          label: "Possible assumption",
          description: assumptions[0]
        },
        {
          id: "counter-1",
          type: "counterargument",
          label: "Strongest opposing view",
          description: counterargument.claim
        },
        {
          id: "gap-1",
          type: "evidence_gap",
          label: "Evidence gap",
          description: evidence.notes[0]
        },
        {
          id: "fallacy-1",
          type: "fallacy",
          label: fallacies[0].name,
          description: fallacies[0].explanation
        }
      ],
      edges: [
        ...reasons.slice(0, 2).map((_, index) => ({
          id: `edge-reason-${index + 1}`,
          source: `reason-${index + 1}`,
          target: "claim-1",
          label: "supports"
        })),
        {
          id: "edge-assumption-1",
          source: "assumption-1",
          target: "claim-1",
          label: "underlies"
        },
        {
          id: "edge-counter-1",
          source: "counter-1",
          target: "claim-1",
          label: "challenges"
        },
        {
          id: "edge-gap-1",
          source: "gap-1",
          target: "reason-1",
          label: "tests"
        },
        {
          id: "edge-fallacy-1",
          source: "fallacy-1",
          target: "claim-1",
          label: "qualifies"
        }
      ].filter((edge) =>
        ["claim-1", "reason-1", "reason-2", "assumption-1", "counter-1", "gap-1", "fallacy-1"].includes(
          edge.source
        )
      )
    }
  };
}

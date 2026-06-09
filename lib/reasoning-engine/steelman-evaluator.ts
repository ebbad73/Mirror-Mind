import type { SteelmanEvaluationJson } from "@/lib/validation/schemas";
import { clamp, tokenize } from "./text";

const mockingPattern = /\b(stupid|idiot|dumb|crazy|evil|lazy|ridiculous|just wants|doesn't care)\b/i;
const validConcernPattern = /\b(concern|valid|fair|unfair|risk|barrier|constraint|health|work|commut|family|emergency|cost|context|exception)\b/i;

function keywordOverlap(a: string, b: string) {
  const aTokens = new Set(tokenize(a).filter((token) => token.length > 3));
  const bTokens = new Set(tokenize(b).filter((token) => token.length > 3));
  if (bTokens.size === 0) return 0;
  let overlap = 0;
  for (const token of bTokens) {
    if (aTokens.has(token)) overlap += 1;
  }
  return overlap / bTokens.size;
}

export function evaluateSteelmanOffline(input: {
  userText: string;
  counterargument: string;
}): SteelmanEvaluationJson {
  const wordCount = tokenize(input.userText).length;
  const overlap = keywordOverlap(input.userText, input.counterargument);
  const respectful = !mockingPattern.test(input.userText);
  const hasValidConcern = validConcernPattern.test(input.userText);
  const hasOpposingCue = /\b(opposing|other side|they may argue|may argue|would argue|could argue)\b/i.test(
    input.userText
  );

  const empathyScore = clamp(
    25 +
      Math.round(overlap * 30) +
      (wordCount >= 35 ? 18 : 0) +
      (respectful ? 15 : -20) +
      (hasValidConcern ? 12 : 0) +
      (hasOpposingCue ? 10 : 0)
  );
  const passed = empathyScore >= 72;
  const missingElements = [
    ...(wordCount >= 35
      ? []
      : ["Add more detail about why a thoughtful person might hold the opposing view."]),
    ...(respectful ? [] : ["Avoid mocking or weakening the opposing side."]),
    ...(hasValidConcern ? [] : ["Mention at least one genuine concern from the opposing side."]),
    ...(overlap >= 0.16 ? [] : ["Include more of the strongest reasons from MirrorMind's counterargument."])
  ];

  return {
    passed,
    empathyScore,
    feedback: passed
      ? "This fairly represents the opposing side with respectful language and enough of their strongest concerns."
      : "This steelman is not fair enough yet. It should represent the opposing side's strongest concerns more directly and respectfully.",
    missingElements,
    improvedExample:
      "A stronger opposing view would say that the original claim may overlook genuine constraints, exceptions, or competing values. The opposing side may share the same goal but believe a more flexible or targeted approach would be fairer."
  };
}

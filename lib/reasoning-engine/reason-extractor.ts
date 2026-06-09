import { splitSentences, normalizeText } from "./text";

const reasonMarker = /\b(?:because|since|due to|as|the reason is|this shows|therefore|as a result)\b/i;

export function hasReasonMarker(text: string) {
  return reasonMarker.test(text);
}

export function extractReasons(text: string) {
  const sentences = splitSentences(text);
  const reasons: string[] = [];

  for (const sentence of sentences) {
    if (reasonMarker.test(sentence)) {
      const parts = sentence.split(reasonMarker).map(normalizeText).filter(Boolean);
      reasons.push(...parts.slice(1));
    } else if (sentences.length > 1 && sentence !== sentences[0]) {
      reasons.push(sentence);
    }
  }

  return reasons.length > 0 ? reasons.slice(0, 3) : ["The argument would be stronger if it stated its supporting reason more explicitly."];
}

import { normalizeText, splitSentences } from "./text";

const claimMarkers = [
  /\bshould\b/i,
  /\bmust\b/i,
  /\bneed(?:s)? to\b/i,
  /\bis harmful\b/i,
  /\bis wrong\b/i,
  /\bis necessary\b/i,
  /\bis better than\b/i,
  /\bought to\b/i
];

export function hasClaimMarker(text: string) {
  return claimMarkers.some((pattern) => pattern.test(text));
}

export function extractClaim(text: string) {
  const sentences = splitSentences(text);
  const marked = sentences.find((sentence) => hasClaimMarker(sentence));
  const candidate = marked ?? sentences[0] ?? text;
  const [beforeReasonMarker] = candidate.split(/\b(?:because|since|due to|as a result|therefore)\b/i);
  return normalizeText(beforeReasonMarker || candidate);
}

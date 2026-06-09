import { countMatches } from "./text";

const absolutePatterns = [/\balways\b/i, /\bnever\b/i, /\beveryone\b/i, /\bno one\b/i, /\ball\b/i];
const uncertaintyPatterns = [/\bmaybe\b/i, /\bpossibly\b/i, /\bmay\b/i, /\bmight\b/i, /\bI could be wrong\b/i];
const exceptionPatterns = [/\bexcept\b/i, /\bunless\b/i, /\bdepends\b/i, /\bcontext\b/i, /\bin some cases\b/i];
const counterPatterns = [/\bhowever\b/i, /\bon the other hand\b/i, /\bsome may argue\b/i, /\bopposing\b/i, /\bother side\b/i];

export function detectBias(text: string) {
  const absoluteCount = countMatches(text, absolutePatterns);
  const uncertaintyCount = countMatches(text, uncertaintyPatterns);
  const exceptionCount = countMatches(text, exceptionPatterns);
  const counterCount = countMatches(text, counterPatterns);
  const indicators: string[] = [];

  if (absoluteCount > 0) {
    indicators.push("Uses absolute language that may hide exceptions.");
  }
  if (uncertaintyCount === 0) {
    indicators.push("Does not clearly acknowledge uncertainty.");
  }
  if (exceptionCount === 0) {
    indicators.push("Does not name exceptions or context limits.");
  }
  if (counterCount === 0) {
    indicators.push("Does not directly represent the opposing view.");
  }

  return {
    absoluteCount,
    uncertaintyCount,
    exceptionCount,
    counterCount,
    indicators:
      indicators.length > 0
        ? indicators
        : ["Shows some awareness of uncertainty, exceptions, or opposing concerns."]
  };
}

export type FallacyDetection = {
  name: string;
  explanation: string;
  confidence: number;
};

const insults = /\b(stupid|idiot|dumb|crazy|evil|lazy|moron|trash|worthless)\b/i;

export function detectFallacies(text: string): FallacyDetection[] {
  const detections: FallacyDetection[] = [];

  if (/\b(always|never|everyone|no one|nobody|all|none)\b/i.test(text)) {
    detections.push({
      name: "Possible overgeneralization",
      explanation:
        "The argument uses absolute language that may extend a claim beyond the evidence provided.",
      confidence: 64
    });
  }

  if (/\beither\b.+\bor\b/i.test(text) || /\bonly (?:two|2) (?:options|choices|sides)\b/i.test(text)) {
    detections.push({
      name: "Possible false dilemma",
      explanation:
        "The framing may imply limited options when a mixed, conditional, or third approach could exist.",
      confidence: 58
    });
  }

  if (insults.test(text)) {
    detections.push({
      name: "Possible ad hominem",
      explanation:
        "The argument includes insulting language that may attack people instead of addressing the reasoning.",
      confidence: 72
    });
  }

  if (/\b(everyone believes|everyone knows|majority thinks|people say|popular opinion)\b/i.test(text)) {
    detections.push({
      name: "Possible appeal to popularity",
      explanation:
        "The argument may treat popularity or common belief as enough support for the claim.",
      confidence: 60
    });
  }

  if (/\b(collapse|disaster|destroy everything|everything will fail|slippery slope|lead to chaos)\b/i.test(text)) {
    detections.push({
      name: "Possible slippery slope",
      explanation:
        "The argument may predict a severe chain of consequences without showing each step.",
      confidence: 55
    });
  }

  return detections.length > 0
    ? detections.slice(0, 3)
    : [
        {
          name: "No obvious pattern detected",
          explanation:
            "The Offline Reasoning Engine did not detect a common fallacy pattern, but this is not proof the reasoning is sound.",
          confidence: 32
        }
      ];
}

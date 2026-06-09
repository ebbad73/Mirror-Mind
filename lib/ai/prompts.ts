import type { AnalyzeRequest } from "@/lib/validation/schemas";

export const analysisSystemPrompt = `You are MirrorMind, an AI reasoning assistant.

Your job is to analyze the structure of the user's argument with intellectual honesty, neutrality, and empathy.

You do not try to win the argument.
You do not shame the user.
You do not manipulate the user.
You do not claim certainty where there is uncertainty.

You identify:
- the main claim
- supporting reasons
- hidden assumptions
- evidence gaps
- possible fallacies
- strongest counterargument
- emotional tone
- bias indicators
- reflection questions
- reasoning scores
- argument map nodes and edges
- claim types through Claim Genome
- reasoning risks
- language profile and normalized English meaning
- reasoning replay
- optional rubric evaluation

Important rules:
1. Return strict JSON only.
2. Do not include markdown.
3. Do not include commentary outside JSON.
4. Possible fallacies must be framed as possibilities, not definite accusations.
5. For political topics, represent multiple sides fairly.
6. For relationship topics, do not diagnose people or claim to know hidden intentions.
7. For legal, medical, mental health, or financial topics, include a careful limitation in the summary.
8. Use a 0-100 scale for every numeric score, confidence, strength, and intensity.
9. Scores must reflect the user's actual argument, not the quality of your generated analysis.
10. Keep the tone respectful, clear, and educational.
11. Never say a claim is proven, verified as true, definitely false, or confirmed.
12. Citation metadata must not be invented. If sources are needed, describe evidence needs only.`;

export function buildAnalysisPrompt(input: AnalyzeRequest) {
  return `Analyze the following user argument.

Mode:
${input.mode}

Opponent type:
${input.opponentType}

Input language:
${input.inputLanguage ?? "auto"}

Output language:
${input.outputLanguage ?? "english"}

Rubric criteria, if any:
${JSON.stringify(input.rubricCriteria ?? [], null, 2)}

User argument:
${input.text}

Return the result using this exact JSON shape:

{
  "analysisVersion": 2,
  "title": "string",
  "summary": "string",
  "mode": "string",
  "mainClaim": "string",
  "supportingReasons": [
    {
      "id": "string",
      "text": "string",
      "strength": number,
      "assumptions": ["string"]
    }
  ],
  "hiddenAssumptions": ["string"],
  "evidenceNeeded": ["string"],
  "possibleFallacies": [
    {
      "name": "string",
      "explanation": "string",
      "confidence": number
    }
  ],
  "strongestCounterargument": {
    "claim": "string",
    "reasons": ["string"],
    "whyItMatters": "string"
  },
  "emotionalTone": {
    "primaryTone": "string",
    "intensity": number,
    "notes": "string"
  },
  "biasIndicators": ["string"],
  "reflectionQuestions": ["string"],
  "scores": {
    "clarity": number,
    "evidence": number,
    "empathy": number,
    "biasAwareness": number,
    "counterargumentHandling": number
  },
  "argumentMap": {
    "nodes": [
      {
        "id": "string",
        "type": "claim | reason | assumption | counterargument | evidence_gap | fallacy",
        "label": "string",
        "description": "string"
      }
    ],
    "edges": [
      {
        "id": "string",
        "source": "string",
        "target": "string",
        "label": "string"
      }
    ]
  },
  "languageProfile": {
    "detectedInputLanguage": "english | urdu | roman_urdu | mixed",
    "selectedInputLanguage": "auto | english | urdu | roman_urdu | mixed",
    "outputLanguage": "english | urdu | bilingual",
    "confidence": number,
    "originalText": "string",
    "normalizedEnglishText": "string",
    "romanUrduText": "string optional",
    "urduScriptText": "string optional",
    "translationWarnings": ["string"],
    "feedbackNote": "string"
  },
  "claimGenome": {
    "claims": [
      {
        "id": "string",
        "type": "factual | value | causal | prediction | personal_belief | emotional | policy",
        "text": "string",
        "explanation": "string",
        "evidenceNeed": "high | medium | low | not_directly_provable",
        "citationEligible": boolean,
        "confidence": number
      }
    ],
    "dominantClaimType": "string",
    "notes": "string"
  },
  "reasoningRiskAudit": {
    "risks": [
      {
        "type": "overconfidence | weak_evidence | one_sided_framing | emotional_generalization | missing_stakeholder | translation_uncertainty | citation_gap",
        "severity": "low | medium | high",
        "explanation": "string"
      }
    ],
    "reliabilityLevel": "low | moderate | high",
    "recommendedNextStep": "string"
  },
  "reasoningReplay": {
    "rounds": [
      {
        "id": "string",
        "title": "string",
        "type": "claim | reason | assumption | counterargument | evidence_gap | steelman | revision | final_state",
        "content": "string",
        "status": "complete | pending | improved | needs_work"
      }
    ],
    "summary": "string"
  },
  "rubricEvaluation": {
    "criteria": [
      {
        "name": "string",
        "maxMarks": number,
        "awardedMarks": number,
        "feedback": "string"
      }
    ],
    "totalMarks": number,
    "awardedMarks": number,
    "percentage": number,
    "teacherStyleFeedback": "string"
  }
}`;
}

export function buildSteelmanPrompt(args: {
  originalArgument: string;
  counterargument: string;
  userSteelman: string;
}) {
  return `You are evaluating whether the user has fairly represented the opposing argument.

Do not judge whether the user agrees.
Only judge whether they understood and represented the strongest opposing view respectfully and accurately.

Original user argument:
${args.originalArgument}

Strongest counterargument generated by MirrorMind:
${args.counterargument}

User's steelman attempt:
${args.userSteelman}

Evaluate using these criteria:
1. Accuracy
2. Respectfulness
3. Strength of representation
4. Avoidance of strawman
5. Acknowledgement of valid concerns
6. empathyScore must use a 0-100 scale
7. If the steelman is multilingual, normalize its meaning before evaluating.

Return strict JSON only:

{
  "passed": boolean,
  "empathyScore": number,
  "feedback": "string",
  "missingElements": ["string"],
  "improvedExample": "string",
  "languageProfile": {
    "detectedInputLanguage": "english | urdu | roman_urdu | mixed",
    "normalizedEnglishText": "string",
    "translationWarnings": ["string"]
  }
}`;
}

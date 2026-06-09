import { tokenize } from "./text";
import { topicKeywords, type ReasoningTopic } from "./templates";

export function classifyTopic(text: string): ReasoningTopic {
  const lower = text.toLowerCase();
  const tokens = new Set(tokenize(text));

  let bestTopic: ReasoningTopic = "general";
  let bestScore = 0;

  for (const [topic, keywords] of Object.entries(topicKeywords) as [
    ReasoningTopic,
    string[]
  ][]) {
    const score = keywords.reduce((total, keyword) => {
      if (keyword.includes(" ")) return total + (lower.includes(keyword) ? 2 : 0);
      return total + (tokens.has(keyword) ? 1 : 0);
    }, 0);

    if (score > bestScore) {
      bestScore = score;
      bestTopic = topic;
    }
  }

  return bestTopic;
}

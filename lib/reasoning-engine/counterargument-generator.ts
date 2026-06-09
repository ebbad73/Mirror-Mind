import { topicCounterarguments, type ReasoningTopic } from "./templates";

export function generateCounterargument(topic: ReasoningTopic) {
  return topicCounterarguments[topic] ?? topicCounterarguments.general;
}

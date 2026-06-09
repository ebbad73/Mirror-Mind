import type { ReasoningTopic } from "./templates";

export function generateAssumptions(args: {
  claim: string;
  topic: ReasoningTopic;
  reasons: string[];
}) {
  const assumptions = [
    `This argument may assume that "${args.claim}" follows from the reasons given.`,
    "This argument may assume that the relevant exceptions are less important than the main concern.",
    "This argument may assume that the preferred solution is more effective than available alternatives."
  ];

  if (args.topic === "education") {
    assumptions.push("This argument may assume that attendance or discipline reliably predicts learning outcomes.");
  }
  if (args.topic === "relationship") {
    assumptions.push("This argument may assume the other person's motives instead of only describing their actions.");
  }
  if (args.topic === "politics") {
    assumptions.push("This argument may assume one public value should outweigh competing values.");
  }

  return assumptions.slice(0, 4);
}

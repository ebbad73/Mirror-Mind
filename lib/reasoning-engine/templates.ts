export type ReasoningTopic =
  | "education"
  | "politics"
  | "relationship"
  | "technology"
  | "religion_philosophy"
  | "workplace"
  | "social_media"
  | "health"
  | "general";

export const topicKeywords: Record<ReasoningTopic, string[]> = {
  education: [
    "student",
    "university",
    "school",
    "class",
    "teacher",
    "professor",
    "attendance",
    "exam",
    "learning",
    "academic"
  ],
  politics: [
    "government",
    "policy",
    "election",
    "party",
    "law",
    "rights",
    "tax",
    "state",
    "political",
    "democracy"
  ],
  relationship: [
    "partner",
    "friend",
    "relationship",
    "marriage",
    "family",
    "trust",
    "conflict",
    "communication",
    "feelings"
  ],
  technology: [
    "ai",
    "algorithm",
    "software",
    "technology",
    "internet",
    "phone",
    "data",
    "automation"
  ],
  religion_philosophy: [
    "god",
    "religion",
    "faith",
    "morality",
    "ethics",
    "meaning",
    "truth",
    "philosophy"
  ],
  workplace: [
    "work",
    "job",
    "manager",
    "employee",
    "office",
    "salary",
    "career",
    "promotion"
  ],
  social_media: [
    "social media",
    "instagram",
    "tiktok",
    "facebook",
    "twitter",
    "x.com",
    "influencer",
    "viral"
  ],
  health: [
    "health",
    "medical",
    "doctor",
    "therapy",
    "mental",
    "illness",
    "medicine",
    "diagnosis"
  ],
  general: []
};

export const topicCounterarguments: Record<
  ReasoningTopic,
  { claim: string; reasons: string[]; whyItMatters: string }
> = {
  education: {
    claim:
      "A fair opposing view is that educational rules should account for different student circumstances, not only discipline.",
    reasons: [
      "Strict policies can ignore health issues, commuting problems, work obligations, caregiving, or emergencies.",
      "Attendance does not always equal learning; engagement and assessment quality may matter more.",
      "Flexible systems can still preserve standards while allowing justified exceptions."
    ],
    whyItMatters:
      "If this concern is valid, the original claim needs safeguards for fairness and context."
  },
  politics: {
    claim:
      "A fair opposing view is that the political claim may prioritize one value while underweighting another legitimate public concern.",
    reasons: [
      "Different groups may experience the policy's costs and benefits unevenly.",
      "Political tradeoffs often involve competing rights, resources, risks, or long-term effects.",
      "A neutral analysis should compare alternatives rather than assume one side has the full answer."
    ],
    whyItMatters:
      "Political reasoning is strongest when it treats multiple sides fairly and names tradeoffs clearly."
  },
  relationship: {
    claim:
      "A fair opposing view is that the other person may have a reasonable concern that has not been fully heard.",
    reasons: [
      "Conflict often includes unmet needs, unclear expectations, or different interpretations of the same event.",
      "The other side may be reacting to impact rather than intent.",
      "A better next step may be clarifying assumptions instead of assigning motives."
    ],
    whyItMatters:
      "Relationship reflection should support communication without diagnosing or claiming certainty about another person's mind."
  },
  technology: {
    claim:
      "A fair opposing view is that technology can create benefits while still requiring safeguards and accountability.",
    reasons: [
      "The impact may depend on how the tool is designed, governed, and used.",
      "Risks such as privacy, bias, dependency, or misuse may be unevenly distributed.",
      "A narrow ban or broad endorsement may miss better middle-ground policies."
    ],
    whyItMatters:
      "Technology arguments improve when they distinguish the tool, its incentives, and its real-world deployment."
  },
  religion_philosophy: {
    claim:
      "A fair opposing view is that the claim may depend on premises about meaning, morality, or truth that not everyone shares.",
    reasons: [
      "Reasonable people may start from different metaphysical or ethical assumptions.",
      "The argument may need to separate personal conviction from publicly persuasive reasoning.",
      "Abstract claims often require definitions before they can be evaluated."
    ],
    whyItMatters:
      "Philosophical reasoning becomes stronger when its starting assumptions are explicit."
  },
  workplace: {
    claim:
      "A fair opposing view is that workplace decisions should balance performance, fairness, incentives, and human constraints.",
    reasons: [
      "Employees and managers may have different information, pressures, or responsibilities.",
      "A rule that improves efficiency can still create morale, equity, or retention costs.",
      "Clear expectations and due process may matter as much as the desired outcome."
    ],
    whyItMatters:
      "Workplace arguments are stronger when they consider both organizational goals and individual impact."
  },
  social_media: {
    claim:
      "A fair opposing view is that social media's harms depend on usage patterns, incentives, and personal context.",
    reasons: [
      "It can damage attention or relationships for some users while helping others maintain connection or find support.",
      "The platform design, not only user choice, may shape the outcome.",
      "A balanced view should compare harms with benefits and practical moderation strategies."
    ],
    whyItMatters:
      "This avoids treating a broad technology as uniformly good or bad."
  },
  health: {
    claim:
      "A fair opposing view is that health-related claims need caution because personal experience may not generalize.",
    reasons: [
      "Medical and mental health situations vary widely between people.",
      "Evidence quality and professional context matter before drawing conclusions.",
      "A claim can be useful for reflection while still requiring qualified guidance."
    ],
    whyItMatters:
      "Health topics are high-stakes and should not be treated as definitive advice."
  },
  general: {
    claim:
      "A fair opposing view is that the argument may treat a complex issue as simpler than it is.",
    reasons: [
      "There may be exceptions, tradeoffs, or affected groups the original claim does not fully consider.",
      "The same goal might be served by a narrower or more flexible approach.",
      "The evidence needed to justify the conclusion may be stronger than the argument currently provides."
    ],
    whyItMatters:
      "If this counterargument is right, the original position needs more nuance before becoming a broad conclusion."
  }
};

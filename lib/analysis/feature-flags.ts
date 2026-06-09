export const featureFlags = {
  claimGenome: process.env.NEXT_PUBLIC_ENABLE_CLAIM_GENOME !== "false",
  evidenceTriangulation:
    process.env.NEXT_PUBLIC_ENABLE_EVIDENCE_TRIANGULATION !== "false",
  revisionTimeline: process.env.NEXT_PUBLIC_ENABLE_REVISION_TIMELINE !== "false",
  reasoningReplay: process.env.NEXT_PUBLIC_ENABLE_REASONING_REPLAY !== "false",
  reasoningRiskAudit: process.env.NEXT_PUBLIC_ENABLE_REASONING_RISK_AUDIT !== "false",
  bilingualMode: process.env.NEXT_PUBLIC_ENABLE_BILINGUAL_MODE !== "false",
  rubricMode: process.env.NEXT_PUBLIC_ENABLE_RUBRIC_MODE !== "false"
};

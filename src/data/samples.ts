import type { ClaimResult, Decision, Triage } from "../types";
import { applyGuardrails, assessClaim, needsRoute, preserveReview, verifyTriage } from "../lib/assess";
import { SAMPLE_CLAIMS } from "./claims";

/**
 * Recorded sample runs, written by hand to show what the agents return for each sample claim.
 * They are NOT live model output. The UI labels them as recorded whenever they are shown.
 * The deterministic parts (verification, guardrails, routing) are computed with the real code.
 */
const RAW: Record<string, { triage: Triage; decision?: Decision }> = {
  "CLM-001": {
    triage: {
      claim_id: "CLM-001", risk_level: "CRITICAL", confidence: 0.9, missing_documents: [], human_review_required: true,
      flagged_metrics: [
        { metric: "fraud_risk_score", value: 82, threshold: 50, direction: "above" },
        { metric: "damage_vs_estimate_match", value: 52, threshold: 70, direction: "below" },
      ],
      evidence_summary: "The fraud risk score is far above its limit and the repair estimate matches the damage poorly. All four expected documents are on file.",
    },
    decision: {
      claim_id: "CLM-001", recommended_action: "INVESTIGATE", confidence: 0.88, urgency: "IMMEDIATE", human_review_required: true,
      reasoning: "A high fraud score together with a weak damage-to-estimate match is the pattern that calls for investigation before any payment is made.",
      next_steps: [
        "Assign the claim to the special investigations unit",
        "Ask the repair shop for its inspection photos and invoice",
        "Compare the police report with the claimant's account of the collision",
      ],
    },
  },
  "CLM-002": {
    triage: {
      claim_id: "CLM-002", risk_level: "NORMAL", confidence: 0.95, missing_documents: [], human_review_required: false, flagged_metrics: [],
      evidence_summary: "All four metrics are inside their limits and the documents expected for water damage are on file.",
    },
  },
  "CLM-003": {
    triage: {
      claim_id: "CLM-003", risk_level: "WARNING", confidence: 0.8, human_review_required: true,
      missing_documents: ["theft_loss_statement"],
      flagged_metrics: [
        { metric: "completeness", value: 60, threshold: 80, direction: "below" },
        { metric: "damage_vs_estimate_match", value: 0, threshold: 70, direction: "below" },
      ],
      evidence_summary: "The file is only 60% complete and has no damage estimate. Fraud risk is high-normal but inside its limit.",
    },
    decision: {
      claim_id: "CLM-003", recommended_action: "REQUEST DOCUMENTS", confidence: 0.82, urgency: "WITHIN_48H", human_review_required: true,
      reasoning: "The missing paperwork is the main problem, so the next move is to ask for it rather than to investigate.",
      next_steps: [
        "Ask the claimant for a signed theft loss statement",
        "Run triage again when the documents arrive",
        "Hold payment until completeness is back above 80%",
      ],
    },
  },
  "CLM-004": {
    triage: {
      claim_id: "CLM-004", risk_level: "NORMAL", confidence: 0.96, missing_documents: [], human_review_required: false, flagged_metrics: [],
      evidence_summary: "Every metric is inside its limit, the fraud score is low and the fire department report is on file.",
    },
  },
  "CLM-005": {
    triage: {
      claim_id: "CLM-005", risk_level: "WARNING", confidence: 0.8, missing_documents: [], human_review_required: true,
      flagged_metrics: [
        { metric: "fraud_risk_score", value: 58, threshold: 50, direction: "above" },
        { metric: "damage_vs_estimate_match", value: 64, threshold: 70, direction: "below" },
      ],
      evidence_summary: "Fraud risk is a little over its limit and the estimate is below the minimum match. Documents are complete.",
    },
    decision: {
      claim_id: "CLM-005", recommended_action: "INVESTIGATE", confidence: 0.78, urgency: "WITHIN_48H", human_review_required: true,
      reasoning: "Both flags are modest, but together they justify a closer look before the claim is paid.",
      next_steps: [
        "Review the repair estimate against the photos",
        "Check the claimant's prior claims history",
        "Decide whether to escalate to investigators",
      ],
    },
  },
};

export function recordedRun(claimId: string): ClaimResult | null {
  const claim = SAMPLE_CLAIMS.find((c) => c.claim_id === claimId);
  const raw = RAW[claimId];
  if (!claim || !raw) return null;
  const truth = assessClaim(claim);
  const verification = verifyTriage(raw.triage, truth);
  const { triage, notes } = applyGuardrails(raw.triage, truth);
  const routed = needsRoute(triage);
  const decision = routed && raw.decision ? preserveReview(triage, raw.decision, notes) : null;
  return {
    claim_id: claimId, claim: truth, triage, verification, guardrails: notes, routed, decision,
    trace: [], model: "recorded sample", elapsed_ms: 0,
  };
}

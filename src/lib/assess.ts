import type { Assessment, Claim, Decision, Flag, Triage, Verification } from "../types";

/** Deterministic threshold check. Same logic as the Python `assess_claim` tool. */
export function assessClaim(claim: Claim): Assessment {
  const all_metrics: Assessment["all_metrics"] = {};
  const flags: Flag[] = [];
  for (const [metric, reading] of Object.entries(claim.metrics)) {
    const { min, max } = claim.thresholds[metric];
    const in_spec = reading.value >= min && reading.value <= max;
    all_metrics[metric] = { value: reading.value, unit: reading.unit, min, max, in_spec };
    if (!in_spec) {
      const deviation =
        reading.value > max
          ? `${(((reading.value - max) / max) * 100).toFixed(1)}% above max`
          : `${(((min - reading.value) / min) * 100).toFixed(1)}% below min`;
      flags.push({ metric, value: reading.value, unit: reading.unit, threshold_min: min, threshold_max: max, deviation });
    }
  }
  return {
    claim_id: claim.claim_id, type: claim.type, claimant: claim.claimant, date_filed: claim.date_filed,
    status: claim.status, documents_submitted: claim.documents_submitted, flags, all_metrics,
  };
}

export function needsRoute(t: Triage): boolean {
  return t.risk_level !== "NORMAL" || t.human_review_required || t.missing_documents.length > 0;
}

export function verifyTriage(t: Triage, truth: Assessment): Verification {
  const tool = new Set(truth.flags.map((f) => f.metric));
  const agent = new Set(t.flagged_metrics.map((f) => f.metric));
  const missed = [...tool].filter((m) => !agent.has(m)).sort();
  const extra = [...agent].filter((m) => !tool.has(m)).sort();
  return {
    tool_flagged: [...tool].sort(), agent_flagged: [...agent].sort(),
    missed_by_agent: missed, not_flagged_by_tool: extra, consistent: missed.length === 0 && extra.length === 0,
  };
}

/** Safety rules that never depend on the model being right. */
export function applyGuardrails(t: Triage, truth: Assessment): { triage: Triage; notes: string[] } {
  const notes: string[] = [];
  const triage: Triage = { ...t };
  const names = new Set(truth.flags.map((f) => f.metric));
  if (truth.flags.length > 0 && triage.risk_level === "NORMAL") {
    triage.risk_level = "WARNING";
    notes.push("Triage said NORMAL but the assessment tool found out-of-range metrics: raised to WARNING.");
  }
  if ((names.has("fraud_risk_score") || truth.flags.length >= 2) && !triage.human_review_required) {
    triage.human_review_required = true;
    notes.push("Human review forced on: fraud risk above threshold or multiple metrics out of range.");
  }
  return { triage, notes };
}

export function preserveReview(triage: Triage, decision: Decision, notes: string[]): Decision {
  if (triage.human_review_required && !decision.human_review_required) {
    notes.push("Decision Agent dropped the human-review requirement: restored.");
    return { ...decision, human_review_required: true };
  }
  return decision;
}

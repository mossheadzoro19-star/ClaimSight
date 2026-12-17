import { describe, expect, it } from "vitest";
import { SAMPLE_CLAIMS, buildCustomClaim } from "../data/claims";
import { recordedRun } from "../data/samples";
import { applyGuardrails, assessClaim, needsRoute, preserveReview, verifyTriage } from "./assess";
import type { Triage } from "../types";

const claim = (id: string) => SAMPLE_CLAIMS.find((c) => c.claim_id === id)!;

describe("assessClaim (matches the Python assess_claim tool)", () => {
  it("flags CLM-001 fraud and damage match with the original deviations", () => {
    const a = assessClaim(claim("CLM-001"));
    expect(a.flags.map((f) => f.metric).sort()).toEqual(["damage_vs_estimate_match", "fraud_risk_score"]);
    expect(a.flags.find((f) => f.metric === "fraud_risk_score")!.deviation).toBe("64.0% above max");
    expect(a.flags.find((f) => f.metric === "damage_vs_estimate_match")!.deviation).toBe("25.7% below min");
  });
  it("finds no flags on clean claims", () => {
    expect(assessClaim(claim("CLM-002")).flags).toEqual([]);
    expect(assessClaim(claim("CLM-004")).flags).toEqual([]);
  });
  it("treats boundary values as in range", () => {
    const c = buildCustomClaim("auto_collision", ["photos"], { completeness: 80, damage_vs_estimate_match: 70, fraud_risk_score: 50, policy_coverage_match: 85 });
    expect(assessClaim(c).flags).toEqual([]);
  });
});

describe("guardrails", () => {
  const normal: Triage = { claim_id: "CLM-001", risk_level: "NORMAL", confidence: 0.9, flagged_metrics: [], missing_documents: [], evidence_summary: "", human_review_required: false };
  it("raises a wrongly normal triage and forces human review", () => {
    const truth = assessClaim(claim("CLM-001"));
    const { triage, notes } = applyGuardrails(normal, truth);
    expect(triage.risk_level).toBe("WARNING");
    expect(triage.human_review_required).toBe(true);
    expect(notes).toHaveLength(2);
    expect(verifyTriage(normal, truth).consistent).toBe(false);
  });
  it("routes anything that is not a clean claim", () => {
    expect(needsRoute(normal)).toBe(false);
    expect(needsRoute({ ...normal, missing_documents: ["photos"] })).toBe(true);
  });
  it("restores a dropped human-review requirement", () => {
    const notes: string[] = [];
    const d = preserveReview({ ...normal, human_review_required: true }, { claim_id: "x", recommended_action: "APPROVE", confidence: 1, reasoning: "", next_steps: [], urgency: "STANDARD", human_review_required: false }, notes);
    expect(d.human_review_required).toBe(true);
    expect(notes).toHaveLength(1);
  });
});

describe("recorded runs", () => {
  it("are consistent with the deterministic tool for every sample claim", () => {
    for (const c of SAMPLE_CLAIMS) {
      const run = recordedRun(c.claim_id)!;
      expect(run.verification.consistent, c.claim_id).toBe(true);
      expect(run.routed, c.claim_id).toBe(run.decision !== null);
    }
  });
  it("route flagged claims and close clean ones", () => {
    expect(recordedRun("CLM-001")!.decision!.recommended_action).toBe("INVESTIGATE");
    expect(recordedRun("CLM-002")!.decision).toBeNull();
    expect(recordedRun("CLM-004")!.routed).toBe(false);
    expect(recordedRun("CLM-003")!.decision!.recommended_action).toBe("REQUEST DOCUMENTS");
  });
});

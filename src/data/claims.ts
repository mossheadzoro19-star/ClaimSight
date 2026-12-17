import type { Claim } from "../types";

const LIMITS = {
  completeness: { min: 80, max: 100 },
  damage_vs_estimate_match: { min: 70, max: 100 },
  fraud_risk_score: { min: 0, max: 50 },
  policy_coverage_match: { min: 85, max: 100 },
};

export const CANONICAL_THRESHOLDS = LIMITS;
export const METRIC_UNITS: Record<string, string> = {
  completeness: "%", damage_vs_estimate_match: "%", fraud_risk_score: "score", policy_coverage_match: "%",
};
export const DOC_TYPES = [
  "police_report", "photos", "repair_estimate", "medical_report", "inventory_list",
  "plumber_report", "fire_department_report", "vehicle_registration",
];
export const CLAIM_TYPES = ["auto_collision", "auto_theft", "property_water_damage", "property_fire"];

const m = (completeness: number, damage: number, fraud: number, coverage: number): Claim["metrics"] => ({
  completeness: { value: completeness, unit: "%" },
  damage_vs_estimate_match: { value: damage, unit: "%" },
  fraud_risk_score: { value: fraud, unit: "score" },
  policy_coverage_match: { value: coverage, unit: "%" },
});

// Synthetic sample claims (same data as the original Foundry project).
export const SAMPLE_CLAIMS: Claim[] = [
  { claim_id: "CLM-001", type: "auto_collision", claimant: "Maria Torres", date_filed: "2026-05-01", status: "critical",
    documents_submitted: ["police_report", "photos", "repair_estimate", "medical_report"], metrics: m(100, 52, 82, 95), thresholds: LIMITS },
  { claim_id: "CLM-002", type: "property_water_damage", claimant: "James Chen", date_filed: "2026-04-28", status: "normal",
    documents_submitted: ["photos", "plumber_report", "repair_estimate", "inventory_list"], metrics: m(100, 88, 15, 98), thresholds: LIMITS },
  { claim_id: "CLM-003", type: "auto_theft", claimant: "Robert Kim", date_filed: "2026-05-03", status: "warning",
    documents_submitted: ["police_report", "vehicle_registration"], metrics: m(60, 0, 45, 90), thresholds: LIMITS },
  { claim_id: "CLM-004", type: "property_fire", claimant: "Sarah Williams", date_filed: "2026-04-25", status: "normal",
    documents_submitted: ["fire_department_report", "photos", "repair_estimate", "inventory_list"], metrics: m(100, 91, 12, 100), thresholds: LIMITS },
  { claim_id: "CLM-005", type: "auto_collision", claimant: "David Okafor", date_filed: "2026-05-05", status: "warning",
    documents_submitted: ["police_report", "photos", "repair_estimate"], metrics: m(85, 64, 58, 92), thresholds: LIMITS },
];

export function buildCustomClaim(type: string, documents: string[], values: Record<string, number>): Claim {
  return {
    claim_id: "CUSTOM", type, claimant: "Demo user", date_filed: "n/a", status: "n/a",
    documents_submitted: documents,
    metrics: Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { value: v, unit: METRIC_UNITS[k] }])),
    thresholds: LIMITS,
  };
}

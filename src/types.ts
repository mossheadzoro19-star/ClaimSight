// The API contract. The future Supabase Edge Function must return exactly a `ClaimResult`.

export type RiskLevel = "NORMAL" | "WARNING" | "CRITICAL";
export type Action = "APPROVE" | "REQUEST DOCUMENTS" | "INVESTIGATE" | "DENY";
export type Urgency = "IMMEDIATE" | "WITHIN_48H" | "STANDARD";

export interface Claim {
  claim_id: string;
  type: string;
  claimant: string;
  date_filed: string;
  status: string;
  documents_submitted: string[];
  metrics: Record<string, { value: number; unit: string }>;
  thresholds: Record<string, { min: number; max: number }>;
}

export interface AssessedMetric { value: number; unit: string; min: number; max: number; in_spec: boolean }
export interface Flag { metric: string; value: number; unit: string; threshold_min: number; threshold_max: number; deviation: string }

export interface Assessment {
  claim_id: string; type: string; claimant: string; date_filed: string; status: string;
  documents_submitted: string[]; flags: Flag[]; all_metrics: Record<string, AssessedMetric>;
}

export interface FlaggedMetric { metric: string; value: number; threshold: number; direction: string }

export interface Triage {
  claim_id: string; risk_level: RiskLevel; confidence: number; flagged_metrics: FlaggedMetric[];
  missing_documents: string[]; evidence_summary: string; human_review_required: boolean;
}

export interface Decision {
  claim_id: string; recommended_action: Action; confidence: number; reasoning: string;
  next_steps: string[]; urgency: Urgency; human_review_required: boolean;
}

export interface Verification {
  tool_flagged: string[]; agent_flagged: string[]; missed_by_agent: string[];
  not_flagged_by_tool: string[]; consistent: boolean;
}

export interface TraceEntry { agent: string; event: string; detail: string; ms: number }

export interface ClaimResult {
  claim_id: string; claim: Assessment; triage: Triage; verification: Verification; guardrails: string[];
  routed: boolean; decision: Decision | null; trace: TraceEntry[]; model: string; elapsed_ms: number;
}

export type AssessRequest = { claim_id: string } | { claim: Claim };

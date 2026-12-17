import { useMemo, useState } from "react";
import { ApiError, MODE, assess, type AssessOutcome } from "../api";
import { assessClaim } from "../lib/assess";
import { CANONICAL_THRESHOLDS, CLAIM_TYPES, DOC_TYPES, SAMPLE_CLAIMS, buildCustomClaim } from "../data/claims";
import { label, sentence, words } from "../lib/format";
import type { AssessRequest } from "../types";
import { ClaimSheet } from "./ClaimSheet";
import { DecisionPanel, RoutingSlip, RunDetails, TriagePanel } from "./Results";

const CUSTOM_RUNS_PER_VISIT = 3;
type Tab = "samples" | "custom";

function useRun() {
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<(AssessOutcome & { id: number }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async (req: AssessRequest) => {
    setBusy(true);
    setError(null);
    try {
      const o = await assess(req);
      setOutcome({ ...o, id: Date.now() });
    } catch (e) {
      setOutcome(null);
      setError(e instanceof ApiError ? e.message : "The assessment did not finish. Run the claim again.");
    } finally {
      setBusy(false);
    }
  };
  const clear = () => { setOutcome(null); setError(null); };
  return { busy, outcome, error, run, clear };
}

function Outcome({ run, loadingText }: { run: ReturnType<typeof useRun>; loadingText: string }) {
  const { busy, outcome, error } = run;
  return (
    <div aria-live="polite">
      {busy && <p className="loading">{loadingText}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {outcome && !busy && (
        <div className="results" key={outcome.id}>
          {outcome.notice && <p className="notice" role="status">{outcome.notice}</p>}
          <RoutingSlip res={outcome.result} />
          <TriagePanel res={outcome.result} />
          <DecisionPanel res={outcome.result} />
          <RunDetails res={outcome.result} />
        </div>
      )}
    </div>
  );
}

function SampleClaims() {
  const [id, setId] = useState(SAMPLE_CLAIMS[0].claim_id);
  const r = useRun();
  const claim = SAMPLE_CLAIMS.find((c) => c.claim_id === id)!;
  return (
    <div className="desk">
      <fieldset className="queue">
        <legend className="queue-title">Claim queue</legend>
        {SAMPLE_CLAIMS.map((c) => (
          <label className="q-item" key={c.claim_id}>
            <input type="radio" name="claim" value={c.claim_id} checked={id === c.claim_id} onChange={() => { setId(c.claim_id); r.clear(); }} />
            <span className="q-id">{c.claim_id}</span>
            <span className="q-kind">{sentence(c.type)}</span>
          </label>
        ))}
      </fieldset>
      <div>
        <ClaimSheet a={assessClaim(claim)} />
        <button className="btn" disabled={r.busy} onClick={() => r.run({ claim_id: id })}>
          {r.busy ? "Assessing..." : "Run assessment"}
        </button>
        <Outcome run={r} loadingText="The triage agent is reading the claim..." />
      </div>
    </div>
  );
}

function CustomClaim() {
  const [type, setType] = useState(CLAIM_TYPES[0]);
  const [docs, setDocs] = useState<string[]>(["photos"]);
  const [vals, setVals] = useState<Record<string, number>>({
    completeness: 50, damage_vs_estimate_match: 50, fraud_risk_score: 30, policy_coverage_match: 50,
  });
  const [used, setUsed] = useState(0);
  const r = useRun();
  const claim = useMemo(() => buildCustomClaim(type, docs, vals), [type, docs, vals]);
  const left = CUSTOM_RUNS_PER_VISIT - used;
  const needsLive = MODE !== "live";
  return (
    <div className="custom">
      <div>
        <div className="field">
          <label htmlFor="ctype">Claim type</label>
          <select id="ctype" value={type} onChange={(e) => setType(e.target.value)}>
            {CLAIM_TYPES.map((t) => <option key={t} value={t}>{sentence(t)}</option>)}
          </select>
        </div>
        <fieldset className="field">
          <legend>Documents on file</legend>
          {DOC_TYPES.map((d) => (
            <label className="check-row" key={d}>
              <input type="checkbox" checked={docs.includes(d)} onChange={(e) => setDocs(e.target.checked ? [...docs, d] : docs.filter((x) => x !== d))} />
              {words(d)}
            </label>
          ))}
        </fieldset>
        {Object.entries(CANONICAL_THRESHOLDS).map(([m, th]) => (
          <div className="field" key={m}>
            <label htmlFor={`m-${m}`}>{label(m)} (allowed {th.min} to {th.max}): {vals[m]}</label>
            <input id={`m-${m}`} type="range" min={0} max={100} value={vals[m]} onChange={(e) => setVals({ ...vals, [m]: Number(e.target.value) })} />
          </div>
        ))}
      </div>
      <div>
        <ClaimSheet a={assessClaim({ ...claim, claim_id: "Your claim" })} heading="Your claim" />
        <button className="btn" disabled={r.busy || left <= 0 || needsLive} onClick={() => { setUsed(used + 1); r.run({ claim }); }}>
          {r.busy ? "Assessing..." : "Run assessment"}
        </button>
        {needsLive ? (
          <p className="notice">Running your own claim needs the live agents, which are not connected yet. The gauges above already update as you change the values.</p>
        ) : (
          <p className="loading">{Math.max(0, left)} of {CUSTOM_RUNS_PER_VISIT} runs left this visit. The limit keeps the free demo available for everyone.</p>
        )}
        <Outcome run={r} loadingText="The agents are working on your claim..." />
      </div>
    </div>
  );
}

export function Desk() {
  const [tab, setTab] = useState<Tab>("samples");
  return (
    <div id="try">
      <div className="tabs" role="tablist" aria-label="Claim source">
        <button role="tab" className="tab" id="tab-samples" aria-selected={tab === "samples"} aria-controls="panel-samples" onClick={() => setTab("samples")}>Sample claims</button>
        <button role="tab" className="tab" id="tab-custom" aria-selected={tab === "custom"} aria-controls="panel-custom" onClick={() => setTab("custom")}>Your own claim</button>
      </div>
      <div role="tabpanel" id="panel-samples" aria-labelledby="tab-samples" hidden={tab !== "samples"}><SampleClaims /></div>
      <div role="tabpanel" id="panel-custom" aria-labelledby="tab-custom" hidden={tab !== "custom"}><CustomClaim /></div>
    </div>
  );
}

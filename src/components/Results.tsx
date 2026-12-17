import type { ClaimResult } from "../types";
import { label, pct, sentence, words } from "../lib/format";

const RISK_TONE = { NORMAL: "green", WARNING: "amber", CRITICAL: "red" } as const;
const ACTION_TONE = { APPROVE: "green", "REQUEST DOCUMENTS": "amber", INVESTIGATE: "red", DENY: "red" } as const;

const agentSeconds = (res: ClaimResult, agent: string): string | null => {
  const ms = res.trace.filter((t) => t.agent === agent).reduce((n, t) => n + t.ms, 0);
  return ms > 0 ? `${(ms / 1000).toFixed(1)}s` : null;
};

export function RoutingSlip({ res }: { res: ClaimResult }) {
  const { triage: t, decision: d } = res;
  const review = d ? d.human_review_required : t.human_review_required;
  const tSec = agentSeconds(res, "claims-triage-agent");
  const dSec = agentSeconds(res, "claims-decision-agent");
  const stations = [
    { name: "Triage agent", out: sentence(t.risk_level), note: [`${pct(t.confidence)} confident`, tSec].filter(Boolean).join(", "), skip: false },
    { name: "Routing", out: res.routed ? "Flagged" : "Closed", note: res.routed ? "Passed to the decision agent" : "Clean claim, nothing more to do", skip: false },
    { name: "Decision agent", out: d ? sentence(d.recommended_action) : "Not needed", note: d ? [`${pct(d.confidence)} confident`, dSec].filter(Boolean).join(", ") : "Skipped for a clean claim", skip: !d },
    { name: "Adjuster", out: review ? "Review required" : "Optional review", note: review ? "A person decides" : "Nothing flagged", skip: false },
  ];
  return (
    <div className="slip">
      {stations.map((s) => (
        <div className={`stn${s.skip ? " skip" : ""}`} key={s.name}>
          <p className="stn-name">{s.name}</p>
          <p className="stn-out">{s.out}</p>
          <p className="stn-note">{s.note}</p>
        </div>
      ))}
    </div>
  );
}

export function TriagePanel({ res }: { res: ClaimResult }) {
  const t = res.triage;
  const v = res.verification;
  return (
    <section className="panel">
      <div>
        <div className={`stamp ${RISK_TONE[t.risk_level]}`} role="status">
          <p className="stamp-main">{sentence(t.risk_level)}</p>
          <p className="stamp-sub">{pct(t.confidence)} confidence</p>
        </div>
      </div>
      <div>
        <h3>What the triage agent found</h3>
        <p className="note">{t.evidence_summary}</p>
        {t.flagged_metrics.length > 0 && (
          <ul className="facts">
            {t.flagged_metrics.map((f) => (
              <li key={f.metric}>
                <b>{label(f.metric)}</b> is {f.value}, {f.direction} the limit of {f.threshold}
              </li>
            ))}
          </ul>
        )}
        {t.missing_documents.length > 0 && (
          <>
            <p className="label">Documents missing</p>
            <ul className="chips warn">
              {t.missing_documents.map((m) => (
                <li key={m}>{words(m)}</li>
              ))}
            </ul>
          </>
        )}
        {v.consistent ? (
          <p className="check ok">The flagged metrics match what the assess_claim tool found.</p>
        ) : (
          <p className="check warn">
            The agent and the assess_claim tool disagree. Missed by the agent: {v.missed_by_agent.map(words).join(", ") || "none"}. Not flagged by
            the tool: {v.not_flagged_by_tool.map(words).join(", ") || "none"}.
          </p>
        )}
        {res.guardrails.map((g) => (
          <p className="guard" key={g}>
            Safety rule applied: {g}
          </p>
        ))}
      </div>
    </section>
  );
}

export function DecisionPanel({ res }: { res: ClaimResult }) {
  const d = res.decision;
  if (!d) {
    return (
      <section className="panel">
        <div>
          <div className="stamp green" role="status">
            <p className="stamp-main">No action</p>
            <p className="stamp-sub">Clean claim</p>
          </div>
        </div>
        <div>
          <h3>Nothing to decide</h3>
          <p className="note">Every metric is within range and the documents are complete, so the claim did not need the decision agent.</p>
        </div>
      </section>
    );
  }
  return (
    <section className="panel">
      <div>
        <div className={`stamp ${ACTION_TONE[d.recommended_action]}`} role="status">
          <p className="stamp-main">{sentence(d.recommended_action)}</p>
          <p className="stamp-sub">
            {sentence(d.urgency)} priority, {pct(d.confidence)} confidence
          </p>
        </div>
      </div>
      <div>
        <h3>What the decision agent recommends</h3>
        <p className="note">{d.reasoning}</p>
        {d.next_steps.length > 0 && (
          <>
            <p className="label">Next steps for the adjuster</p>
            <ul className="todo">
              {d.next_steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </>
        )}
        {d.human_review_required && (
          <div className="review">
            A claims adjuster must review this case.
            <span>This is a recommendation, not a final decision.</span>
          </div>
        )}
      </div>
    </section>
  );
}

export function RunDetails({ res }: { res: ClaimResult }) {
  return (
    <>
      <details className="more">
        <summary>See every model and tool call</summary>
        <div>
          {res.trace.length === 0 ? (
            <p>This is a recorded run, so there is no call trace. Live runs list every model call and tool call with timings.</p>
          ) : (
            <>
              <table>
                <thead>
                  <tr><th>Agent</th><th>What happened</th><th>Detail</th><th>ms</th></tr>
                </thead>
                <tbody>
                  {res.trace.map((t, i) => (
                    <tr key={i}><td>{t.agent}</td><td>{words(t.event)}</td><td>{t.detail}</td><td>{t.ms}</td></tr>
                  ))}
                </tbody>
              </table>
              <p>Model: {res.model}. Whole run took {(res.elapsed_ms / 1000).toFixed(1)} seconds.</p>
            </>
          )}
        </div>
      </details>
      <details className="more">
        <summary>See the raw JSON the agents returned</summary>
        <div>
          <pre>{JSON.stringify({ triage: res.triage, decision: res.decision }, null, 2)}</pre>
        </div>
      </details>
    </>
  );
}

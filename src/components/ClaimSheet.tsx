import type { Assessment } from "../types";
import { label, niceDate, sentence, words } from "../lib/format";

export function ClaimSheet({ a, heading }: { a: Assessment; heading?: string }) {
  return (
    <section className="sheet" aria-label={`Claim file ${heading ?? a.claim_id}`}>
      <div className="sheet-top">
        <div>
          <h2 className="sheet-id">{heading ?? a.claim_id}</h2>
          <p className="sheet-kind">
            {sentence(a.type)}
            {a.date_filed !== "n/a" ? `, filed ${niceDate(a.date_filed)}` : ""}
          </p>
        </div>
        {a.claimant !== "Demo user" && (
          <p className="sheet-who">
            {a.claimant}
            <small>Claimant</small>
          </p>
        )}
      </div>
      <p className="label">Documents on file</p>
      <ul className="chips">
        {a.documents_submitted.length === 0 ? <li>none</li> : a.documents_submitted.map((d) => <li key={d}>{words(d)}</li>)}
      </ul>
      {Object.entries(a.all_metrics).map(([metric, r]) => {
        const out = !r.in_spec;
        const unit = r.unit === "score" ? "" : r.unit;
        const pos = Math.max(0, Math.min(100, r.value));
        return (
          <div className="gauge" key={metric}>
            <div className="g-name">{label(metric)}</div>
            <div className="g-track" role="img" aria-label={`${label(metric)} is ${r.value}, allowed ${r.min} to ${r.max}`}>
              <span className="g-band" style={{ left: `${r.min}%`, width: `${Math.max(0, r.max - r.min)}%` }} />
              <span className={`g-mark${out ? " out" : ""}`} style={{ left: `${pos}%` }} />
            </div>
            <div className={`g-val${out ? " out" : ""}`}>
              {r.value}
              {unit}
              <small>
                {out ? "Outside range" : "Within range"}, allowed {r.min} to {r.max}
              </small>
            </div>
          </div>
        );
      })}
      <div className="scale" aria-hidden="true">
        <span />
        <span>
          <span>0</span>
          <span>50</span>
          <span>100</span>
        </span>
        <span />
      </div>
    </section>
  );
}

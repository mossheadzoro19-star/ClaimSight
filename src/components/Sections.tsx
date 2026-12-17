import { MODE } from "../api";

export const ORIGINAL_REPO = "https://github.com/mossheadzoro19-star/FrontierWeekHack";

export function TopBar() {
  return (
    <div className="bar">
      <a className="mark" href="#top">ClaimSight</a>
      <nav aria-label="Page sections">
        <a href="#try">Try it</a>
        <a href="#how">How it works</a>
        <a href="#built">Project notes</a>
      </nav>
    </div>
  );
}

export function Intro() {
  return (
    <div className="intro" id="top">
      <h1>Two AI agents triage the claim. A person makes the decision.</h1>
      <p>
        ClaimSight reads an insurance claim, flags every figure that is out of range, and recommends an action to a claims adjuster. Pick a claim
        and run it.
      </p>
    </div>
  );
}

export function HowItWorks() {
  const steps = [
    ["Triage agent", "Reads the claim and calls a plain function, assess_claim, that checks each figure against its limit. Returns a structured verdict."],
    ["Routing rule", "Any flag, missing document or human-review requirement sends the claim on. Clean claims stop here."],
    ["Decision agent", "Sees only the triage verdict and recommends one action: approve, request documents, investigate or deny."],
    ["Adjuster", "A person reviews every flagged case and makes the final decision."],
  ];
  return (
    <section className="block" id="how" aria-labelledby="how-h">
      <h2 id="how-h">How a claim moves through</h2>
      <p className="lede">Two agents with one job each, joined by a rule and a person.</p>
      <div className="slip">
        {steps.map(([name, text]) => (
          <div className="stn" key={name}>
            <p className="stn-out">{name}</p>
            <p className="stn-note">{text}</p>
          </div>
        ))}
      </div>
      <ul className="rules">
        <li><b>The model does not get the last word on risk.</b> If it calls a claim normal while the tool found out-of-range figures, the code raises it to a warning.</li>
        <li><b>Human review cannot be dropped.</b> High fraud risk or several failed checks always require a person, and the decision agent cannot remove that.</li>
        <li><b>Answers are checked.</b> The metrics the agent flags are compared with the tool result and any disagreement is shown.</li>
      </ul>
    </section>
  );
}

export function ProjectNotes() {
  return (
    <section className="block" id="built" aria-labelledby="built-h">
      <h2 id="built-h">Project notes</h2>
      <div className="two">
        <div>
          <h3>First version, on Microsoft Foundry</h3>
          <p>Built during a Microsoft hackathon on Azure and Foundry.</p>
          <ul>
            <li>Two persistent agents plus a workflow agent</li>
            <li>Model calls traced with Application Insights</li>
            <li>Scored 10 of 10 on coherence and fluency across 10 test cases in Foundry Evaluations</li>
          </ul>
          <p><a href={ORIGINAL_REPO} target="_blank" rel="noopener noreferrer">Read the original project</a></p>
        </div>
        <div>
          <h3>This website</h3>
          <p>A React and TypeScript front end. The claims are synthetic.</p>
          <ul>
            <li>The checks, routing and safety rules are shared code, not prompts</li>
            <li>{MODE === "live" ? "Agent runs are served by a separate backend service" : "The agent service is being connected, so the page shows recorded runs for now"}</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      Built by Tejas M. All claims are synthetic and nothing here is for real insurance decisions.
    </footer>
  );
}

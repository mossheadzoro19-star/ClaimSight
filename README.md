Original Microsoft Foundry project: https://github.com/mossheadzoro19-star/FrontierWeekHack

# ClaimSight website

A static website (React + TypeScript + Vite) for the ClaimSight multi-agent claims triage project.
Two AI agents triage an insurance claim and recommend an action; a person makes the final decision.

## Status

- **Front end: done.** Responsive, accessible, no server needed. Deploys to any static host for free.
- **Back end: not connected yet.** Until `VITE_API_URL` is set, the site shows clearly labelled *recorded* runs
  for the five sample claims (hand-written in `src/data/samples.ts`, never presented as live model output).
  Everything deterministic (threshold checks, routing, safety rules, verification) is real code shared by both modes.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests for the checks, routing and safety rules
npm run build      # outputs dist/
```

## Deploy the front end for free

Push this folder to GitHub, then connect the repo to **Cloudflare Pages**, **Netlify** or **Vercel**:

- Build command: `npm run build`
- Output directory: `dist`

A static site has no cold start and never sleeps. Add `VITE_API_URL` / `VITE_API_KEY` (below) in the host's
environment settings once the back end exists, then redeploy.

## Connecting the back end (next step)

The site talks to one endpoint. `src/types.ts` (`ClaimResult`) is the contract.

```
POST {VITE_API_URL}/assess-claim
Body:    { "claim_id": "CLM-001" }            // a sample claim
     or  { "claim": { ...Claim } }            // a user-built claim (see src/types.ts)
Returns: ClaimResult                          // triage, verification, guardrails, routed, decision, trace
Errors:  429 when the daily quota is used up, anything else is treated as "service unavailable"
```

Planned implementation, on Supabase's free plan:

1. A **Supabase Edge Function** `assess-claim` (TypeScript on Deno). It holds the free LLM API key as a function
   secret, so the key never reaches the browser. It imports `src/lib/assess.ts` for the checks, routing and
   safety rules, and calls the model with the two agent prompts (ported from the Streamlit version's `agents.py`).
2. A **Postgres table** `runs` caches the result per sample claim (so repeat visitors cost no model calls) and
   counts runs per day, returning 429 past the cap.
3. `VITE_API_URL` is the function URL's base, `VITE_API_KEY` is the Supabase public anon key (safe in a browser by
   design, because the model key lives in the function and the daily cap bounds usage).

Free-plan caveat: Supabase pauses free projects after about 7 days of low activity, and a paused project does not
answer. The site handles this: if a live call for a sample claim fails, it shows the recorded run with a notice
saying so, so the page never looks broken. A scheduled ping (for example a free GitHub Actions cron) can help keep
the project awake, but check whether it counts as activity before relying on it.

## Project layout

```
src/api.ts            live / sample modes and the fallback
src/types.ts          the API contract
src/lib/assess.ts     threshold checks, routing, verification, safety rules (tested)
src/data/             synthetic sample claims and recorded runs
src/components/       claim sheet with range gauges, routing slip, panels, tabs
public/fonts/         self-hosted Public Sans and Source Serif 4 (SIL OFL)
```

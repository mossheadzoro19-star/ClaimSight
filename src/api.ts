import type { AssessRequest, ClaimResult } from "./types";
import { recordedRun } from "./data/samples";

/**
 * Data layer. Two modes:
 *  - live:   VITE_API_URL is set, requests go to the backend (the Supabase Edge Function later).
 *  - sample: no backend yet, the site shows clearly labelled recorded runs.
 * If a live request fails for a sample claim, the site falls back to the recorded run and says so.
 */
const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "");
const API_KEY = import.meta.env.VITE_API_KEY as string | undefined;

export const MODE: "live" | "sample" = API_URL ? "live" : "sample";

export interface AssessOutcome {
  result: ClaimResult;
  source: "live" | "recorded";
  notice?: string;
}

export class ApiError extends Error {}

function looksLikeResult(x: unknown): x is ClaimResult {
  const r = x as ClaimResult;
  return !!r && typeof r === "object" && !!r.triage && !!r.claim && typeof r.routed === "boolean";
}

async function callLive(req: AssessRequest): Promise<ClaimResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);
  try {
    const res = await fetch(`${API_URL}/assess-claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(API_KEY ? { apikey: API_KEY, Authorization: `Bearer ${API_KEY}` } : {}) },
      body: JSON.stringify(req),
      signal: controller.signal,
    });
    if (res.status === 429) throw new ApiError("The free demo quota is used up for now. Try again later.");
    if (!res.ok) throw new ApiError(`The assessment service answered with an error (${res.status}).`);
    const data: unknown = await res.json();
    if (!looksLikeResult(data)) throw new ApiError("The assessment service returned an unexpected response.");
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export async function assess(req: AssessRequest): Promise<AssessOutcome> {
  const claimId = "claim_id" in req ? req.claim_id : null;

  if (MODE === "live") {
    try {
      return { result: await callLive(req), source: "live" };
    } catch (err) {
      if (err instanceof ApiError && err.message.includes("quota")) throw err;
      const fallback = claimId ? recordedRun(claimId) : null;
      if (fallback) {
        return { result: fallback, source: "recorded", notice: "The live agents did not answer, so this is a recorded run of the same claim." };
      }
      throw err instanceof ApiError ? err : new ApiError("The live agents did not answer. Try again in a minute.");
    }
  }

  const recorded = claimId ? recordedRun(claimId) : null;
  if (!recorded) throw new ApiError("Your own claims need the live agents, which are not connected yet.");
  await new Promise((r) => setTimeout(r, 350));
  return { result: recorded, source: "recorded", notice: "Recorded sample run. The live agents are not connected yet." };
}

import { parseComplaint } from "@/lib/calle";
import { isLiveVoteConfigured } from "@/lib/server/live-vote-configuration";
import { json, readJson, trustedIp, validOrigin, verifyChallenge } from "@/lib/server/plaza-http";
import { listComplaints, saveComplaint } from "@/lib/server/plaza";
import { getVotePool } from "@/lib/server/vote-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("municipio");
  const municipalityCode = code && /^\d{5}$/.test(code) ? code : null;
  if (!isLiveVoteConfigured()) return json({ enabled: false, complaints: [] });
  try {
    return json({ enabled: true, complaints: await listComplaints(getVotePool(), municipalityCode) });
  } catch {
    return json({ enabled: true, complaints: [], error: "TEMPORARILY_UNAVAILABLE" }, 503);
  }
}

export async function POST(req: Request) {
  if (!isLiveVoteConfigured()) return json({ recorded: false, code: "VOTE_CLOSED" }, 423);
  if (!validOrigin(req) || req.headers.get("x-vote-request") !== "1") return json({ error: "INVALID_ORIGIN" }, 403);
  const ip = trustedIp(req);
  if (!ip) return json({ error: "UNVERIFIED_CLIENT_IP" }, 403);
  const body = await readJson(req);
  if (!body) return json({ error: "INVALID_REQUEST" }, 400);
  if (body.explicitConsent !== true) return json({ recorded: false, code: "CONSENT_REQUIRED" }, 400);
  if (typeof body.turnstileToken !== "string") return json({ error: "INVALID_REQUEST" }, 400);
  const draft = parseComplaint(body);
  if (!draft) return json({ recorded: false, code: "INVALID_COMPLAINT" }, 400);
  if (!await verifyChallenge(body.turnstileToken, ip, "queja")) return json({ recorded: false, code: "CHALLENGE_INVALID" }, 403);
  try {
    const result = await saveComplaint(getVotePool(), process.env.VOTE_HMAC_SECRET!, draft, ip);
    if (result.accepted) return json({ recorded: true, id: result.id });
    return json({ recorded: false, code: result.code, retryAfterSeconds: result.retryAfterSeconds }, 429);
  } catch {
    return json({ recorded: false, code: "TEMPORARILY_UNAVAILABLE" }, 503);
  }
}

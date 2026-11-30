import { cookies } from "next/headers";
import { GRADES, GOVERNMENT_FORMED_ON, MEASURES, PLEDGES, governmentOpen } from "@/lib/gobierno";
import { isLiveVoteConfigured } from "@/lib/server/live-vote-configuration";
import { json, readJson, trustedIp, validOrigin, verifyChallenge } from "@/lib/server/plaza-http";
import { readGobierno, saveDayVote, saveMeasureVote, savePledgeVote } from "@/lib/server/plaza";
import { getVotePool } from "@/lib/server/vote-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const catalog = {
  formedOn: GOVERNMENT_FORMED_ON,
  grades: GRADES,
  pledges: PLEDGES,
  measures: MEASURES,
};

export async function GET() {
  const base = { ...catalog, formed: governmentOpen() };
  if (!isLiveVoteConfigured()) return json({ enabled: false, ...base, today: null, series: [], notes: [], mine: null });
  try {
    const cookie = (await cookies()).get("epov_anon_v1")?.value ?? null;
    const live = await readGobierno(getVotePool(), process.env.VOTE_HMAC_SECRET!, cookie);
    return json({ enabled: true, ...base, ...live, pledges: PLEDGES, measures: MEASURES, tally: { measures: live.measures, pledges: live.pledges } });
  } catch {
    return json({ enabled: true, ...base, today: null, series: [], notes: [], mine: null, error: "TEMPORARILY_UNAVAILABLE" }, 503);
  }
}

export async function POST(req: Request) {
  if (!isLiveVoteConfigured()) return json({ recorded: false, code: "VOTE_CLOSED" }, 423);
  if (!validOrigin(req) || req.headers.get("x-vote-request") !== "1") return json({ error: "INVALID_ORIGIN" }, 403);
  const ip = trustedIp(req);
  if (!ip) return json({ error: "UNVERIFIED_CLIENT_IP" }, 403);
  const body = await readJson(req);
  if (!body || body.explicitConsent !== true) return json({ recorded: false, code: "CONSENT_REQUIRED" }, 400);
  if (typeof body.turnstileToken !== "string") return json({ error: "INVALID_REQUEST" }, 400);
  const cookie = (await cookies()).get("epov_anon_v1")?.value;
  if (!cookie || !/^[a-f0-9]{64}$/.test(cookie)) return json({ recorded: false, code: "SESSION_REQUIRED" }, 403);
  if (!await verifyChallenge(body.turnstileToken, ip, "gobierno")) return json({ recorded: false, code: "CHALLENGE_INVALID" }, 403);
  const secret = process.env.VOTE_HMAC_SECRET!;
  const pool = getVotePool();
  try {
    const result = body.kind === "dia"
      ? await saveDayVote(pool, secret, cookie, body.grade, body.note)
      : body.kind === "medida"
        ? await saveMeasureVote(pool, secret, cookie, body.id, body.value)
        : body.kind === "promesa"
          ? await savePledgeVote(pool, secret, cookie, body.id, body.value)
          : { accepted: false as const, code: "INVALID_REQUEST" as const };
    if (result.accepted) return json({ recorded: true });
    const status = result.code === "ALREADY_VOTED" ? 409 : result.code === "NOT_FORMED" ? 403 : 400;
    return json({ recorded: false, code: result.code }, status);
  } catch {
    return json({ recorded: false, code: "TEMPORARILY_UNAVAILABLE" }, 503);
  }
}

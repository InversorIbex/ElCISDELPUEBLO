import { isIP } from "node:net";

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export function validOrigin(req: Request) {
  const origin = req.headers.get("origin");
  return Boolean(origin && origin === new URL(req.url).origin
    && new URL(origin).hostname === process.env.VOTE_ALLOWED_HOSTNAME);
}

export function trustedIp(req: Request): string | null {
  if (!process.env.VERCEL) return null;
  const ip = req.headers.get("x-vercel-forwarded-for");
  return ip && isIP(ip) !== 0 ? ip : null;
}

export async function verifyChallenge(token: string, ip: string, action: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || token.length < 1 || token.length > 2048) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(8000), cache: "no-store",
    });
    if (!response.ok) return false;
    const result = await response.json() as { success?: boolean; hostname?: string; action?: string };
    return result.success === true && result.hostname === process.env.VOTE_ALLOWED_HOSTNAME && result.action === action;
  } catch { return false; }
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  if (!(req.headers.get("content-type") ?? "").startsWith("application/json")) return null;
  try {
    const raw = await req.text();
    if (raw.length > 4096) return null;
    const body = JSON.parse(raw) as unknown;
    if (!body || typeof body !== "object" || Array.isArray(body)) return null;
    return body as Record<string, unknown>;
  } catch { return null; }
}

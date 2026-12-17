import { env } from "../config/env.js";

// Fails closed: any error means "not human".
export async function verifyTurnstile(token, ip) {
  if (typeof token !== "string" || token.length === 0 || token.length > 2048) return false;
  try {
    const params = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
    if (ip) params.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: params,
      signal: AbortSignal.timeout(5000),
    });
    const data = await res.json();
    return data.success === true;
  } catch {
    return false;
  }
}
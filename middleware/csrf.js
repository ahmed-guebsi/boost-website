import crypto from "node:crypto";
import { isProd } from "../config/env.js";

const COOKIE = isProd ? "__Host-csrf" : "csrf";

export function csrf(req, res, next) {
  let token = req.cookies?.[COOKIE];
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    token = crypto.randomBytes(32).toString("hex");
    res.cookie(COOKIE, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: isProd,
      path: "/",
      maxAge: 2 * 60 * 60 * 1000,
    });
  }
  res.locals.csrfToken = token;

  if (req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS") {
    const sent = Buffer.from(String(req.body?._csrf ?? ""));
    const real = Buffer.from(token);
    if (sent.length !== real.length || !crypto.timingSafeEqual(sent, real)) {
      return res.status(403).render("error", {
        title: "Session expired",
        message: "Your session expired. Go back, refresh the page and try again.",
      });
    }
  }
  next();
}
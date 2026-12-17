import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env, isProd } from "./config/env.js";
import { db } from "./db/index.js";
import { globalLimiter } from "./middleware/rateLimits.js";
import { csrf } from "./middleware/csrf.js";
import { startNotifyRetry } from "./lib/discord.js";
import pages from "./routes/pages.js";
import orders from "./routes/orders.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set("trust proxy", env.TRUST_PROXY); // must match your real proxy count, or rate limits are useless
app.set("view engine", "ejs");
app.set("views", path.join(here, "views"));
app.disable("x-powered-by");

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "script-src": ["'self'", "https://challenges.cloudflare.com"],
        "style-src": ["'self'"],
        "img-src": ["'self'", "data:"],
        "frame-src": ["https://challenges.cloudflare.com"],
        "connect-src": ["'self'", "https://challenges.cloudflare.com"],
        "form-action": ["'self'"],
        "frame-ancestors": ["'none'"],
        "upgrade-insecure-requests": isProd ? [] : null,
      },
    },
  })
);

app.use(express.static(path.join(here, "public"), { maxAge: isProd ? "7d" : 0 }));

app.use((req, res, next) => {
  res.locals.site = { name: env.SITE_NAME, discordInvite: env.DISCORD_INVITE_URL };
  res.locals.path = req.path;
  res.locals.turnstileSiteKey = env.TURNSTILE_SITE_KEY;
  next();
});

app.use(globalLimiter);
app.use(cookieParser());
app.use(express.urlencoded({ extended: false, limit: "10kb", parameterLimit: 40 }));
app.use(csrf);

app.use(pages);
app.use(orders);

app.use((req, res) => res.status(404).render("404", { title: "Not found" }));

app.use((err, req, res, _next) => {
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error(err); // never log req.body
  res.status(status).render("error", {
    title: "Error",
    message: status === 500 ? "Something went wrong on our side." : "Bad request.",
  });
});

const server = app.listen(env.PORT, () => console.log(`Listening on :${env.PORT}`));
startNotifyRetry();

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => server.close(() => { db.close(); process.exit(0); }));
}
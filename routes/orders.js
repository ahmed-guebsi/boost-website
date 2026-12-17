import { Router } from "express";
import crypto from "node:crypto";
import { env } from "../config/env.js";
import { GAMES, MODES, EXTRAS } from "../config/games.js";
import { db } from "../db/index.js";
import { orderSchema } from "../lib/validate.js";
import { buildQuote, formatMoney } from "../lib/pricing.js";
import { verifyTurnstile } from "../lib/turnstile.js";
import { notifyOrder } from "../lib/discord.js";
import { orderLimiter } from "../middleware/rateLimits.js";

const router = Router();

// 8 chars from a 32-letter alphabet (no 0/O/1/I): ~40 bits, unguessable.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newOrderId = () =>
  "ORD-" + Array.from(crypto.randomBytes(8), (b) => ALPHABET[b & 31]).join("");
const hashIp = (ip) =>
  crypto.createHmac("sha256", env.IP_HASH_SECRET).update(String(ip)).digest("hex");

const insertOrder = db.prepare(`
  INSERT INTO orders (id, game, region, current_rank, current_points, desired_rank,
                      mode, options, price_cents, currency, discord_user, notes, ip_hash)
  VALUES (@id, @game, @region, @currentRank, @currentPoints, @desiredRank,
          @mode, @options, @cents, @currency, @discord, @notes, @ipHash)`);
const countRecentByIp = db.prepare(
  "SELECT COUNT(*) AS n FROM orders WHERE ip_hash = ? AND created_at > ?"
);
const countOpenByUser = db.prepare(
  "SELECT COUNT(*) AS n FROM orders WHERE discord_user = ? AND status IN ('new','paid','in_progress')"
);
const getOrder = db.prepare("SELECT id, price_cents, currency FROM orders WHERE id = ?");

// Re-fill the form from user input safely: strings only, length-capped.
const str = (v) => (typeof v === "string" ? v.slice(0, 500) : "");
const pick = (b = {}) => ({
  game: Object.hasOwn(GAMES, b.game) ? b.game : Object.keys(GAMES)[0],
  region: str(b.region),
  currentRank: str(b.currentRank),
  desiredRank: str(b.desiredRank),
  currentPoints: str(b.currentPoints),
  mode: Object.hasOwn(MODES, b.mode) ? b.mode : "piloted",
  options: [].concat(b.options ?? []).map(String),
  discord: str(b.discord),
  notes: str(b.notes),
});

function renderForm(res, { status = 200, errors = [], values = {} } = {}) {
  res.status(status).render("order", {
    title: "Place an order",
    errors,
    values: pick(values),
    games: GAMES,
    modes: MODES,
    extras: EXTRAS,
    currency: env.CURRENCY,
  });
}

router.get("/order", (req, res) => renderForm(res, { values: { game: req.query.game } }));

router.post("/order", orderLimiter, async (req, res) => {
  const body = req.body ?? {};

  // Honeypot: humans never see this field. Pretend success, store nothing.
  if (String(body.website ?? "") !== "") {
    return res.render("thanks", { title: "Order received", orderId: newOrderId(), total: null });
  }

  const parsed = orderSchema.safeParse({ ...body, options: [].concat(body.options ?? []) });
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? "form")))];
    return renderForm(res, {
      status: 422,
      values: body,
      errors: [`Please check these fields: ${fields.join(", ")}.`],
    });
  }
  const d = parsed.data;

  if (!GAMES[d.game].regions.includes(d.region)) {
    return renderForm(res, { status: 422, values: body, errors: ["Invalid region."] });
  }
  const quote = buildQuote(d);
  if (!quote) {
    return renderForm(res, { status: 422, values: body, errors: ["Invalid rank selection."] });
  }

  if (!(await verifyTurnstile(body["cf-turnstile-response"], req.ip))) {
    return renderForm(res, { status: 400, values: body, errors: ["Captcha failed. Please try again."] });
  }

  // Abuse caps, independent of the rate limiter.
  const ipHash = hashIp(req.ip);
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  if (countRecentByIp.get(ipHash, since).n >= 10 || countOpenByUser.get(d.discord).n >= 3) {
    return renderForm(res, {
      status: 429,
      values: body,
      errors: ["You already have open orders. Please finish them in Discord first."],
    });
  }

  const id = newOrderId();
  insertOrder.run({
    id,
    game: d.game,
    region: d.region,
    currentRank: d.currentRank,
    currentPoints: d.currentPoints,
    desiredRank: d.desiredRank,
    mode: d.mode,
    options: JSON.stringify(d.options),
    cents: quote.cents,
    currency: env.CURRENCY,
    discord: d.discord,
    notes: d.notes,
    ipHash,
  });

  notifyOrder(id).catch(() => {}); // don't make the customer wait on Discord; retry job covers failures
  res.redirect(303, `/thanks/${id}`);
});

router.get("/thanks/:id", (req, res, next) => {
  const row = /^ORD-[A-Z2-9]{8}$/.test(req.params.id) ? getOrder.get(req.params.id) : undefined;
  if (!row) return next(); // falls through to 404
  res.render("thanks", {
    title: "Order received",
    orderId: row.id,
    total: formatMoney(row.price_cents, row.currency),
  });
});

export default router;
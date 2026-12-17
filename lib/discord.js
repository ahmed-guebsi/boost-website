import { env } from "../config/env.js";
import { db } from "../db/index.js";
import { GAMES, MODES, EXTRAS } from "../config/games.js";
import { formatMoney } from "./pricing.js";

const code = (s) => "`" + String(s).replace(/`/g, "'") + "`";
const block = (s) => "```\n" + String(s).replace(/`/g, "'").slice(0, 900) + "\n```";

function buildEmbed(o) {
  const extras = JSON.parse(o.options).map((k) => EXTRAS[k]?.label).filter(Boolean);
  const pts = o.current_points ? ` (${o.current_points} pts)` : "";
  return {
    title: `🆕 New order • ${o.id}`,
    color: 0xf5b700,
    fields: [
      { name: "🎮 Game", value: GAMES[o.game].name, inline: true },
      { name: "🌍 Region", value: o.region, inline: true },
      { name: "🕹️ Mode", value: MODES[o.mode].label, inline: true },
      { name: "📈 Boost", value: `**${o.current_rank}**${pts}  →  **${o.desired_rank}**` },
      { name: "⚡ Extras", value: extras.length ? extras.join(", ") : "None", inline: true },
      { name: "💰 Price", value: `**${formatMoney(o.price_cents, o.currency)}**`, inline: true },
      { name: "👤 Customer", value: code(o.discord_user), inline: true },
      ...(o.notes ? [{ name: "📝 Notes", value: block(o.notes) }] : []),
    ],
    footer: { text: "Status: NEW · awaiting payment in ticket" },
    timestamp: o.created_at,
  };
}

async function postToWebhook(order) {
  const role = env.BOOSTER_ROLE_ID;
  const res = await fetch(env.DISCORD_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: "Order Desk",
      content: role ? `<@&${role}> new order` : undefined,
      // Only the booster role can ever be pinged. User text can never ping anyone.
      allowed_mentions: role ? { parse: [], roles: [role] } : { parse: [] },
      embeds: [buildEmbed(order)],
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Discord responded ${res.status}`);
}

const getRow = db.prepare("SELECT * FROM orders WHERE id = ?");
const markSent = db.prepare("UPDATE orders SET notified = 1 WHERE id = ?");
const markFailed = db.prepare("UPDATE orders SET notify_attempts = notify_attempts + 1 WHERE id = ?");
const pending = db.prepare(
  "SELECT id FROM orders WHERE notified = 0 AND notify_attempts < 20 ORDER BY created_at LIMIT 10"
);
const inFlight = new Set();

export async function notifyOrder(id) {
  if (inFlight.has(id)) return;
  const order = getRow.get(id);
  if (!order || order.notified) return;
  inFlight.add(id);
  try {
    await postToWebhook(order);
    markSent.run(id);
  } catch (err) {
    markFailed.run(id);
    console.error(`[discord] order ${id}: ${err.message}`); // never log the webhook URL
  } finally {
    inFlight.delete(id);
  }
}

// Re-sends orders that never reached Discord (outage, rate limit, restart).
export function startNotifyRetry() {
  setInterval(async () => {
    for (const { id } of pending.all()) await notifyOrder(id);
  }, 60_000).unref();
}
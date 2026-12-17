import { GAMES, MODES, EXTRAS } from "../config/games.js";

export function buildQuote({ game, currentRank, desiredRank, mode, options }) {
  const ranks = GAMES[game].ranks;
  const from = ranks.findIndex((r) => r.name === currentRank);
  const to = ranks.findIndex((r) => r.name === desiredRank);
  if (from < 0 || to <= from) return null;

  let base = 0;
  for (let i = from; i < to; i++) base += ranks[i].cost;

  const extras = options.reduce((sum, k) => sum + EXTRAS[k].mult, 0);
  const cents = Math.round(base * MODES[mode].mult * (1 + extras) * 100);
  return cents > 0 ? { cents } : null;
}

export const formatMoney = (cents, currency) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
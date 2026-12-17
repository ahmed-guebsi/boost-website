import { z } from "zod";
import { GAMES, MODES, EXTRAS } from "../config/games.js";

// Strips control chars, zero-width chars and bidi overrides (used for spoofing), keeps \n.
const clean = (s) =>
  s
    .normalize("NFKC")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
    .trim();

const text = (max) => z.string().max(max).transform(clean);

export const orderSchema = z.object({
  game: z.string().refine((k) => Object.hasOwn(GAMES, k)),
  region: text(20),
  currentRank: text(40),
  desiredRank: text(40),
  currentPoints: z.coerce.number().int().min(0).max(100).default(0),
  mode: z.enum(Object.keys(MODES)),
  options: z
    .array(z.enum(Object.keys(EXTRAS)))
    .max(Object.keys(EXTRAS).length)
    .transform((a) => [...new Set(a)]), // no double-charging duplicates
  discord: text(40)
    .transform((s) => s.replace(/^@/, "").toLowerCase())
    .pipe(z.string().regex(/^[a-z0-9_.]{2,32}$/)),
  notes: text(500).default(""),
  terms: z.literal("on"),
});
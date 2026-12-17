import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "../config/env.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(env.DATA_DIR);
fs.mkdirSync(dataDir, { recursive: true });

export const db = new Database(path.join(dataDir, "orders.db"));
db.pragma("journal_mode = WAL");
db.pragma("busy_timeout = 5000");
db.exec(fs.readFileSync(path.join(here, "schema.sql"), "utf8"));
CREATE TABLE IF NOT EXISTS orders (
  id              TEXT PRIMARY KEY,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  game            TEXT NOT NULL,
  region          TEXT NOT NULL,
  current_rank    TEXT NOT NULL,
  current_points  INTEGER NOT NULL DEFAULT 0,
  desired_rank    TEXT NOT NULL,
  mode            TEXT NOT NULL,
  options         TEXT NOT NULL DEFAULT '[]',
  price_cents     INTEGER NOT NULL CHECK (price_cents > 0),
  currency        TEXT NOT NULL,
  discord_user    TEXT NOT NULL,
  notes           TEXT NOT NULL DEFAULT '',
  status          TEXT NOT NULL DEFAULT 'new'
                  CHECK (status IN ('new','paid','in_progress','completed','cancelled')),
  notified        INTEGER NOT NULL DEFAULT 0,
  notify_attempts INTEGER NOT NULL DEFAULT 0,
  ip_hash         TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_ip     ON orders (ip_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_user   ON orders (discord_user, status);
CREATE INDEX IF NOT EXISTS idx_orders_notify ON orders (notified, notify_attempts);
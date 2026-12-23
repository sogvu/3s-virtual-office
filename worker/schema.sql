-- 3S on Cloudflare D1. Run once: wrangler d1 execute 3s-db --remote --file cloudflare/schema.sql
-- Shared company data: one row holds the whole state as text; actions queue up until the browser running the clock folds them in.
CREATE TABLE IF NOT EXISTS work_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  rev INTEGER NOT NULL DEFAULT 0,       -- bumps on every snapshot
  body TEXT,                            -- full state JSON (null until the first browser seeds it)
  idx TEXT,                             -- small {t:{taskId:[assignee,reviewer,status]}} for permission checks
  applied INTEGER NOT NULL DEFAULT 0,   -- last action id folded into body
  holder TEXT,                          -- browser tab currently running the clock
  until INTEGER NOT NULL DEFAULT 0,     -- its lease end (ms)
  updated INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO work_state (id) VALUES (1);
CREATE TABLE IF NOT EXISTS work_actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  who TEXT NOT NULL,
  body TEXT NOT NULL
);
-- key/value store for the Zalo bot (subscribers, daily journals, meta)
CREATE TABLE IF NOT EXISTS kv (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL,
  at INTEGER NOT NULL
);

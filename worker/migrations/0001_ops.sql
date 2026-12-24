-- 3S Work, real operation ("Vận hành thật"). Adds new tables only, all named ops_*.
-- Nothing here reads, changes or removes work_state, work_actions, work_chat or kv: the shared simulation and the Zalo bot keep running as before.
-- Undo: 0001_ops.down.sql. How to run, back up and roll back: docs/co-so-du-lieu.md
--
-- Projects and tasks keep one JSON record in `data`, exactly what work-rules.js returns. The columns after it are GENERATED from that record,
-- so filters, unique rules and checks can never disagree with what people see.

CREATE TABLE ops_meta (k TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0, v TEXT) WITHOUT ROWID;
-- seq: grows by one with every saved change, browsers ask "what changed after N". key: signs login challenges, made here, never leaves the database
INSERT INTO ops_meta (k, n, v) VALUES ('schema', 1, '0001_ops'), ('seq', 1, NULL), ('key', 0, lower(hex(randomblob(32))));

-- ---------- departments, employees, accounts ----------
CREATE TABLE ops_teams (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, short TEXT NOT NULL, tpl TEXT NOT NULL,
  owner TEXT NOT NULL,                   -- who the department reports to: ct or gd
  lead TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
) WITHOUT ROWID;
CREATE TABLE ops_people (
  id TEXT PRIMARY KEY,                   -- stable employee code, the same one the 3D office uses
  name TEXT NOT NULL, title TEXT NOT NULL,
  role TEXT NOT NULL,                    -- ct, gd, lead, or the kind of work (bt, edit, qtk, hr, …)
  team TEXT REFERENCES ops_teams(id),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  cap REAL CHECK (cap IS NULL OR (cap > 0 AND cap <= 80)),  -- working hours per week; NULL = not told, so the load is counted in tasks
  scope INTEGER NOT NULL DEFAULT 1,      -- grows when this person may see LESS than before: their browser then starts from an empty copy
  seq INTEGER NOT NULL DEFAULT 1
) WITHOUT ROWID;
CREATE TABLE ops_users (
  id TEXT PRIMARY KEY,
  person TEXT NOT NULL UNIQUE REFERENCES ops_people(id),
  admin INTEGER NOT NULL DEFAULT 0 CHECK (admin IN (0, 1)),  -- manages accounts only; gives no right to assign, submit or approve
  status TEXT NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'active', 'locked')),
  sso TEXT UNIQUE,                       -- SHA-256 of the Cloudflare Access address, never the address itself
  created INTEGER NOT NULL, created_by TEXT, last_login INTEGER
) WITHOUT ROWID;
CREATE TABLE ops_creds (                 -- passkeys: public keys only
  id TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES ops_users(id),
  alg INTEGER NOT NULL, key TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, used INTEGER
) WITHOUT ROWID;
CREATE INDEX ops_creds_user ON ops_creds (user);
CREATE TABLE ops_invites (               -- one-time activation codes, stored hashed
  hash TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES ops_users(id), created INTEGER NOT NULL, created_by TEXT, expires INTEGER NOT NULL, used INTEGER
) WITHOUT ROWID;
CREATE TABLE ops_sessions (              -- stored hashed: a copy of the database does not let anyone sign in
  hash TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES ops_users(id), via TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL, expires INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX ops_sessions_user ON ops_sessions (user);
CREATE TABLE ops_tokens (                -- integration accounts: read only, hashed, optionally one department
  id TEXT PRIMARY KEY, hash TEXT NOT NULL UNIQUE, name TEXT NOT NULL, team TEXT REFERENCES ops_teams(id),
  created INTEGER NOT NULL, created_by TEXT NOT NULL, expires INTEGER NOT NULL, used INTEGER, revoked INTEGER
) WITHOUT ROWID;
CREATE TABLE ops_used (id TEXT PRIMARY KEY, until INTEGER NOT NULL) WITHOUT ROWID;  -- login challenges already spent

-- ---------- work ----------
CREATE TABLE ops_projects (
  id TEXT PRIMARY KEY, no INTEGER NOT NULL UNIQUE, seq INTEGER NOT NULL,
  data TEXT NOT NULL CHECK (json_valid(data)),
  ver INTEGER NOT NULL AS (json_extract(data, '$.ver')),
  team TEXT NOT NULL REFERENCES ops_teams(id) AS (json_extract(data, '$.team')),
  owner TEXT NOT NULL AS (json_extract(data, '$.owner')),
  lead TEXT NOT NULL AS (json_extract(data, '$.lead')),
  status TEXT NOT NULL CHECK (status IN ('plan', 'run', 'accept', 'done', 'pause')) AS (json_extract(data, '$.status')),
  due INTEGER NOT NULL AS (json_extract(data, '$.due')),
  done INTEGER AS (json_extract(data, '$.done')),
  archived INTEGER AS (json_extract(data, '$.archived'))
);
CREATE INDEX ops_projects_seq ON ops_projects (seq, id);
CREATE INDEX ops_projects_team ON ops_projects (team);
CREATE TABLE ops_members (               -- who takes part in a project outside their own department
  pid TEXT NOT NULL REFERENCES ops_projects(id), person TEXT NOT NULL REFERENCES ops_people(id), at INTEGER NOT NULL,
  PRIMARY KEY (person, pid)
) WITHOUT ROWID;
CREATE TABLE ops_tasks (
  id TEXT PRIMARY KEY, no INTEGER NOT NULL UNIQUE, seq INTEGER NOT NULL,
  nc INTEGER NOT NULL DEFAULT 0,         -- number of comments
  data TEXT NOT NULL CHECK (json_valid(data)),
  pid TEXT NOT NULL REFERENCES ops_projects(id) AS (json_extract(data, '$.pid')),
  stage TEXT NOT NULL AS (CAST(json_extract(data, '$.stage') AS TEXT)),
  ver INTEGER NOT NULL AS (json_extract(data, '$.ver')),   -- grows with every edit; not the same thing as the number of reworks
  rev INTEGER NOT NULL AS (json_extract(data, '$.rev')),
  team TEXT NOT NULL AS (json_extract(data, '$.team')),
  assignee TEXT NOT NULL REFERENCES ops_people(id) AS (json_extract(data, '$.assignee')),
  reviewer TEXT REFERENCES ops_people(id) AS (json_extract(data, '$.reviewer')),
  status TEXT NOT NULL CHECK (status IN ('new', 'doing', 'review', 'rework', 'done')) AS (json_extract(data, '$.status')),
  due INTEGER NOT NULL AS (json_extract(data, '$.due')),
  done INTEGER AS (json_extract(data, '$.done'))
);
CREATE INDEX ops_people_seq ON ops_people (seq);  -- every sync asks "who changed?": without it all 300 rows are read each time
CREATE UNIQUE INDEX ops_tasks_step ON ops_tasks (pid, stage);  -- one task per step: a second "next step" cannot exist
CREATE INDEX ops_tasks_seq ON ops_tasks (seq, id);
CREATE TABLE ops_subs (                  -- what was handed in. Rows are only ever added. Versions of a plan are the submissions of its "plan" step
  id TEXT PRIMARY KEY,                   -- <task>.<version>
  t TEXT NOT NULL REFERENCES ops_tasks(id), v INTEGER NOT NULL CHECK (v > 0),
  by TEXT NOT NULL REFERENCES ops_people(id), at INTEGER NOT NULL,
  url TEXT NOT NULL DEFAULT '', text TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
  data TEXT CHECK (data IS NULL OR json_valid(data)),
  UNIQUE (t, v)
) WITHOUT ROWID;
CREATE TABLE ops_decisions (             -- the primary key is the submission: at most one final decision each
  sub TEXT PRIMARY KEY REFERENCES ops_subs(id),
  who TEXT NOT NULL REFERENCES ops_people(id), decision TEXT NOT NULL CHECK (decision IN ('approve', 'rework', 'accept')),
  reason TEXT NOT NULL DEFAULT '' CHECK (decision <> 'rework' OR length(reason) >= 3), at INTEGER NOT NULL
) WITHOUT ROWID;
CREATE TABLE ops_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, t TEXT NOT NULL REFERENCES ops_tasks(id), who TEXT NOT NULL REFERENCES ops_people(id), at INTEGER NOT NULL, text TEXT NOT NULL
);
CREATE INDEX ops_comments_t ON ops_comments (t, id);

-- ---------- history, notices, receipts, chat ----------
CREATE TABLE ops_log (                   -- everything that happened, never trimmed. area: work, or account (visible to administrators only)
  id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, area TEXT NOT NULL DEFAULT 'work' CHECK (area IN ('work', 'account')),
  who TEXT NOT NULL, op TEXT NOT NULL, p TEXT, t TEXT, d TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(d)), tos TEXT NOT NULL DEFAULT '[]', req TEXT
);
CREATE INDEX ops_log_p ON ops_log (p, id);
CREATE INDEX ops_log_t ON ops_log (t, id);
CREATE TABLE ops_notes (person TEXT NOT NULL, log INTEGER NOT NULL REFERENCES ops_log(id), PRIMARY KEY (person, log)) WITHOUT ROWID;
CREATE TABLE ops_receipts (              -- one row per accepted command. Sending the same command again returns `result` and changes nothing.
  req TEXT PRIMARY KEY, user TEXT NOT NULL, at INTEGER NOT NULL,
  guard INTEGER NOT NULL,                -- NULL, and so refused together with the whole change, when the record was no longer the version the person saw
  result TEXT NOT NULL
) WITHOUT ROWID;
CREATE TABLE ops_chat (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, ch TEXT NOT NULL, who TEXT NOT NULL, text TEXT NOT NULL, req TEXT UNIQUE);

-- ---------- for reports in SQL: the same records, one row per item, nothing stored twice ----------
CREATE VIEW ops_kpis AS SELECT p.id AS pid, k.value ->> 'id' AS id, k.value ->> 'name' AS name, k.value ->> 'unit' AS unit, k.value ->> 'dir' AS dir, k.value ->> 'target' AS target,
  k.value ->> 'actual' AS actual, k.value ->> 'dueAt' AS due_at, k.value ->> 'measuredAt' AS measured_at, k.value ->> 'source' AS source, k.value ->> 'by' AS measured_by
  FROM ops_projects p, json_each(p.data, '$.kpis') k;
CREATE VIEW ops_checklist AS SELECT t.id AS t, c.key AS i, c.value ->> 't' AS text, c.value ->> 'must' AS must, c.value ->> 'ok' AS ok, c.value ->> 'at' AS at FROM ops_tasks t, json_each(t.data, '$.checklist') c;
CREATE VIEW ops_plans AS SELECT t.pid AS pid, s.v AS version, i.key AS step, i.value ->> 'name' AS name, i.value ->> 'assignee' AS assignee, i.value ->> 'reviewer' AS reviewer, i.value ->> 'due' AS due, i.value ->> 'est' AS est,
  i.value ->> 'criteria' AS criteria, d.decision AS decision FROM ops_tasks t JOIN ops_subs s ON s.t = t.id LEFT JOIN ops_decisions d ON d.sub = s.id, json_each(s.data, '$.items') i WHERE t.stage = 'plan';

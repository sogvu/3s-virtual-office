-- Removes everything 0001_ops.sql added, with ALL real-operation records in it. Export a backup first (docs/co-so-du-lieu.md).
-- work_state, work_actions, work_chat and kv are not touched.
DROP VIEW IF EXISTS ops_plans; DROP VIEW IF EXISTS ops_checklist; DROP VIEW IF EXISTS ops_kpis;
DROP TABLE IF EXISTS ops_chat; DROP TABLE IF EXISTS ops_receipts; DROP TABLE IF EXISTS ops_notes; DROP TABLE IF EXISTS ops_log; DROP TABLE IF EXISTS ops_comments;
DROP TABLE IF EXISTS ops_decisions; DROP TABLE IF EXISTS ops_subs; DROP TABLE IF EXISTS ops_tasks; DROP TABLE IF EXISTS ops_members; DROP TABLE IF EXISTS ops_projects;
DROP TABLE IF EXISTS ops_used; DROP TABLE IF EXISTS ops_tokens; DROP TABLE IF EXISTS ops_sessions; DROP TABLE IF EXISTS ops_invites; DROP TABLE IF EXISTS ops_creds;
DROP TABLE IF EXISTS ops_users; DROP TABLE IF EXISTS ops_people; DROP TABLE IF EXISTS ops_teams; DROP TABLE IF EXISTS ops_meta;

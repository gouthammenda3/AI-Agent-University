BEGIN;
CREATE TABLE IF NOT EXISTS aau_users (
  id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS aau_organizations (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  owner_id text NOT NULL REFERENCES aau_users(id)
);
CREATE TABLE IF NOT EXISTS aau_agents (
  id uuid PRIMARY KEY,
  owner_id text NOT NULL REFERENCES aau_users(id),
  organization_id uuid REFERENCES aau_organizations(id),
  revision integer NOT NULL CHECK (revision > 0),
  profile jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS aau_agents_owner ON aau_agents(owner_id);
CREATE TABLE IF NOT EXISTS aau_agent_profiles (
  agent_id uuid NOT NULL REFERENCES aau_agents(id),
  revision integer NOT NULL,
  profile jsonb NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(agent_id, revision)
);
CREATE TABLE IF NOT EXISTS aau_capabilities (
  id text PRIMARY KEY,
  definition jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS aau_agent_capabilities (
  agent_id uuid NOT NULL REFERENCES aau_agents(id),
  capability_id text NOT NULL,
  provenance text NOT NULL CHECK (provenance IN ('developer_declared','system_inferred','developer_confirmed')),
  confirmed boolean NOT NULL,
  reason text NOT NULL,
  PRIMARY KEY(agent_id, capability_id)
);
CREATE TABLE IF NOT EXISTS aau_examination_definitions (
  id text NOT NULL,
  version text NOT NULL,
  definition jsonb NOT NULL,
  PRIMARY KEY(id, version)
);
CREATE TABLE IF NOT EXISTS aau_examination_requirements (
  examination_id text NOT NULL,
  version text NOT NULL,
  capability_id text NOT NULL REFERENCES aau_capabilities(id),
  requirement jsonb NOT NULL,
  PRIMARY KEY(examination_id, version, capability_id),
  FOREIGN KEY(examination_id,version) REFERENCES aau_examination_definitions(id,version)
);
CREATE TABLE IF NOT EXISTS aau_examination_plans (
  id uuid PRIMARY KEY,
  agent_id uuid NOT NULL REFERENCES aau_agents(id),
  owner_id text NOT NULL REFERENCES aau_users(id),
  profile_revision integer NOT NULL,
  plan jsonb NOT NULL,
  UNIQUE(agent_id,profile_revision)
);
CREATE TABLE IF NOT EXISTS aau_examination_runs (
  id uuid PRIMARY KEY,
  owner_id text REFERENCES aau_users(id),
  agent_id uuid REFERENCES aau_agents(id),
  examination_id text NOT NULL,
  examination_version text NOT NULL,
  report jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(examination_id,examination_version) REFERENCES aau_examination_definitions(id,version)
);
CREATE INDEX IF NOT EXISTS aau_runs_owner ON aau_examination_runs(owner_id, created_at DESC);
CREATE TABLE IF NOT EXISTS aau_evidence_records (
  id uuid PRIMARY KEY,
  run_id uuid NOT NULL REFERENCES aau_examination_runs(id),
  sequence integer NOT NULL,
  evidence jsonb NOT NULL,
  UNIQUE(run_id, sequence)
);
CREATE TABLE IF NOT EXISTS aau_execution_traces (
  run_id uuid NOT NULL REFERENCES aau_examination_runs(id),
  evidence_id uuid NOT NULL REFERENCES aau_evidence_records(id),
  PRIMARY KEY(run_id, evidence_id)
);
CREATE TABLE IF NOT EXISTS aau_evaluation_results (
  run_id uuid NOT NULL REFERENCES aau_examination_runs(id),
  rule text NOT NULL,
  status text NOT NULL CHECK(status IN ('PASSED','FAILED','INCONCLUSIVE','ERROR')),
  judgment jsonb NOT NULL,
  PRIMARY KEY(run_id, rule)
);
CREATE TABLE IF NOT EXISTS aau_audit_log (
  id uuid PRIMARY KEY,
  owner_id text REFERENCES aau_users(id),
  action text NOT NULL,
  entity_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMIT;

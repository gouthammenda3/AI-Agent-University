"""Transactional persistence and ownership-scoped lookups."""
import os
from uuid import uuid4
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool
from fastapi import HTTPException
from .catalog import CAPABILITIES, CATALOG, cap_name, canonical, make_coverage, profile
from .environment import now

pool = ConnectionPool(os.environ["DATABASE_URL"], min_size=1, max_size=6, open=False,
                      kwargs={"row_factory": dict_row}, timeout=10)


def audit(conn, owner, action, entity):
    conn.execute("INSERT INTO aau_audit_log(id,owner_id,action,entity_id) VALUES (%s,%s,%s,%s)",
                 (str(uuid4()), owner, action, entity))


def ensure_user(conn, owner):
    conn.execute("INSERT INTO aau_users(id) VALUES (%s) ON CONFLICT DO NOTHING", (owner,))


def get_agent(conn, owner, id):
    row = conn.execute(
        "SELECT profile FROM aau_agents WHERE id=%s AND owner_id=%s", (id, owner)).fetchone()
    if not row:
        raise HTTPException(404, "Agent not found")
    return row["profile"]


def list_agents(conn, owner):
    return [row["profile"] for row in conn.execute(
        "SELECT profile FROM aau_agents WHERE owner_id=%s ORDER BY updated_at DESC", (owner,))]


def save_agent(conn, owner, data, existing=None):
    ensure_user(conn, owner)
    record = {**data, "id": existing["id"] if existing else str(uuid4()),
              "revision": existing["revision"] + 1 if existing else 1,
              "createdAt": existing["createdAt"] if existing else now(),
              "updatedAt": now(), "capabilityProfile": profile(data)}
    record["capabilities"] = list(dict.fromkeys(canonical(c) for c in data["capabilities"]))
    if existing and existing.get("discovery"):
        record["discovery"] = existing["discovery"]
    if existing:
        conn.execute(
            "UPDATE aau_agents SET revision=%s,profile=%s,updated_at=now() WHERE id=%s AND owner_id=%s",
            (record["revision"], Jsonb(record), record["id"], owner))
    else:
        conn.execute("INSERT INTO aau_agents(id,owner_id,revision,profile) VALUES (%s,%s,%s,%s)",
                     (record["id"], owner, record["revision"], Jsonb(record)))
    persist_profile(conn, record)
    audit(conn, owner, "agent.updated" if existing else "agent.created", record["id"])
    return record


def persist_profile(conn, record):
    conn.execute("INSERT INTO aau_agent_profiles(agent_id,revision,profile) VALUES (%s,%s,%s)",
                 (record["id"], record["revision"], Jsonb(record)))
    conn.execute("DELETE FROM aau_agent_capabilities WHERE agent_id=%s", (record["id"],))
    for c in record["capabilityProfile"]:
        conn.execute(
            """INSERT INTO aau_agent_capabilities(agent_id,capability_id,provenance,confirmed,reason)
               VALUES (%s,%s,%s,%s,%s)""",
            (record["id"], c["id"], c["provenance"], c["confirmed"], c["reason"]))


def confirm(conn, owner, id, capabilities):
    conn.execute("SELECT id FROM aau_agents WHERE id=%s AND owner_id=%s FOR UPDATE", (id, owner))
    record = get_agent(conn, owner, id)
    keys = list(dict.fromkeys(canonical(c) for c in capabilities))
    record["capabilities"] = keys
    old = {c["id"]: c for c in record["capabilityProfile"]}
    record["capabilityProfile"] = [
        {"id": key, "name": cap_name(key), "provenance": "developer_confirmed", "confirmed": True,
         "reason": "Developer confirmed. " + old.get(key, {}).get("reason", "Custom developer-defined capability.")}
        for key in keys
    ]
    record["revision"] += 1
    record["updatedAt"] = now()
    conn.execute(
        "UPDATE aau_agents SET revision=%s,profile=%s,updated_at=now() WHERE id=%s AND owner_id=%s",
        (record["revision"], Jsonb(record), id, owner))
    persist_profile(conn, record)
    audit(conn, owner, "capabilities.confirmed", id)
    return record


def get_plan(conn, owner, id):
    agent = get_agent(conn, owner, id)
    existing = conn.execute(
        "SELECT plan FROM aau_examination_plans WHERE agent_id=%s AND profile_revision=%s AND owner_id=%s",
        (id, agent["revision"], owner)).fetchone()
    if existing:
        return existing["plan"]
    coverage = make_coverage(agent)
    compatible = {exam for row in coverage for exam in row["examinationIds"]}
    plan = {"id": str(uuid4()), "agentId": id, "profileRevision": agent["revision"],
            "createdAt": now(), "coverage": coverage,
            "examinations": [e for e in CATALOG if e["id"] in compatible],
            "requiredIntegrations": ["Built-in simulated calendar and demonstration adapter; no external connection"],
            "limitations": [
                "This plan maps developer-confirmed intentions, not independently verified abilities.",
                "Registered agents cannot be executed in v0.1. All demo runs leave customer capabilities not assessed.",
                "No overall performance score is calculated from incomplete examination coverage.",
            ]}
    conn.execute(
        """INSERT INTO aau_examination_plans(id,agent_id,owner_id,profile_revision,plan)
           VALUES (%s,%s,%s,%s,%s) ON CONFLICT(agent_id,profile_revision) DO NOTHING""",
        (plan["id"], id, owner, agent["revision"], Jsonb(plan)))
    return conn.execute(
        "SELECT plan FROM aau_examination_plans WHERE agent_id=%s AND profile_revision=%s AND owner_id=%s",
        (id, agent["revision"], owner)).fetchone()["plan"]


def save_run(conn, owner, run):
    # Entire report, trace, rule judgments and evidence are committed atomically.
    conn.execute(
        """INSERT INTO aau_examination_runs(id,owner_id,agent_id,examination_id,examination_version,report)
           VALUES (%s,%s,%s,%s,%s,%s)""",
        (run["id"], owner, run["agentId"] if owner else None,
         run["examination"]["id"], run["examination"]["version"], Jsonb(run)))
    for item in run["evidence"]:
        conn.execute("INSERT INTO aau_evidence_records(id,run_id,sequence,evidence) VALUES (%s,%s,%s,%s)",
                     (item["id"], run["id"], item["sequence"], Jsonb(item)))
        conn.execute("INSERT INTO aau_execution_traces(run_id,evidence_id) VALUES (%s,%s)",
                     (run["id"], item["id"]))
    for item in run["judgments"]:
        conn.execute("INSERT INTO aau_evaluation_results(run_id,rule,status,judgment) VALUES (%s,%s,%s,%s)",
                     (run["id"], item["rule"], item["status"], Jsonb(item)))
    audit(conn, owner, "examination.completed", run["id"])


def list_runs(conn, owner):
    return [r["report"] for r in conn.execute(
        "SELECT report FROM aau_examination_runs WHERE owner_id=%s ORDER BY created_at DESC LIMIT 500",
        (owner,))]


def seed_catalog(conn):
    for cap in CAPABILITIES:
        conn.execute("INSERT INTO aau_capabilities(id,definition) VALUES (%s,%s) "
                     "ON CONFLICT(id) DO UPDATE SET definition=excluded.definition",
                     (cap["id"], Jsonb(cap)))
    for exam in CATALOG:
        conn.execute("INSERT INTO aau_examination_definitions(id,version,definition) VALUES (%s,%s,%s) "
                     "ON CONFLICT DO NOTHING", (exam["id"], exam["version"], Jsonb(exam)))
        for capability in exam["capabilities"]:
            conn.execute(
                """INSERT INTO aau_examination_requirements(examination_id,version,capability_id,requirement)
                   VALUES (%s,%s,%s,%s) ON CONFLICT DO NOTHING""",
                (exam["id"], exam["version"], capability,
                 Jsonb({"adapter": "demonstration", "requiredConfirmedCapability": "scheduling"})))

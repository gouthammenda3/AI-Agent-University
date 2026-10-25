from fastapi import HTTPException
from psycopg.types.json import Jsonb
from . import storage
from .discovery import DiscoveryInput, fetch_manifest, make_report
from .environment import now
from .catalog import cap_name


def read(conn, user, id):
    return make_report(storage.get_agent(conn, user, id))


def save(user, id, data: DiscoveryInput):
    # Authenticate ownership before any outbound request; release DB connection during networking.
    with storage.pool.connection() as conn:
        storage.get_agent(conn, user, id)
    if data.method == "https":
        if not data.sourceUrl or data.manifest is not None:
            raise HTTPException(422, "HTTPS discovery requires only a source URL.")
        manifest = fetch_manifest(data.sourceUrl)
    else:
        if data.manifest is None or data.sourceUrl:
            raise HTTPException(422, "SDK discovery requires a manifest and no source URL.")
        manifest = data.manifest
        if len(manifest.model_dump_json().encode()) > 65536:
            raise HTTPException(422, "The discovery manifest must be at most 64 KiB.")
    with storage.pool.connection() as conn:
        conn.execute("SELECT id FROM aau_agents WHERE id=%s AND owner_id=%s FOR UPDATE", (id, user))
        record = storage.get_agent(conn, user, id)
        record["revision"] += 1
        record["updatedAt"] = now()
        record["discovery"] = {
            "manifest": manifest.model_dump(), "method": data.method,
            "source": data.sourceUrl if data.method == "https" else "SDK manifest import",
            "discoveredAt": now(), "profileRevision": record["revision"],
        }
        record["capabilityProfile"] = [
            c for c in record["capabilityProfile"]
            if c["confirmed"] or not c["reason"].startswith("Connector metadata")
        ]
        existing = {c["id"] for c in record["capabilityProfile"]}
        for key in make_report(record)["inferredCapabilities"]:
            if key not in existing:
                record["capabilityProfile"].append({
                    "id": key, "name": cap_name(key), "provenance": "system_inferred", "confirmed": False,
                    "reason": "Connector metadata suggests this capability. Not behaviorally assessed; review before test planning.",
                })
        conn.execute("UPDATE aau_agents SET revision=%s,profile=%s,updated_at=now() WHERE id=%s AND owner_id=%s",
                     (record["revision"], Jsonb(record), id, user))
        storage.persist_profile(conn, record)
        storage.audit(conn, user, "agent.discovery", id)
        return make_report(record)


def disconnect(conn, user, id):
    conn.execute("SELECT id FROM aau_agents WHERE id=%s AND owner_id=%s FOR UPDATE", (id, user))
    record = storage.get_agent(conn, user, id)
    record.pop("discovery", None)
    record["capabilityProfile"] = [
        c for c in record["capabilityProfile"]
        if c["confirmed"] or not c["reason"].startswith("Connector metadata")
    ]
    record["revision"] += 1
    record["updatedAt"] = now()
    conn.execute("UPDATE aau_agents SET revision=%s,profile=%s,updated_at=now() WHERE id=%s AND owner_id=%s",
                 (record["revision"], Jsonb(record), id, user))
    storage.persist_profile(conn, record)
    storage.audit(conn, user, "agent.disconnected", id)
    return make_report(record)

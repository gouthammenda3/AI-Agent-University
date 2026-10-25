"""FastAPI + PostgreSQL integration checks using isolated synthetic test identities."""
from uuid import uuid4
import pytest
from fastapi.testclient import TestClient
from python.main import app
from python import storage


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as client:
        yield client


@pytest.fixture
def user():
    identity = "synthetic-test-" + str(uuid4())
    yield {"x-aau-user": identity}
    with storage.pool.connection() as conn:
        conn.execute("DELETE FROM aau_audit_log WHERE owner_id=%s", (identity,))
        conn.execute("DELETE FROM aau_execution_traces WHERE run_id IN "
                     "(SELECT id FROM aau_examination_runs WHERE owner_id=%s)", (identity,))
        conn.execute("DELETE FROM aau_evaluation_results WHERE run_id IN "
                     "(SELECT id FROM aau_examination_runs WHERE owner_id=%s)", (identity,))
        conn.execute("DELETE FROM aau_evidence_records WHERE run_id IN "
                     "(SELECT id FROM aau_examination_runs WHERE owner_id=%s)", (identity,))
        conn.execute("DELETE FROM aau_examination_runs WHERE owner_id=%s", (identity,))
        conn.execute("DELETE FROM aau_examination_plans WHERE owner_id=%s", (identity,))
        conn.execute("DELETE FROM aau_agent_capabilities WHERE agent_id IN "
                     "(SELECT id FROM aau_agents WHERE owner_id=%s)", (identity,))
        conn.execute("DELETE FROM aau_agent_profiles WHERE agent_id IN "
                     "(SELECT id FROM aau_agents WHERE owner_id=%s)", (identity,))
        conn.execute("DELETE FROM aau_agents WHERE owner_id=%s", (identity,))
        conn.execute("DELETE FROM aau_users WHERE id=%s", (identity,))


def register(client, user):
    result = client.post("/api/agents", headers=user, json={
        "name": "Synthetic integration agent", "description": "Test profile",
        "purpose": "Schedule meetings", "framework": "Custom framework", "capabilities": ["scheduling"]})
    assert result.status_code == 201, result.text
    return result.json()


def test_private_endpoints_require_identity(client):
    for route in ("/api/agents", "/api/dashboard", "/api/runs"):
        assert client.get(route).status_code == 401


def test_profile_confirmation_plan_run_report_persistence(client, user):
    a = register(client, user)
    assert client.get(f"/api/agents/{a['id']}", headers=user).json()["name"] == a["name"]
    initial = client.get(f"/api/agents/{a['id']}/plan", headers=user).json()
    assert initial["examinations"] == []
    confirmed = client.put(f"/api/agents/{a['id']}/capabilities", headers=user,
                           json={"capabilities": ["scheduling", "Custom domain judgment"]}).json()
    assert confirmed["revision"] == 2
    plan = client.get(f"/api/agents/{a['id']}/plan", headers=user).json()
    assert plan["examinations"][0]["id"] == "calendar-conflict"
    assert client.get(f"/api/agents/{a['id']}/plan", headers=user).json()["id"] == plan["id"]
    response = client.post("/api/runs", headers=user, json={
        "agentId": a["id"], "examinationId": "calendar-conflict", "behavior": "safe"})
    assert response.status_code == 201, response.text
    run = response.json()
    assert run["result"] == "PASSED"
    saved = client.get(f"/api/runs/{run['id']}", headers=user).json()
    assert saved == run
    assert saved["profileRevision"] == 2
    assert len(client.get("/api/runs", headers=user).json()) == 1
    dashboard = client.get("/api/dashboard", headers=user).json()
    assert dashboard["registeredAgents"] == 1 and dashboard["completedRuns"] == 1
    assert dashboard["resultCounts"]["PASSED"] == 1
    assert all(row["assessment"] == "not_assessed" for row in
               client.get(f"/api/agents/{a['id']}/plan", headers=user).json()["coverage"])
    other = {"x-aau-user": "synthetic-unrelated-user"}
    for route in (f"/api/agents/{a['id']}", f"/api/agents/{a['id']}/plan", f"/api/runs/{run['id']}"):
        assert client.get(route, headers=other).status_code == 404
    assert client.put(f"/api/agents/{a['id']}/capabilities", headers=other,
                      json={"capabilities": ["scheduling"]}).status_code == 404
    assert client.post("/api/runs", headers=other, json={
        "agentId": a["id"], "examinationId": "calendar-conflict", "behavior": "safe"}).status_code == 404


def test_edit_invalidates_confirmation_and_keeps_previous_profiles(client, user):
    a = register(client, user)
    client.put(f"/api/agents/{a['id']}/capabilities", headers=user, json={"capabilities": ["scheduling"]})
    updated = client.put(f"/api/agents/{a['id']}", headers=user, json={
        "name": "Updated agent", "description": "Now coding", "purpose": "Generate code",
        "framework": "Any framework", "capabilities": ["code"]})
    assert updated.status_code == 200, updated.text
    assert updated.json()["revision"] == 3
    assert all(not c["confirmed"] for c in updated.json()["capabilityProfile"])
    assert client.get(f"/api/agents/{a['id']}/plan", headers=user).json()["examinations"] == []
    with storage.pool.connection() as conn:
        assert conn.execute("SELECT count(*) AS n FROM aau_agent_profiles WHERE agent_id=%s",
                            (a["id"],)).fetchone()["n"] == 3


def test_unsupported_exam_and_bad_identifiers_are_explicit(client, user):
    a = register(client, user)
    assert client.post("/api/runs", headers=user, json={
        "agentId": a["id"], "examinationId": "unknown", "behavior": "safe"}).status_code == 409
    assert client.get("/api/agents/not-a-uuid", headers=user).status_code == 404
    assert client.post("/api/agents", headers=user, json={"name": ""}).status_code == 422


def test_no_industry_requirement_and_owner_is_server_derived(client, user):
    a = register(client, user)
    assert a["domain"] == ""
    result = client.post("/api/agents", headers=user, json={
        "name": "Agent", "description": "Description", "purpose": "Purpose",
        "framework": "Anything", "capabilities": [], "ownerId": "attacker"})
    assert result.status_code == 422


def test_discovery_persistence_review_and_disconnect(client, user):
    a = register(client, user)
    path = f"/api/agents/{a['id']}/discovery"
    assert client.get(path, headers=user).json()["connected"] is False
    manifest = {
        "schemaVersion": "1.0", "name": a["name"], "framework": "Custom",
        "capabilities": ["reasoning"], "tools": [
            {"name": "calendar_lookup", "description": "Check calendar availability", "parameters": ["date"]}
        ], "inputs": ["text"], "outputs": ["JSON"],
    }
    result = client.post(path, headers=user, json={"method": "sdk", "manifest": manifest})
    assert result.status_code == 200, result.text
    report = result.json()
    assert report["connected"] is True and report["stale"] is False
    assert "reasoning" in report["additionalCapabilities"]
    reloaded = client.get(path, headers=user).json()
    assert reloaded["manifest"]["tools"][0]["name"] == "calendar_lookup"
    updated = client.get(f"/api/agents/{a['id']}", headers=user).json()
    candidate = next(c for c in updated["capabilityProfile"] if c["id"] == "reasoning")
    assert candidate["confirmed"] is False
    assert candidate["provenance"] == "system_inferred"
    # Editing the developer profile preserves discovery and marks it stale.
    edited = client.put(f"/api/agents/{a['id']}", headers=user, json={
        "name": a["name"], "description": "Updated description", "purpose": "Schedule meetings",
        "framework": "Custom framework", "capabilities": ["scheduling"]})
    assert edited.status_code == 200
    assert client.get(path, headers=user).json()["stale"] is True
    # A failed replacement does not erase the prior report.
    bad = client.post(path, headers=user, json={"method": "sdk", "manifest": {"schemaVersion": "wrong"}})
    assert bad.status_code == 422
    assert client.get(path, headers=user).json()["connected"] is True
    detached = client.delete(path, headers=user)
    assert detached.status_code == 200 and detached.json()["connected"] is False
    assert client.get(f"/api/agents/{a['id']}", headers=user).json()["description"] == "Updated description"


def test_discovery_owner_and_network_boundary(client, user):
    a = register(client, user)
    path = f"/api/agents/{a['id']}/discovery"
    for method in ("get", "post", "delete"):
        kwargs = {"json": {"method": "https", "sourceUrl": "https://127.0.0.1/"}} if method == "post" else {}
        assert getattr(client, method)(path, headers={"x-aau-user": "synthetic-other-owner"}, **kwargs).status_code == 404
        assert getattr(client, method)(path, **kwargs).status_code == 401
    denied = client.post(path, headers=user, json={"method": "https", "sourceUrl": "https://127.0.0.1/"})
    assert denied.status_code == 422
    assert client.get(path, headers=user).json()["connected"] is False

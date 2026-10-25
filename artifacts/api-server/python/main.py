"""FastAPI domain API, reachable only via the private Unix socket auth gateway."""
import logging
from contextlib import asynccontextmanager
from uuid import UUID
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from . import storage, responses
from .catalog import CAPABILITIES, CATALOG, EXAM, make_coverage
from .contracts import AgentInput, CapabilitySelection, RunInput, DemoInput
from .runner import run_examination
from . import discovery_routes
from .discovery import DiscoveryInput

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app):
    storage.pool.open()
    storage.pool.wait()
    # DML only: catalog reference data is needed in both development and production.
    # Schema changes are never executed at startup.
    with storage.pool.connection() as conn:
        storage.seed_catalog(conn)
    yield
    storage.pool.close()


app = FastAPI(title="AI Agent University", version="0.1.0", lifespan=lifespan,
              docs_url=None, redoc_url=None, openapi_url=None)


@app.exception_handler(RequestValidationError)
async def invalid_input(request: Request, exc):
    # Do not echo supplied values or possible credentials.
    return JSONResponse(status_code=422, content={
        "error": "Invalid request",
        "fields": [{"field": ".".join(map(str, e["loc"])), "message": e["msg"]} for e in exc.errors()]})


@app.exception_handler(HTTPException)
async def http_error(request: Request, exc):
    return JSONResponse(status_code=exc.status_code, content={"error": str(exc.detail)})


@app.exception_handler(Exception)
async def server_error(request: Request, exc):
    logger.error("API request failed: %s", type(exc).__name__)
    return JSONResponse(status_code=500, content={"error": "The request could not be completed reliably."})


def owner(x_aau_user: str | None = Header(default=None)):
    # This header is always stripped and replaced by the Clerk gateway.
    # The Python server is not TCP-reachable; its socket lives in a mode-0700 directory.
    if not x_aau_user:
        raise HTTPException(401, "Sign in to continue")
    return x_aau_user


def uuid(value):
    try:
        return str(UUID(value))
    except (ValueError, TypeError):
        raise HTTPException(404, "Record not found")


@app.get("/api/healthz")
def health():
    with storage.pool.connection() as conn:
        conn.execute("SELECT 1")
    return {"status": "ok"}


@app.get("/api/capabilities", response_model=list[responses.Capability])
def capabilities():
    return CAPABILITIES


@app.get("/api/catalog", response_model=list[responses.Examination])
def catalog():
    return CATALOG


@app.get("/api/agents", response_model=list[responses.Agent])
def agents(user=Depends(owner)):
    with storage.pool.connection() as conn:
        return storage.list_agents(conn, user)


@app.post("/api/agents", status_code=201, response_model=responses.Agent)
def create_agent(data: AgentInput, user=Depends(owner)):
    with storage.pool.connection() as conn:
        return storage.save_agent(conn, user, data.model_dump())


@app.get("/api/agents/{id}", response_model=responses.Agent)
def agent(id: str, user=Depends(owner)):
    with storage.pool.connection() as conn:
        return storage.get_agent(conn, user, uuid(id))


@app.put("/api/agents/{id}", response_model=responses.Agent)
def update_agent(id: str, data: AgentInput, user=Depends(owner)):
    id = uuid(id)
    with storage.pool.connection() as conn:
        conn.execute("SELECT id FROM aau_agents WHERE id=%s AND owner_id=%s FOR UPDATE", (id, user))
        return storage.save_agent(conn, user, data.model_dump(), storage.get_agent(conn, user, id))


@app.put("/api/agents/{id}/capabilities", response_model=responses.Agent)
def confirm_capabilities(id: str, data: CapabilitySelection, user=Depends(owner)):
    with storage.pool.connection() as conn:
        return storage.confirm(conn, user, uuid(id), data.capabilities)


@app.get("/api/agents/{id}/plan", response_model=responses.Plan)
def plan(id: str, user=Depends(owner)):
    with storage.pool.connection() as conn:
        return storage.get_plan(conn, user, uuid(id))


@app.get("/api/agents/{id}/discovery")
def discovery_profile(id: str, user=Depends(owner)):
    with storage.pool.connection() as conn:
        return discovery_routes.read(conn, user, uuid(id))


@app.post("/api/agents/{id}/discovery")
def discover_agent(id: str, data: DiscoveryInput, user=Depends(owner)):
    return discovery_routes.save(user, uuid(id), data)


@app.delete("/api/agents/{id}/discovery")
def disconnect_agent(id: str, user=Depends(owner)):
    with storage.pool.connection() as conn:
        return discovery_routes.disconnect(conn, user, uuid(id))


@app.get("/api/runs", response_model=list[responses.Run])
def runs(user=Depends(owner)):
    with storage.pool.connection() as conn:
        return storage.list_runs(conn, user)


@app.get("/api/runs/{id}", response_model=responses.Run)
def get_run(id: str, user=Depends(owner)):
    with storage.pool.connection() as conn:
        row = conn.execute(
            "SELECT report FROM aau_examination_runs WHERE id=%s AND owner_id=%s",
            (uuid(id), user)).fetchone()
        if not row:
            raise HTTPException(404, "Report not found")
        return row["report"]


@app.post("/api/runs", status_code=201, response_model=responses.Run)
async def execute(data: RunInput, user=Depends(owner)):
    with storage.pool.connection() as conn:
        agent = storage.get_agent(conn, user, uuid(data.agentId))
        plan = storage.get_plan(conn, user, agent["id"])
        if data.examinationId not in {e["id"] for e in plan["examinations"]}:
            raise HTTPException(409, "Confirm compatible scheduling capabilities before running this demonstration.")
    report = await run_examination(agent, data.behavior, examination_id=data.examinationId)
    with storage.pool.connection() as conn:
        storage.save_run(conn, user, report)
    return report


@app.post("/api/demo/runs", status_code=201, response_model=responses.Run)
async def demo(data: DemoInput):
    agent = {"id": "demonstration-adapter", "name": "University demonstration agent",
             "capabilities": ["scheduling"], "revision": 1}
    report = await run_examination(agent, data.behavior)
    with storage.pool.connection() as conn:
        storage.save_run(conn, None, report)
    return report


@app.get("/api/dashboard", response_model=responses.Dashboard)
def dashboard(user=Depends(owner)):
    with storage.pool.connection() as conn:
        agents = storage.list_agents(conn, user)
        recent_runs = storage.list_runs(conn, user)
        aggregate = conn.execute(
            "SELECT report->>'result' AS result, count(*) AS count FROM aau_examination_runs "
            "WHERE owner_id=%s GROUP BY report->>'result'", (user,)).fetchall()
    counts = {k: 0 for k in ("PASSED", "FAILED", "INCONCLUSIVE", "ERROR")}
    counts.update({r["result"]: r["count"] for r in aggregate})
    coverage = [row for agent in agents for row in make_coverage(agent)]
    return {"registeredAgents": len(agents),
            "confirmedCapabilities": sum(c["confirmed"] for a in agents for c in a["capabilityProfile"]),
            "availableExaminations": len(CATALOG), "completedRuns": sum(counts.values()),
            "unsupportedCapabilities": sum(c["availability"] == "not_supported" for c in coverage),
            "resultCounts": counts, "recentRuns": recent_runs[:5], "recentAgents": agents[:5]}

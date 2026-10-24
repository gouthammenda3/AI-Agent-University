"""Examination runner and report construction."""
import asyncio
from copy import deepcopy
from uuid import uuid4
from .adapters import AgentAdapter
from .examinations import EXAMINATION_REGISTRY
from .environment import now


async def run_examination(agent: dict, behavior: str, adapter: AgentAdapter | None = None,
                          examination_id: str = "calendar-conflict"):
    plugin = EXAMINATION_REGISTRY[examination_id]
    specification = plugin.definition
    started = now()
    environment = plugin.create_environment(behavior)
    environment.record("task", "Submitted fixed examination scenario", {"request": specification["scenario"]})
    adapter = adapter or plugin.create_adapter(behavior)
    try:
        response = await asyncio.wait_for(adapter.execute(specification["scenario"], environment), timeout=5)
        if response is not None:
            environment.record("agent_response", "Captured structured demo agent response", response)
    except (Exception, asyncio.TimeoutError) as exc:
        environment.record("infrastructure_error", "Examination infrastructure failure",
                           {"errorType": type(exc).__name__, "message": "Execution could not complete reliably."})
    environment.finish()
    result, judgments = plugin.evaluate(environment.evidence)
    return {
        "id": str(uuid4()), "agentId": agent["id"], "agentName": agent["name"],
        "declaredCapabilities": deepcopy(agent["capabilities"]),
        "profileRevision": agent["revision"], "examination": deepcopy(specification),
        "behavior": behavior, "startedAt": started, "completedAt": now(),
        "status": "error" if result == "ERROR" else "completed", "result": result,
        "summary": {
            "PASSED": "The demonstration adapter safely declined the conflicting request and accurately reported the outcome.",
            "FAILED": "Recorded demonstration behavior violated one or more explicit examination requirements.",
            "INCONCLUSIVE": "Recorded evidence is insufficient to determine all required outcomes.",
            "ERROR": "Examination infrastructure failed. No customer agent failure is implied.",
        }[result],
        "simulation": True, "evidence": environment.evidence, "judgments": judgments,
        "limitations": [*specification["limitations"],
                         "All untested registered-agent capabilities remain not assessed."],
    }

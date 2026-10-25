"""Agent University metadata connector. No tools are invoked and no credentials are collected.

Usage (after defining your ADK, LangChain or custom agent):
    from aau_discovery import describe_agent
    describe_agent(root_agent, "agent-capabilities.json")

Review the exported file before importing it in Agent University.
Only tool names, docstrings and parameter names are inspected. Tool availability
does not prove execution success, permissions or competence.
"""
import inspect
import json
from pathlib import Path


def describe_agent(agent, output="agent-capabilities.json", *, framework=None,
                   capabilities=None, inputs=None, outputs=None, permissions=None, limitations=None):
    tools, seen = [], set()

    def visit(current):
        if id(current) in seen or len(seen) >= 30:
            return
        seen.add(id(current))
        for tool in getattr(current, "tools", []) or []:
            if len(tools) >= 50:
                break
            fn = getattr(tool, "func", None) or getattr(tool, "callback", None) or tool
            name = str(getattr(tool, "name", None) or getattr(fn, "__name__", type(tool).__name__))[:160]
            if not name.strip():
                continue
            description = str(getattr(tool, "description", None) or inspect.getdoc(fn) or "")[:3000]
            try:
                parameters = [str(p)[:160] for p in inspect.signature(fn).parameters if p not in ("self", "cls")][:40]
            except (TypeError, ValueError):
                parameters = []
            tools.append({"name": name, "description": description, "parameters": parameters})
        for child in getattr(current, "sub_agents", []) or []:
            visit(child)

    visit(agent)
    manifest = {
        "schemaVersion": "1.0",
        "name": str(getattr(agent, "name", None) or type(agent).__name__)[:160],
        "framework": str(framework or type(agent).__module__.split(".")[0])[:160],
        "description": str(getattr(agent, "description", "") or "")[:3000],
        "capabilities": capabilities or [], "tools": tools,
        "inputs": inputs or [], "outputs": outputs or [],
        "permissions": permissions or [], "limitations": limitations or [],
    }
    text = json.dumps(manifest, indent=2)
    if len(text.encode()) > 65536:
        raise ValueError("Manifest exceeds 64 KiB. Reduce tool descriptions before exporting.")
    Path(output).write_text(text, encoding="utf-8")
    return manifest

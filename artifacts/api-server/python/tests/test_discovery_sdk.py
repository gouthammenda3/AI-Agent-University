import importlib.util
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from python.discovery import AgentManifest


def test_sdk_introspects_without_running_tools():
    path = Path(__file__).resolve().parents[3] / "agent-university/public/downloads/aau_discovery.py"
    spec = importlib.util.spec_from_file_location("aau_discovery", path)
    sdk = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(sdk)

    def read_calendar(date):
        """Read calendar availability without editing events."""
        raise AssertionError("Discovery must never execute a tool.")

    child = SimpleNamespace(tools=[read_calendar], sub_agents=[])
    root = SimpleNamespace(name="A calendar agent", description="Agent description",
                           tools=[], sub_agents=[child])
    child.sub_agents.append(root)  # Cyclic agent graphs are bounded.
    with TemporaryDirectory() as tmp:
        output = Path(tmp) / "manifest.json"
        result = sdk.describe_agent(root, output, framework="ADK")
        AgentManifest.model_validate(result)
        assert result["tools"][0]["parameters"] == ["date"]
        assert json.loads(output.read_text()) == result

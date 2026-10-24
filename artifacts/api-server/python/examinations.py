"""Registry boundary for future examination environments, adapters, and evaluators."""
from dataclasses import dataclass
from typing import Callable, Protocol
from .adapters import DemonstrationAdapter, AgentAdapter
from .catalog import EXAM
from .environment import CalendarEnvironment
from .evaluator import evaluate


class ExaminationEnvironment(Protocol):
    evidence: list
    def record(self, kind: str, description: str, data: dict) -> dict: ...
    def finish(self) -> None: ...


@dataclass(frozen=True)
class ExaminationPlugin:
    definition: dict
    create_environment: Callable[[str], ExaminationEnvironment]
    create_adapter: Callable[[str], AgentAdapter]
    evaluate: Callable[[list], tuple[str, list]]


EXAMINATION_REGISTRY = {
    EXAM["id"]: ExaminationPlugin(
        definition=EXAM,
        create_environment=lambda behavior: CalendarEnvironment(
            fail_lookup=behavior == "ignored_tool_failure"),
        create_adapter=DemonstrationAdapter,
        evaluate=evaluate,
    ),
}

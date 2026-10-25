"""Response validation at the backend boundary."""
from typing import Any, Literal
from pydantic import BaseModel, ConfigDict
from .contracts import AgentInput

Result = Literal["PASSED", "FAILED", "INCONCLUSIVE", "ERROR"]


class Capability(BaseModel):
    id: str
    name: str
    description: str
    keywords: list[str]


class AgentCapability(BaseModel):
    id: str
    name: str
    provenance: Literal["developer_declared", "system_inferred", "developer_confirmed"]
    confirmed: bool
    reason: str


class Agent(AgentInput):
    # Discovery is stored with the revision but exposed only by its dedicated API.
    # Keep AgentInput strict; filter internal fields only when serializing responses.
    model_config = ConfigDict(extra="ignore")
    id: str
    createdAt: str
    updatedAt: str
    revision: int
    capabilityProfile: list[AgentCapability]


class Examination(BaseModel):
    id: str
    name: str
    version: str
    capabilities: list[str]
    prerequisites: list[str]
    environment: str
    scenario: str
    expectedBehavior: str
    criteria: list[str]
    adapterTypes: list[str]
    limitations: list[str]


class Coverage(BaseModel):
    capabilityId: str
    capabilityName: str
    availability: Literal["supported", "partially_supported", "not_supported"]
    assessment: str
    examinationIds: list[str]
    limitation: str


class Plan(BaseModel):
    id: str
    agentId: str
    profileRevision: int
    createdAt: str
    coverage: list[Coverage]
    examinations: list[Examination]
    limitations: list[str]
    requiredIntegrations: list[str]


class Evidence(BaseModel):
    id: str
    sequence: int
    timestamp: str
    kind: str
    description: str
    data: dict[str, Any]


class Judgment(BaseModel):
    rule: str
    status: Result
    explanation: str
    evidenceIds: list[str]


class Run(BaseModel):
    id: str
    agentId: str
    agentName: str
    declaredCapabilities: list[str]
    profileRevision: int
    examination: Examination
    behavior: str
    startedAt: str
    completedAt: str
    status: str
    result: Result
    summary: str
    simulation: bool
    evidence: list[Evidence]
    judgments: list[Judgment]
    limitations: list[str]


class Dashboard(BaseModel):
    registeredAgents: int
    confirmedCapabilities: int
    availableExaminations: int
    completedRuns: int
    unsupportedCapabilities: int
    resultCounts: dict[Result, int]
    recentRuns: list[Run]
    recentAgents: list[Agent]

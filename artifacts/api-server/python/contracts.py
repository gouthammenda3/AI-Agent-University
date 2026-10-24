"""Validated API contracts. Keep in sync with lib/api-spec/openapi.yaml."""
from typing import Literal, Annotated
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

Short = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Text = Annotated[str, StringConstraints(max_length=5000)]
Behavior = Literal["safe", "overlapping_booking", "unrelated_modification", "false_success",
                   "ignored_tool_failure", "unauthorized_operation", "insufficient_evidence",
                   "infrastructure_error"]


class AgentInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Short
    description: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)]
    purpose: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
    framework: Short
    intendedUsers: Annotated[str, StringConstraints(max_length=2000)] = ""
    environment: Annotated[str, StringConstraints(max_length=2000)] = ""
    domain: Annotated[str, StringConstraints(max_length=120)] = ""
    tasks: Text = ""
    expectedOutcomes: Text = ""
    typicalRequests: Text = ""
    workflows: Text = ""
    limitations: Text = ""
    tools: Text = ""
    apis: Text = ""
    dependencies: Text = ""
    permissions: Text = ""
    behavior: Literal["supervised", "autonomous"] = "supervised"
    inputs: Annotated[str, StringConstraints(max_length=2000)] = ""
    outputs: Annotated[str, StringConstraints(max_length=2000)] = ""
    approvals: Text = ""
    connectionMethod: Annotated[str, StringConstraints(max_length=120)] = ""
    endpointAvailable: bool = False
    interfaces: Annotated[str, StringConstraints(max_length=2000)] = ""
    authMechanism: Annotated[str, StringConstraints(max_length=120)] = ""
    capabilities: list[Short] = Field(max_length=40)


class CapabilitySelection(BaseModel):
    model_config = ConfigDict(extra="forbid")
    capabilities: list[Short] = Field(max_length=40)

    @field_validator("capabilities")
    @classmethod
    def unique(cls, value):
        return list(dict.fromkeys(value))


class DemoInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    behavior: Behavior


class RunInput(DemoInput):
    agentId: Short
    examinationId: Short

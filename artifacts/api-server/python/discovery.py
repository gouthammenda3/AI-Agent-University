"""Read-only capability discovery. Metadata is evidence of advertised interfaces, not competence."""
import http.client
import ipaddress
import json
import socket
import ssl
import time
from typing import Literal
from urllib.parse import urlsplit
from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from typing_extensions import Annotated
from .catalog import profile

Short = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Text = Annotated[str, StringConstraints(max_length=3000)]


class ToolDescriptor(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Short
    description: Text = ""
    parameters: list[Short] = Field(default_factory=list, max_length=40)


class AgentManifest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    schemaVersion: Literal["1.0"]
    name: Short
    framework: Short
    description: Text = ""
    capabilities: list[Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]] = Field(default_factory=list, max_length=40)
    tools: list[ToolDescriptor] = Field(default_factory=list, max_length=50)
    inputs: list[Short] = Field(default_factory=list, max_length=30)
    outputs: list[Short] = Field(default_factory=list, max_length=30)
    permissions: list[Short] = Field(default_factory=list, max_length=30)
    limitations: list[Text] = Field(default_factory=list, max_length=30)


class DiscoveryInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    method: Literal["https", "sdk"]
    sourceUrl: Annotated[str, StringConstraints(max_length=2048)] = ""
    manifest: AgentManifest | None = None


def public_target(url):
    """Validate all DNS answers and pin the request to a public IP to prevent DNS rebinding."""
    try:
        parsed = urlsplit(url)
        port = parsed.port
    except ValueError:
        raise HTTPException(422, "Invalid endpoint port.")
    if (parsed.scheme != "https" or not parsed.hostname or port not in (None, 443)
            or parsed.username or parsed.password or parsed.query or parsed.fragment):
        raise HTTPException(422, "Use a public HTTPS URL on port 443 without credentials, query parameters or fragments.")
    try:
        addresses = socket.getaddrinfo(parsed.hostname, 443, type=socket.SOCK_STREAM)
        ips = list(dict.fromkeys(a[4][0] for a in addresses))
        if not ips or any(not ipaddress.ip_address(ip).is_global or ipaddress.ip_address(ip).is_multicast
                          or ipaddress.ip_address(ip).is_reserved for ip in ips):
            raise HTTPException(422, "Private, local and reserved network addresses are not allowed.")
    except (socket.gaierror, ValueError):
        raise HTTPException(422, "The discovery host could not be resolved.")
    return parsed.hostname, ips[0], parsed.path or "/"


class PinnedHTTPSConnection(http.client.HTTPSConnection):
    def __init__(self, host, ip):
        super().__init__(host, timeout=6, context=ssl.create_default_context())
        self.ip = ip

    def connect(self):
        sock = socket.create_connection((self.ip, 443), timeout=self.timeout)
        try:
            self.sock = self._context.wrap_socket(sock, server_hostname=self.host)
        except Exception:
            sock.close()
            raise


def fetch_manifest(url):
    host, ip, path = public_target(url)
    conn = PinnedHTTPSConnection(host, ip)
    try:
        conn.request("GET", path, headers={"Accept": "application/json", "User-Agent": "AgentUniversity-Discovery/1.0"})
        response = conn.getresponse()
        if response.status != 200:
            raise HTTPException(422, f"Discovery endpoint returned HTTP {response.status}. Redirects are not followed.")
        if response.getheader("Content-Type", "").split(";")[0].strip().lower() != "application/json":
            raise HTTPException(422, "The endpoint must return application/json.")
        raw = b""
        deadline = time.monotonic() + 10
        while len(raw) <= 65536:
            if time.monotonic() > deadline:
                raise HTTPException(422, "Discovery request exceeded its time limit.")
            chunk = response.read1(min(8192, 65537 - len(raw)))
            if not chunk:
                break
            raw += chunk
        if len(raw) > 65536:
            raise HTTPException(422, "The discovery manifest must be at most 64 KiB.")
        return AgentManifest.model_validate_json(raw)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(422, "Could not read a valid manifest. Check HTTPS, the schema and endpoint availability.")
    finally:
        conn.close()


def make_report(agent):
    discovery = agent.get("discovery")
    manifest = discovery["manifest"] if discovery else None
    developer_source = {**agent, "purpose": agent.get("description", "") + " " + agent.get("purpose", "")}
    declared = [c["id"] for c in profile(developer_source)]
    # Existing taxonomy rules are used only to propose test coverage, never as a score.
    source = {
        "capabilities": manifest["capabilities"],
        "purpose": manifest["description"],
        "tools": " ".join(t["name"] + " " + t["description"] for t in manifest["tools"]),
        "inputs": " ".join(manifest["inputs"]), "outputs": " ".join(manifest["outputs"]),
        "permissions": " ".join(manifest["permissions"]),
    } if manifest else None
    inferred = [c["id"] for c in profile(source)] if source else []
    additional = [c for c in inferred if c not in declared]
    missing = [c for c in declared if c not in inferred] if manifest else declared
    gaps = []
    if not discovery:
        gaps.append("Connect a read-only HTTPS manifest or import an SDK discovery report.")
    if not agent.get("typicalRequests"):
        gaps.append("Add representative requests so the test designer knows what success looks like.")
    if not agent.get("expectedOutcomes"):
        gaps.append("Define expected outcomes for the agent's tasks.")
    if not agent.get("permissions"):
        gaps.append("Declare access permissions and approval boundaries.")
    if not agent.get("limitations"):
        gaps.append("Describe known limitations or explicitly state that none are known.")
    if not agent.get("inputs") and not (manifest and manifest["inputs"]):
        gaps.append("Describe accepted inputs.")
    if not agent.get("outputs") and not (manifest and manifest["outputs"]):
        gaps.append("Describe expected output formats.")
    if manifest and manifest["name"].casefold() != agent["name"].casefold():
        gaps.append("The manifest name differs from the registered agent. Confirm that this is the intended connection.")
    if not inferred:
        gaps.append("No capability candidates could be identified. Add descriptive tool metadata.")
    stale = bool(discovery and discovery["profileRevision"] != agent["revision"])
    if stale:
        gaps.append("The developer profile changed after discovery. Refresh discovery before finalizing test design.")
    tests = [f"Design a representative success and failure scenario for {c.replace('_', ' ')}."
             for c in dict.fromkeys([*declared, *inferred])]
    if manifest:
        tests += [f"Check input validation, tool errors and approval boundaries for {t['name']}." for t in manifest["tools"][:15]]
    return {
        "connected": bool(discovery), "method": discovery["method"] if discovery else "none",
        "source": discovery["source"] if discovery else "", "discoveredAt": discovery["discoveredAt"] if discovery else "",
        "stale": stale, "manifest": manifest, "declaredCapabilities": declared,
        "inferredCapabilities": inferred, "additionalCapabilities": additional, "uncorroboratedClaims": missing,
        "readiness": "ready_for_test_design" if not gaps else "needs_information",
        "gaps": gaps, "suggestedTests": tests,
        "limitations": [
            "Discovery reads metadata only. No tool or agent task is executed.",
            "SDK reports and endpoint descriptions are connector-reported, not independently verified behavior.",
            "Missing metadata is not proof of missing capability. No capability score or certificate is issued.",
            "Readiness means enough information for test design, not an executable test adapter or a passed assessment.",
        ],
    }

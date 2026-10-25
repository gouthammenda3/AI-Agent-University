import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAgentDiscovery, useDiscoverAgent, useDisconnectAgent,
  getGetAgentDiscoveryQueryKey, getGetAgentQueryKey, getListAgentsQueryKey, getGetExaminationPlanQueryKey, getGetDashboardQueryKey,
  type Agent, type AgentManifest, type DiscoveryReport,
} from "@workspace/api-client-react";
import { Download, RefreshCw, Unplug, Upload, Copy } from "lucide-react";
import { Skeleton, ErrorBox } from "@/components/bits";
import { errMsg, fmtDate } from "@/lib/format";

const EXAMPLE: AgentManifest = {
  schemaVersion: "1.0", name: "Booking assistant", framework: "custom",
  description: "Books and moves meetings on a shared calendar.",
  capabilities: ["Calendar scheduling"],
  tools: [{ name: "create_event", description: "Create a calendar event.", parameters: ["title", "start", "end"] }],
  inputs: ["Natural language request"], outputs: ["Confirmation message"],
  permissions: ["calendar.read", "calendar.write"], limitations: ["Single time zone only"],
} as AgentManifest;
const EXAMPLE_JSON = JSON.stringify(EXAMPLE, null, 2);
const SDK_EXAMPLE = `from aau_discovery import describe_agent\n\ndescribe_agent(root_agent, 'agent-capabilities.json')`;

function Items({ items, empty = "None reported." }: { items: string[]; empty?: string }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((i, n) => <li key={n}>{i}</li>)}</ul>;
}
function Block({ title, children, note }: { title: string; note?: string; children: React.ReactNode }) {
  return <div className="panel p-5"><h3 className="text-lg font-semibold">{title}</h3>{note && <p className="hint mb-2">{note}</p>}<div className="mt-2">{children}</div></div>;
}

function Report({ r, agent }: { r: DiscoveryReport; agent: Agent }) {
  const urlRef = useRef<string | null>(null);
  useEffect(() => () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);
  const download = () => {
    const blob = new Blob([JSON.stringify({ agent, discoveryReport: r }, null, 2)], { type: "application/json" });
    const u = URL.createObjectURL(blob); urlRef.current = u;
    const a = document.createElement("a"); a.href = u; a.download = `${agent.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "agent"}-profile.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => { URL.revokeObjectURL(u); urlRef.current = null; }, 1000);
  };
  const m = r.manifest;
  return (
    <section className="space-y-4" data-testid="section-discovery-report">
      <div className="panel flex flex-wrap items-center gap-3 p-5">
        <div className="flex-1">
          <div className="eyebrow">Discovery report</div>
          <p className="text-sm">{r.connected ? <>Source: <span className="mono break-all">{r.source}</span> ({r.method}), discovered {fmtDate(r.discoveredAt)}</> : "No connector metadata collected yet."}</p>
          <p className="mt-1 text-sm"><span className="tag">{r.readiness === "ready_for_test_design" ? "Ready for test design" : "Needs information"}</span>
            {r.stale && <span className="tag ml-2">Stale: profile changed since discovery</span>}</p>
          <p className="hint mt-1">Metadata is self-reported by the agent owner or connector. It is not independently verified.</p>
        </div>
        <button className="btn" onClick={download} data-testid="button-download-profile"><Download className="h-4 w-4" />Download profile JSON</button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Block title="From your description" note="Explicit claims and keyword-based candidates from your developer profile."><Items items={r.declaredCapabilities} /></Block>
        <Block title="Derived from connector metadata" note="Candidates from advertised capabilities and tool descriptions. Review them in the Capability review tab."><Items items={r.inferredCapabilities} /></Block>
        <Block title="Additional capabilities" note="Found in metadata but not declared."><Items items={r.additionalCapabilities} /></Block>
        <Block title="Uncorroborated claims" note="Declared, with no supporting metadata found."><Items items={r.uncorroboratedClaims} /></Block>
      </div>
      {m && (
        <Block title={`Tools (${m.tools.length})`} note="Names and parameter names only. Tools are never run.">
          {m.tools.length === 0 ? <p className="text-sm text-muted-foreground">No tools reported.</p> : (
            <ul className="space-y-3">{m.tools.map((t, i) => (
              <li key={i} className="text-sm"><span className="mono font-medium">{t.name}</span>
                <span className="block text-muted-foreground">{t.description || "No description."}</span>
                <span className="mt-1 flex flex-wrap gap-1">{t.parameters.map((p, k) => <span key={k} className="tag">{p}</span>)}</span></li>))}
            </ul>)}
        </Block>
      )}
      {m && (
        <div className="grid gap-4 md:grid-cols-2">
          <Block title="Permissions"><Items items={m.permissions} /></Block>
          <Block title="Limits"><Items items={m.limitations} /></Block>
          <Block title="Inputs"><Items items={m.inputs} /></Block>
          <Block title="Outputs"><Items items={m.outputs} /></Block>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Block title="Readiness gaps"><Items items={r.gaps} empty="No gaps listed." /></Block>
        <Block title="Suggested tests" note="Starting points for test design."><Items items={r.suggestedTests} /></Block>
      </div>
      <Block title="Limitations of this report"><Items items={r.limitations} /></Block>
    </section>
  );
}

export function AgentDiscovery({ agent }: { agent: Agent }) {
  const id = agent.id;
  const qc = useQueryClient();
  const q = useGetAgentDiscovery(id);
  const discover = useDiscoverAgent();
  const disconnect = useDisconnectAgent();
  const [mode, setMode] = useState<"https" | "sdk">("https");
  const [url, setUrl] = useState("");
  const [json, setJson] = useState("");
  const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState("");
  const [localErr, setLocalErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const r = q.data;
  const busy = discover.isPending || disconnect.isPending;

  const inv = () => {
    for (const k of [getGetAgentQueryKey(id), getListAgentsQueryKey(), getGetExaminationPlanQueryKey(id), getGetDashboardQueryKey(), getGetAgentDiscoveryQueryKey(id)]) qc.invalidateQueries({ queryKey: k });
  };
  useEffect(() => { if (r?.connected && r.method === "https" && !url && r.source.startsWith("https://")) setUrl(r.source); }, [r, url]);

  const onFile = async (f?: File) => {
    if (!f) return;
    if (f.size > 65536) { setLocalErr("That file is larger than 64 KiB. Review it and trim it first."); return; }
    try { setJson(await f.text()); setLocalErr(""); }
    catch { setLocalErr("Could not read this file. Try selecting it again."); }
  };
  const submit = () => {
    setMsg(""); setLocalErr("");
    const done = { onSuccess: () => { setMsg("Discovery saved. It will still be here after a reload."); setConsent(false); inv(); } };
    if (mode === "https") {
      if (!/^https:\/\//i.test(url.trim())) { setLocalErr("Enter a full https:// URL."); return; }
      discover.mutate({ id, data: { method: "https", sourceUrl: url.trim() } }, done);
    } else {
      if (new Blob([json]).size > 65536) { setLocalErr("Manifest JSON must be at most 64 KiB."); return; }
      let manifest: AgentManifest;
      try { manifest = JSON.parse(json); } catch { setLocalErr("That is not valid JSON."); return; }
      discover.mutate({ id, data: { method: "sdk", manifest } }, done);
    }
  };
  const doDisconnect = () => {
    if (!window.confirm("Disconnect this agent? This removes the current discovery report and unconfirmed connector suggestions. Your profile, confirmed capabilities and revision history stay.")) return;
    setMsg(""); disconnect.mutate({ id }, { onSuccess: () => { setMsg("Disconnected."); inv(); } });
  };
  const copy = async (t: string) => {
    try { await navigator.clipboard.writeText(t); setMsg("Copied."); }
    catch { setLocalErr("Clipboard access is unavailable. Select and copy the example manually."); }
  };
  const connected = !!r?.connected;
  const err = localErr || (discover.isError ? errMsg(discover.error) : "") || (disconnect.isError ? errMsg(disconnect.error) : "");

  return (
    <section className="space-y-6" data-testid="section-discovery">
      <div className="panel p-5">
        <div className="eyebrow">Stage one</div>
        <h2 className="display text-2xl font-semibold">Connect and discover</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Share read-only metadata about your agent so tests can be designed around what it actually exposes. No agent tools or tasks are run, and no credentials are requested. Customer-agent execution is not implemented yet, and existing runs are still simulated.</p>
      </div>

      <div className="panel space-y-4 p-5">
        <div role="tablist" className="flex gap-2">
          {([["https", "Public HTTPS manifest"], ["sdk", "SDK file or JSON"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} data-testid={`tab-mode-${k}`} className={`btn ${mode === k ? "btn-primary" : ""}`}>{l}</button>
          ))}
        </div>
        {mode === "https" ? (
          <div className="space-y-3">
            <div>
              <label htmlFor="disc-url" className="lbl">Manifest URL</label>
              <input id="disc-url" className="field" inputMode="url" maxLength={2048} placeholder="https://example.org/agent-capabilities.json" value={url} onChange={(e) => setUrl(e.target.value)} data-testid="input-source-url" />
              <p className="hint mt-1">We send one GET request for metadata only. Port 443, no authentication, no query string, no redirects, response up to 64 KiB. Never put secrets in the URL.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ""; }} data-testid="input-sdk-file" />
              <button className="btn" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" />Import JSON file</button>
              <a className="btn" href={`${import.meta.env.BASE_URL}downloads/aau_discovery.py`} download data-testid="link-download-sdk"><Download className="h-4 w-4" />Download SDK (aau_discovery.py)</a>
            </div>
            <div>
              <label htmlFor="disc-json" className="lbl">Manifest JSON</label>
              <textarea id="disc-json" rows={8} className="field mono" value={json} onChange={(e) => setJson(e.target.value)} placeholder="Import a file or paste JSON here" data-testid="input-manifest-json" />
            </div>
            <p className="hint">Review docstrings for sensitive content before uploading. They are included in the file.</p>
          </div>
        )}
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} data-testid="check-consent" />
          I consent to AI Agent University storing this metadata with my agent. I have checked it contains no secrets or sensitive text.
        </label>
        {err && <div role="alert" className="text-sm text-destructive" data-testid="status-error">{err}</div>}
        {msg && <div role="status" className="text-sm" data-testid="text-discovery-status">{msg}</div>}
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" disabled={!consent || busy || (mode === "sdk" && !json.trim()) || (mode === "https" && !url.trim())} onClick={submit} data-testid="button-discover">
            {discover.isPending ? "Reading metadata..." : connected ? (mode === "https" && r?.method === "https" ? "Refresh discovery" : "Reconnect with this source") : "Connect and discover"}
            {connected && !discover.isPending && <RefreshCw className="h-4 w-4" />}
          </button>
          {connected && <button className="btn btn-danger" disabled={busy} onClick={doDisconnect} data-testid="button-disconnect"><Unplug className="h-4 w-4" />{disconnect.isPending ? "Disconnecting..." : "Disconnect"}</button>}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Block title="Manifest schema" note="Version 1.0. Fields are required; use empty arrays when none apply.">
          <pre className="mono max-h-64 overflow-auto rounded-lg bg-muted p-3 text-xs">{EXAMPLE_JSON}</pre>
          <button className="btn mt-2" onClick={() => copy(EXAMPLE_JSON)}><Copy className="h-4 w-4" />Copy example</button>
        </Block>
        <Block title="SDK example" note="Works on tool-bearing ADK, LangChain, or custom objects. It reads docstrings and parameter names and never runs your tools.">
          <pre className="mono overflow-auto rounded-lg bg-muted p-3 text-xs">{SDK_EXAMPLE}</pre>
          <button className="btn mt-2" onClick={() => copy(SDK_EXAMPLE)}><Copy className="h-4 w-4" />Copy</button>
        </Block>
      </div>

      {q.isLoading && <Skeleton />}
      {q.isError && <ErrorBox error={q.error} retry={() => q.refetch()} />}
      {r && !connected && <div className="panel p-5 text-sm text-muted-foreground" data-testid="text-not-connected">Not connected yet. The comparison below appears once you connect. This report compares only what your profile declares.</div>}
      {r && <Report r={r} agent={agent} />}
    </section>
  );
}

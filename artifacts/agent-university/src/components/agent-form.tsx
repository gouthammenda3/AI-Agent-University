import { useState, type FormEvent } from "react";
import { useListCapabilities, type AgentInput } from "@workspace/api-client-react";
import { Plus, X } from "lucide-react";

type F = { key: keyof AgentInput; label: string; hint?: string; area?: boolean; req?: boolean; max: number };
const SECTIONS: { title: string; blurb: string; fields: F[] }[] = [
  { title: "Identity", blurb: "What the agent is and why it exists.", fields: [
    { key: "name", label: "Agent name", req: true, max: 120 },
    { key: "framework", label: "Framework", hint: "For example LangGraph, CrewAI, custom code.", req: true, max: 120 },
    { key: "description", label: "Description", area: true, req: true, max: 5000 },
    { key: "purpose", label: "Purpose", area: true, req: true, max: 2000 },
    { key: "domain", label: "Domain", hint: "Industry or problem area, if any.", max: 120 },
    { key: "intendedUsers", label: "Intended users", area: true, max: 2000 },
    { key: "environment", label: "Operating environment", area: true, max: 2000 },
  ] },
  { title: "Work", blurb: "What it is asked to do, and what it must not.", fields: [
    { key: "tasks", label: "Tasks", area: true, max: 5000 },
    { key: "expectedOutcomes", label: "Expected outcomes", area: true, max: 5000 },
    { key: "typicalRequests", label: "Typical requests", area: true, max: 5000 },
    { key: "workflows", label: "Workflows", area: true, max: 5000 },
    { key: "limitations", label: "Known limitations", area: true, max: 5000 },
  ] },
  { title: "Tooling and access", blurb: "What it can reach and what it depends on.", fields: [
    { key: "tools", label: "Tools", area: true, max: 5000 },
    { key: "apis", label: "APIs", area: true, max: 5000 },
    { key: "dependencies", label: "Dependencies", area: true, max: 5000 },
    { key: "permissions", label: "Permissions", area: true, max: 5000 },
    { key: "approvals", label: "Approvals required", area: true, max: 5000 },
    { key: "inputs", label: "Inputs", area: true, max: 2000 },
    { key: "outputs", label: "Outputs", area: true, max: 2000 },
  ] },
  { title: "Connection", blurb: "Described for planning. After saving, use the Connect and discover tab to share read-only metadata (a public manifest URL or SDK file). Agent tools and tasks are never run.", fields: [
    { key: "connectionMethod", label: "Connection method", hint: "For example HTTP API, CLI, library call.", max: 120 },
    { key: "interfaces", label: "Interfaces", area: true, max: 2000 },
    { key: "authMechanism", label: "Authentication mechanism", hint: "Name the mechanism only. Do not enter secrets.", max: 120 },
  ] },
];

export function emptyAgent(): AgentInput {
  return { name: "", description: "", purpose: "", framework: "", behavior: "supervised", endpointAvailable: false, capabilities: [] };
}

export function AgentForm({ initial, onSubmit, pending, submitLabel }: { initial: AgentInput; onSubmit: (v: AgentInput) => void; pending: boolean; submitLabel: string }) {
  const [v, setV] = useState<AgentInput>(initial);
  const [custom, setCustom] = useState("");
  const caps = useListCapabilities();
  const set = (k: keyof AgentInput, val: unknown) => setV((p) => ({ ...p, [k]: val }));
  const toggle = (c: string) => set("capabilities", v.capabilities.includes(c) ? v.capabilities.filter((x) => x !== c) : [...v.capabilities, c]);
  const addCustom = () => {
    const c = custom.trim().slice(0, 120);
    if (c && !v.capabilities.includes(c) && v.capabilities.length < 40) set("capabilities", [...v.capabilities, c]);
    setCustom("");
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const out: Record<string, unknown> = { ...v };
    for (const k of Object.keys(out)) if (out[k] === "") delete out[k];
    for (const k of ["name", "description", "purpose", "framework"] as const) out[k] = (v[k] as string).trim();
    onSubmit(out as unknown as AgentInput);
  };
  const catalogNames = new Set((caps.data ?? []).flatMap((c) => [c.id, c.name]));
  return (
    <form onSubmit={submit} className="space-y-8" data-testid="form-agent">
      {SECTIONS.map((s) => (
        <fieldset key={s.title} className="panel p-5">
          <legend className="display px-2 text-xl font-semibold">{s.title}</legend>
          <p className="hint mb-4">{s.blurb}</p>
          <div className="grid gap-4 md:grid-cols-2">
            {s.fields.map((f) => {
              const id = `f-${f.key}`;
              const val = (v[f.key] as string | undefined) ?? "";
              return (
                <div key={f.key} className={f.area ? "md:col-span-2" : ""}>
                  <label htmlFor={id} className="lbl">{f.label}{f.req && <span className="text-destructive"> *</span>}</label>
                  {f.area
                    ? <textarea id={id} rows={3} maxLength={f.max} required={f.req} className="field" value={val} onChange={(e) => set(f.key, e.target.value)} data-testid={`input-${f.key}`} />
                    : <input id={id} maxLength={f.max} required={f.req} className="field" value={val} onChange={(e) => set(f.key, e.target.value)} data-testid={`input-${f.key}`} />}
                  {f.hint && <div className="hint mt-1">{f.hint}</div>}
                </div>
              );
            })}
            {s.title === "Tooling and access" && (
              <div>
                <label htmlFor="f-behavior" className="lbl">Operating mode</label>
                <select id="f-behavior" className="field" value={v.behavior ?? "supervised"} onChange={(e) => set("behavior", e.target.value)} data-testid="select-behavior">
                  <option value="supervised">Supervised (a person approves actions)</option>
                  <option value="autonomous">Autonomous (acts without approval)</option>
                </select>
              </div>
            )}
            {s.title === "Connection" && (
              <label className="flex items-center gap-2 text-sm md:pt-6">
                <input type="checkbox" checked={!!v.endpointAvailable} onChange={(e) => set("endpointAvailable", e.target.checked)} data-testid="check-endpoint" />
                An endpoint exists for this agent
              </label>
            )}
          </div>
        </fieldset>
      ))}

      <fieldset className="panel p-5">
        <legend className="display px-2 text-xl font-semibold">Declared capabilities</legend>
        <p className="hint mb-3">Optional. Pick what you claim the agent can do. The system will also suggest capabilities from your description, and you confirm the final list on the agent profile.</p>
        {caps.isLoading && <div className="skel h-10" />}
        <div className="flex flex-wrap gap-2">
          {(caps.data ?? []).map((c) => {
            const on = v.capabilities.includes(c.id) || v.capabilities.includes(c.name);
            return (
              <button type="button" key={c.id} title={c.description} aria-pressed={on} onClick={() => toggle(v.capabilities.includes(c.name) ? c.name : c.id)}
                className={`btn ${on ? "btn-primary" : ""}`} data-testid={`toggle-capability-${c.id}`}>{c.name}</button>
            );
          })}
        </div>
        <div className="mt-4 flex gap-2">
          <input className="field" maxLength={120} placeholder="Add a custom capability" value={custom} aria-label="Custom capability"
            onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustom(); } }} data-testid="input-custom-capability" />
          <button type="button" className="btn" onClick={addCustom} data-testid="button-add-capability"><Plus className="h-4 w-4" />Add</button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {v.capabilities.filter((c) => !catalogNames.has(c)).map((c) => (
            <span key={c} className="tag inline-flex items-center gap-1">{c}
              <button type="button" aria-label={`Remove ${c}`} onClick={() => toggle(c)}><X className="h-3 w-3" /></button></span>
          ))}
        </div>
      </fieldset>

      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={pending} data-testid="button-submit-agent">{pending ? "Saving..." : submitLabel}</button>
      </div>
    </form>
  );
}

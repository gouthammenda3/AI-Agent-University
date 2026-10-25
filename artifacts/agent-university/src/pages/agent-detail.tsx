import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAgent, useUpdateAgent, useConfirmCapabilities, useGetExaminationPlan, useExecuteExamination, useListRuns,
  getGetAgentQueryKey, getListAgentsQueryKey, getGetExaminationPlanQueryKey, getListRunsQueryKey, getGetDashboardQueryKey,
  type Agent, type AgentInput,
} from "@workspace/api-client-react";
import { Plus, Trash2 } from "lucide-react";
import { Shell, PageHead, Skeleton, ErrorBox, Empty, SimNotice, ResultBadge, List } from "@/components/bits";
import { AgentDiscovery } from "@/components/agent-discovery";
import { AgentForm } from "@/components/agent-form";
import { AVAIL_LABEL, BEHAVIORS, PROV_LABEL, errMsg, fmtDate } from "@/lib/format";

type Tab = "discover" | "capabilities" | "plan" | "run" | "profile";
const TABS: [Tab, string][] = [["discover", "Connect and discover"], ["capabilities", "Capability review"], ["plan", "Coverage and plan"], ["run", "Run setup"], ["profile", "Profile and edit"]];

function toInput(a: Agent): AgentInput {
  const { id: _i, createdAt: _c, updatedAt: _u, revision: _r, capabilityProfile: _p, ...rest } = a;
  void _i; void _c; void _u; void _r; void _p;
  return rest;
}

function useInvalidate(id: string) {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: getGetAgentQueryKey(id) });
    qc.invalidateQueries({ queryKey: getListAgentsQueryKey() });
    qc.invalidateQueries({ queryKey: getGetExaminationPlanQueryKey(id) });
    qc.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
  };
}

function CapabilityReview({ agent }: { agent: Agent }) {
  const inv = useInvalidate(agent.id);
  const confirm = useConfirmCapabilities();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [extra, setExtra] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [msg, setMsg] = useState("");
  const initFor = useRef("");
  const key = `${agent.id}:${agent.revision}`;
  useEffect(() => {
    if (initFor.current !== key) {
      initFor.current = key;
      setSel(new Set(agent.capabilityProfile.filter((c) => c.confirmed).map((c) => c.id)));
      setExtra([]);
      setRemoved(new Set());
    }
  }, [key, agent.capabilityProfile]);
  const toggle = (id: string) => setSel((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const addExtra = () => {
    const c = draft.trim().slice(0, 120);
    if (c && !extra.includes(c) && !agent.capabilityProfile.some((p) => p.name.toLowerCase() === c.toLowerCase())) setExtra([...extra, c]);
    setDraft("");
  };
  const remove = (id: string, name: string) => {
    if (!window.confirm(`Remove "${name}" from this agent's capabilities?`)) return;
    setRemoved((previous) => new Set([...previous, id]));
    setSel((previous) => { const next = new Set(previous); next.delete(id); return next; });
    setMsg(`${name} removed from your selection. Confirm capabilities to save.`);
  };
  const save = () => {
    setMsg("");
    confirm.mutate({ id: agent.id, data: { capabilities: [...sel, ...extra] } }, { onSuccess: () => { setMsg("Capabilities confirmed. Coverage and plan were refreshed."); inv(); }, onError: (e) => setMsg(errMsg(e)) });
  };
  const count = sel.size + extra.length;
  return (
    <section className="space-y-4">
      <p className="max-w-2xl text-sm text-muted-foreground">Capabilities are claims, not measurements. Suggestions come from your description; none count until you confirm them. Re-confirm after editing the profile.</p>
      {agent.capabilityProfile.length === 0 && extra.length === 0 && <Empty title="No capabilities suggested" body="Add a capability of your own below, then confirm." />}
      <ul className="space-y-2">
        {agent.capabilityProfile.filter((c) => !removed.has(c.id)).map((c) => (
          <li key={c.id} className="panel flex items-start gap-3 p-3" data-testid={`row-capability-${c.id}`}>
            <input id={`cap-${c.id}`} type="checkbox" className="mt-1" checked={sel.has(c.id)} onChange={() => toggle(c.id)} data-testid={`check-capability-${c.id}`} />
            <label htmlFor={`cap-${c.id}`} className="flex-1">
              <span className="font-medium">{c.name}</span>
              <span className="tag ml-2">{PROV_LABEL[c.provenance] ?? c.provenance}</span>
              {c.confirmed && <span className="tag ml-1">Confirmed</span>}
              <span className="block text-sm text-muted-foreground">{c.reason}</span>
            </label>
            <button className="btn btn-danger" onClick={() => remove(c.id, c.name)} disabled={confirm.isPending} aria-label={`Remove ${c.name}`} data-testid={`button-remove-${c.id}`}><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
        {extra.map((c) => (
          <li key={c} className="panel flex items-center gap-3 p-3">
            <input type="checkbox" checked readOnly aria-label={c} />
            <span className="flex-1 font-medium">{c} <span className="tag ml-2">Custom, unsaved</span></span>
            <button className="btn btn-danger" onClick={() => setExtra(extra.filter((x) => x !== c))} aria-label={`Discard ${c}`}><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <input className="field" aria-label="Custom capability" placeholder="Add a custom capability" value={draft} maxLength={120} onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addExtra(); } }} data-testid="input-custom-capability" />
        <button className="btn" onClick={addExtra} data-testid="button-add-capability"><Plus className="h-4 w-4" />Add</button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" onClick={save} disabled={confirm.isPending || count > 40} data-testid="button-confirm-capabilities">{confirm.isPending ? "Confirming..." : `Confirm ${count} capabilit${count === 1 ? "y" : "ies"}`}</button>
        {msg && <span role="status" className="text-sm" data-testid="text-confirm-status">{msg}</span>}
      </div>
    </section>
  );
}

function PlanView({ id }: { id: string }) {
  const q = useGetExaminationPlan(id);
  if (q.isLoading) return <Skeleton />;
  if (q.isError) return <ErrorBox error={q.error} retry={() => q.refetch()} />;
  const p = q.data!;
  return (
    <section className="space-y-6">
      <p className="text-sm text-muted-foreground">Plan for profile revision <span className="mono">{p.profileRevision}</span>, generated {fmtDate(p.createdAt)}. Availability says whether an examination exists. Assessment says whether your agent was measured. They are separate.</p>
      {p.coverage.length === 0 ? <Empty title="No confirmed capabilities" body="Confirm capabilities first to see which examinations cover them." /> : (
        <div className="panel overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="eyebrow border-b"><tr><th className="p-3">Capability</th><th className="p-3">Examination availability</th><th className="p-3">Assessment</th><th className="p-3">Examinations</th><th className="p-3">Limitation</th></tr></thead>
            <tbody>
              {p.coverage.map((c) => (
                <tr key={c.capabilityId} className="border-b align-top last:border-0" data-testid={`row-coverage-${c.capabilityId}`}>
                  <td className="p-3 font-medium">{c.capabilityName}</td>
                  <td className="p-3"><span className="tag">{AVAIL_LABEL[c.availability] ?? c.availability}</span></td>
                  <td className="p-3"><span className="tag">{c.assessment === "not_assessed" ? "Not assessed" : c.assessment.replace(/_/g, " ")}</span></td>
                  <td className="p-3">{c.examinationIds.length ? c.examinationIds.map((e) => <span key={e} className="tag mr-1">{e}</span>) : "None"}</td>
                  <td className="p-3 text-muted-foreground">{c.limitation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="panel p-5"><h3 className="mb-2 text-xl font-semibold">Planned examinations</h3>
          {p.examinations.length === 0 ? <p className="text-sm text-muted-foreground">No examination applies yet.</p> : (
            <ul className="space-y-2 text-sm">{p.examinations.map((e) => <li key={e.id}><span className="font-medium">{e.name}</span> <span className="mono text-xs text-muted-foreground">v{e.version}</span></li>)}</ul>)}
        </div>
        <div className="panel p-5"><h3 className="mb-2 text-xl font-semibold">Required integrations</h3><List items={p.requiredIntegrations} /></div>
      </div>
      <div className="panel p-5"><h3 className="mb-2 text-xl font-semibold">Plan limitations</h3><List items={p.limitations} /></div>
    </section>
  );
}

function RunSetup({ agent }: { agent: Agent }) {
  const [, nav] = useLocation();
  const qc = useQueryClient();
  const plan = useGetExaminationPlan(agent.id);
  const runs = useListRuns();
  const exec = useExecuteExamination();
  const [exam, setExam] = useState("");
  const [behavior, setBehavior] = useState("safe");
  const exams = plan.data?.examinations ?? [];
  const chosen = exam || exams[0]?.id || "";
  const mine = (runs.data ?? []).filter((r) => r.agentId === agent.id);
  const go = () => exec.mutate({ data: { agentId: agent.id, examinationId: chosen, behavior: behavior as never } }, {
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: getListRunsQueryKey() });
      qc.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
      nav(`/reports/${r.id}`);
    },
  });
  return (
    <section className="space-y-6">
      <SimNotice />
      {plan.isLoading && <Skeleton rows={2} />}
      {plan.isError && <ErrorBox error={plan.error} retry={() => plan.refetch()} />}
      {plan.data && exams.length === 0 && <Empty title="No examination to run" body="Confirm at least one capability that an examination covers, then return here." />}
      {exams.length > 0 && (
        <div className="panel space-y-5 p-5">
          <div>
            <label htmlFor="sel-exam" className="lbl">Examination</label>
            <select id="sel-exam" className="field" value={chosen} onChange={(e) => setExam(e.target.value)} data-testid="select-examination">
              {exams.map((e) => <option key={e.id} value={e.id}>{e.name} (v{e.version})</option>)}
            </select>
          </div>
          <fieldset>
            <legend className="lbl">Simulated behavior</legend>
            <p className="hint mb-2">Choose the scripted behavior the demonstration adapter will perform. This is not your agent.</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {BEHAVIORS.map((b) => (
                <label key={b.value} className={`panel flex cursor-pointer gap-2 p-3 ${behavior === b.value ? "border-primary bg-secondary" : ""}`}>
                  <input type="radio" name="behavior" value={b.value} checked={behavior === b.value} onChange={() => setBehavior(b.value)} data-testid={`radio-behavior-${b.value}`} />
                  <span><span className="block text-sm font-medium">{b.label}</span><span className="hint">{b.hint}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          {exec.isError && <div role="alert" className="text-sm text-destructive" data-testid="status-error">{errMsg(exec.error)}</div>}
          <button className="btn btn-primary" disabled={exec.isPending || !chosen} onClick={go} data-testid="button-run-examination">{exec.isPending ? "Running simulation..." : "Run simulated examination"}</button>
        </div>
      )}
      <div>
        <h3 className="mb-2 text-xl font-semibold">Previous runs for this agent</h3>
        {runs.isLoading ? <Skeleton rows={1} /> : mine.length === 0 ? <p className="text-sm text-muted-foreground">No runs yet. After editing and reconfirming, run again to re-examine.</p> : (
          <ul className="space-y-2">{mine.map((r) => (
            <li key={r.id}><Link href={`/reports/${r.id}`} className="panel flex flex-wrap items-center gap-3 p-3 text-sm hover:bg-secondary" data-testid={`link-run-${r.id}`}>
              <ResultBadge result={r.result} /><span className="font-medium">{r.examination.name}</span><span className="mono text-xs text-muted-foreground">rev {r.profileRevision}</span><span className="text-muted-foreground">{fmtDate(r.completedAt)}</span></Link></li>))}</ul>)}
      </div>
    </section>
  );
}

export default function AgentDetail() {
  const { id = "" } = useParams<{ id: string }>();
  const q = useGetAgent(id, { query: { enabled: !!id, queryKey: getGetAgentQueryKey(id) } });
  const update = useUpdateAgent();
  const inv = useInvalidate(id);
  const [tab, setTab] = useState<Tab>("discover");
  const [saved, setSaved] = useState("");
  const a = q.data;
  return (
    <Shell>
      <PageHead eyebrow="Agent" title={a?.name ?? "Agent"}>
        <Link href="/agents" className="btn" data-testid="link-back-agents">All agents</Link>
      </PageHead>
      {q.isLoading && <Skeleton />}
      {q.isError && <ErrorBox error={q.error} retry={() => q.refetch()} />}
      {a && (
        <>
          <p className="mb-1 text-sm">{a.purpose}</p>
          <p className="mono mb-5 text-xs text-muted-foreground">{a.framework} / revision {a.revision} / updated {fmtDate(a.updatedAt)}</p>
          <div role="tablist" className="mb-6 flex flex-wrap gap-1 border-b">
            {TABS.map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} data-testid={`tab-${k}`}
                className={`px-3 py-2 text-sm ${tab === k ? "border-b-2 border-primary font-semibold" : "text-muted-foreground"}`}>{l}</button>
            ))}
          </div>
          {tab === "discover" && <AgentDiscovery agent={a} />}
          {tab === "capabilities" && <CapabilityReview agent={a} />}
          {tab === "plan" && <PlanView id={a.id} />}
          {tab === "run" && <RunSetup agent={a} />}
          {tab === "profile" && (
            <div>
              <p className="mb-4 text-sm text-muted-foreground">Saving creates a new profile revision. Reconfirm capabilities afterwards, then re-examine.</p>
              {saved && <div role="status" className="panel mb-4 p-3 text-sm" data-testid="text-saved">{saved}</div>}
              {update.isError && <div role="alert" className="mb-4 text-sm text-destructive" data-testid="status-error">{errMsg(update.error)}</div>}
              <AgentForm key={a.revision} initial={toInput(a)} pending={update.isPending} submitLabel="Save changes"
                onSubmit={(data) => update.mutate({ id: a.id, data }, { onSuccess: () => { setSaved("Saved. Review capabilities again to reconfirm."); inv(); setTab("capabilities"); } })} />
            </div>
          )}
        </>
      )}
    </Shell>
  );
}

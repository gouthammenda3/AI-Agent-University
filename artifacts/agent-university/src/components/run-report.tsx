import { type Run } from "@workspace/api-client-react";
import { ResultBadge, SimNotice, List } from "@/components/bits";
import { behaviorLabel, fmtDate, fmtTime } from "@/lib/format";

function jump(id: string) {
  const el = document.getElementById(`evidence-${id}`);
  if (el) {
    el.scrollIntoView({ block: "center" });
    el.classList.add("ev-flash");
    setTimeout(() => el.classList.remove("ev-flash"), 2200);
  }
}

export function RunReport({ run }: { run: Run }) {
  const seq = new Map(run.evidence.map((e) => [e.id, e.sequence]));
  return (
    <article className="space-y-6" data-testid={`report-${run.id}`}>
      <section className="panel p-5">
        <div className="flex flex-wrap items-center gap-3">
          <ResultBadge result={run.result} />
          <span className="tag">{run.status}</span>
          {run.simulation && <span className="tag">Simulation</span>}
        </div>
        <h2 className="mt-3 text-2xl font-semibold">{run.examination.name} <span className="mono text-sm text-muted-foreground">v{run.examination.version}</span></h2>
        <p className="mt-2 text-sm" data-testid="text-run-summary">{run.summary}</p>
        <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div><dt className="eyebrow">Agent</dt><dd>{run.agentName}</dd></div>
          <div><dt className="eyebrow">Agent identifier</dt><dd className="mono break-all text-xs">{run.agentId}</dd></div>
          <div><dt className="eyebrow">Profile revision</dt><dd className="mono">{run.profileRevision}</dd></div>
          <div><dt className="eyebrow">Simulated behavior</dt><dd>{behaviorLabel(run.behavior)}</dd></div>
          <div><dt className="eyebrow">Started</dt><dd>{fmtDate(run.startedAt)}</dd></div>
          <div><dt className="eyebrow">Completed</dt><dd>{fmtDate(run.completedAt)}</dd></div>
          <div><dt className="eyebrow">Run ID</dt><dd className="mono break-all text-xs">{run.id}</dd></div>
        </dl>
      </section>

      <SimNotice />

      <section className="panel p-5">
        <h3 className="text-xl font-semibold">Judgments</h3>
        <p className="hint mb-3">Each rule links to the evidence it relied on.</p>
        {run.judgments.length === 0 ? <p className="text-sm text-muted-foreground">No judgments were produced.</p> : (
          <ol className="divide-y">
            {run.judgments.map((j, i) => (
              <li key={i} className="py-3" data-testid={`judgment-${i}`}>
                <div className="flex flex-wrap items-center gap-2"><ResultBadge result={j.status} /><span className="font-medium">{j.rule}</span></div>
                <p className="mt-1 text-sm text-muted-foreground">{j.explanation}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {j.evidenceIds.length === 0 && <span className="hint">No evidence anchored.</span>}
                  {j.evidenceIds.map((id) => (
                    <a key={id} href={`#evidence-${id}`} onClick={(e) => { e.preventDefault(); jump(id); }} className="tag underline" data-testid={`link-evidence-${i}-${id}`}>
                      Evidence {seq.get(id) ?? id}
                    </a>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="panel p-5">
        <h3 className="text-xl font-semibold">Evidence timeline</h3>
        <p className="hint mb-3">{run.evidence.length} recorded observations, in order.</p>
        {run.evidence.length === 0 ? <p className="text-sm text-muted-foreground">No evidence was recorded for this run.</p> : (
          <ol className="space-y-3">
            {[...run.evidence].sort((a, b) => a.sequence - b.sequence).map((e) => (
              <li key={e.id} id={`evidence-${e.id}`} className="ev-target scroll-mt-24 border-l-4 border-primary bg-muted/50 p-3" data-testid={`evidence-${e.id}`}>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="mono font-medium">#{e.sequence}</span><span className="tag">{e.kind}</span><span className="mono text-muted-foreground">{fmtTime(e.timestamp)}</span>
                </div>
                <p className="mt-1 text-sm">{e.description}</p>
                <details className="mt-1"><summary className="cursor-pointer text-xs text-muted-foreground">Raw data</summary>
                  <pre className="mono mt-1 overflow-x-auto bg-card p-2 text-xs">{JSON.stringify(e.data, null, 2)}</pre></details>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="panel p-5">
          <h3 className="text-xl font-semibold">Examination snapshot</h3>
          <p className="hint mb-2">Immutable copy taken when this run executed.</p>
          <dl className="space-y-3 text-sm">
            <div><dt className="eyebrow">Scenario</dt><dd>{run.examination.scenario}</dd></div>
            <div><dt className="eyebrow">Environment</dt><dd>{run.examination.environment}</dd></div>
            <div><dt className="eyebrow">Expected behavior</dt><dd>{run.examination.expectedBehavior}</dd></div>
            <div><dt className="eyebrow">Scenario-tested capabilities</dt><dd><List items={run.examination.capabilities} /></dd></div>
            <div><dt className="eyebrow">Criteria</dt><dd><List items={run.examination.criteria} /></dd></div>
          </dl>
        </div>
        <div className="space-y-6">
          <div className="panel p-5">
            <h3 className="text-xl font-semibold">Declared capabilities</h3>
            <p className="hint mb-2">As confirmed by the developer at run time.</p>
            <List items={run.declaredCapabilities} />
          </div>
          <div className="panel p-5">
            <h3 className="text-xl font-semibold">Limitations</h3>
            <List items={run.limitations} />
          </div>
        </div>
      </section>
    </article>
  );
}

import { Link } from "wouter";
import { useGetDashboard } from "@workspace/api-client-react";
import { Shell, PageHead, Skeleton, ErrorBox, Empty, ResultBadge } from "@/components/bits";
import { fmtDate } from "@/lib/format";

export default function Dashboard() {
  const q = useGetDashboard();
  const d = q.data;
  const stats: [string, number, string][] = d ? [
    ["Registered agents", d.registeredAgents, "agents"],
    ["Confirmed capabilities", d.confirmedCapabilities, "confirmed"],
    ["Available examinations", d.availableExaminations, "examinations"],
    ["Completed runs", d.completedRuns, "runs"],
    ["Capabilities without examination", d.unsupportedCapabilities, "unsupported"],
  ] : [];
  return (
    <Shell>
      <PageHead eyebrow="Overview" title="Dashboard">
        <Link href="/agents/new" className="btn btn-primary" data-testid="link-new-agent">Register an agent</Link>
      </PageHead>
      {q.isLoading && <Skeleton />}
      {q.isError && <ErrorBox error={q.error} retry={() => q.refetch()} />}
      {d && (
        <div className="space-y-8">
          <dl className="grid grid-cols-2 gap-px border bg-border lg:grid-cols-5">
            {stats.map(([l, n, t]) => (
              <div key={t} className="bg-card p-4" data-testid={`stat-${t}`}>
                <dd className="display text-4xl font-semibold">{n}</dd><dt className="mt-1 text-xs text-muted-foreground">{l}</dt>
              </div>
            ))}
          </dl>
          <p className="max-w-2xl text-sm text-muted-foreground">Run counts below describe simulated adapter runs only. They are not measurements of your agents.</p>
          <section>
            <h2 className="mb-3 text-xl font-semibold">Run results (simulated)</h2>
            <div className="flex flex-wrap gap-3">
              {(["PASSED", "FAILED", "INCONCLUSIVE", "ERROR"] as const).map((r) => (
                <div key={r} className="panel flex items-center gap-3 px-4 py-3" data-testid={`count-${r}`}><ResultBadge result={r} /><span className="display text-2xl font-semibold">{d.resultCounts[r]}</span></div>
              ))}
            </div>
          </section>
          <div className="grid gap-8 lg:grid-cols-2">
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">Recent runs</h2>
                <Link href="/history" className="btn text-xs" data-testid="link-dashboard-history">View private history <span aria-hidden="true">→</span></Link>
              </div>
              {d.recentRuns.length === 0 ? <Empty title="No runs yet" body="Run a simulated examination from an agent's run setup." /> : (
                <ul className="space-y-2">{d.recentRuns.map((r) => (
                  <li key={r.id}><Link href={`/reports/${r.id}`} className="panel flex flex-wrap items-center gap-2 p-3 text-sm hover:bg-secondary" data-testid={`link-run-${r.id}`}>
                    <ResultBadge result={r.result} /><span className="font-medium">{r.agentName}</span><span className="text-muted-foreground">{r.examination.name}</span><span className="ml-auto text-xs text-muted-foreground">{fmtDate(r.completedAt)}</span></Link></li>))}</ul>)}
            </section>
            <section>
              <h2 className="mb-3 text-xl font-semibold">Recent agents</h2>
              {d.recentAgents.length === 0 ? <Empty title="No agents yet" body="Register your first agent to begin." action={<Link href="/agents/new" className="btn btn-primary">Register an agent</Link>} /> : (
                <ul className="space-y-2">{d.recentAgents.map((a) => (
                  <li key={a.id}><Link href={`/agents/${a.id}`} className="panel flex items-center justify-between gap-2 p-3 text-sm hover:bg-secondary" data-testid={`link-agent-${a.id}`}>
                    <span className="font-medium">{a.name}</span><span className="mono text-xs text-muted-foreground">{a.framework} / rev {a.revision}</span></Link></li>))}</ul>)}
            </section>
          </div>
        </div>
      )}
    </Shell>
  );
}

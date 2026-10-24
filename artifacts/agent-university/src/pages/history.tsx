import { Link } from "wouter";
import { useListRuns } from "@workspace/api-client-react";
import { Shell, PageHead, Skeleton, ErrorBox, Empty, ResultBadge } from "@/components/bits";
import { behaviorLabel, fmtDate } from "@/lib/format";

export default function History() {
  const q = useListRuns();
  return (
    <Shell>
      <PageHead eyebrow="Record" title="Run history" />
      <p className="mb-6 text-sm text-muted-foreground">Your most recent 500 persisted runs. All runs use the simulated adapter. Public demo runs are separate from your private history.</p>
      {q.isLoading && <Skeleton />}
      {q.isError && <ErrorBox error={q.error} retry={() => q.refetch()} />}
      {q.data && q.data.length === 0 && <Empty title="No runs recorded" body="Register an agent, confirm scheduling capabilities, and run its examination plan to save a private demonstration report." action={<Link href="/agents" className="btn btn-primary">Open your agents</Link>} />}
      {q.data && q.data.length > 0 && (
        <div className="panel overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="eyebrow border-b"><tr><th className="p-3">Result</th><th className="p-3">Agent</th><th className="p-3">Examination</th><th className="p-3">Behavior</th><th className="p-3">Completed</th><th className="p-3"><span className="sr-only">Report</span></th></tr></thead>
            <tbody>{q.data.map((r) => (
              <tr key={r.id} className="border-b last:border-0" data-testid={`row-run-${r.id}`}>
                <td className="p-3"><ResultBadge result={r.result} /></td><td className="p-3">{r.agentName}</td>
                <td className="p-3">{r.examination.name} <span className="mono text-xs text-muted-foreground">v{r.examination.version}</span></td>
                <td className="p-3">{behaviorLabel(r.behavior)}</td><td className="p-3">{fmtDate(r.completedAt)}</td>
                <td className="p-3"><Link href={`/reports/${r.id}`} className="underline" data-testid={`link-report-${r.id}`}>Open report</Link></td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
    </Shell>
  );
}

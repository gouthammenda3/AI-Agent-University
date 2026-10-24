import { Link } from "wouter";
import { useListAgents } from "@workspace/api-client-react";
import { Shell, PageHead, Skeleton, ErrorBox, Empty } from "@/components/bits";
import { fmtDate } from "@/lib/format";

export default function Agents() {
  const q = useListAgents();
  return (
    <Shell>
      <PageHead eyebrow="Registry" title="Agents">
        <Link href="/agents/new" className="btn btn-primary" data-testid="link-new-agent">Register an agent</Link>
      </PageHead>
      {q.isLoading && <Skeleton />}
      {q.isError && <ErrorBox error={q.error} retry={() => q.refetch()} />}
      {q.data && q.data.length === 0 && (
        <Empty title="No agents registered" body="Describe your agent, confirm what it claims to do, and see which examinations apply." action={<Link href="/agents/new" className="btn btn-primary">Register an agent</Link>} />
      )}
      {q.data && q.data.length > 0 && (
        <ul className="grid gap-3">
          {q.data.map((a) => (
            <li key={a.id}>
              <Link href={`/agents/${a.id}`} className="panel block p-4 hover:bg-secondary" data-testid={`card-agent-${a.id}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="display text-xl font-semibold">{a.name}</span>
                  <span className="mono text-xs text-muted-foreground">rev {a.revision} / updated {fmtDate(a.updatedAt)}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{a.purpose}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="tag">{a.framework}</span>
                  <span className="tag">{a.behavior ?? "supervised"}</span>
                  <span className="tag">{a.capabilityProfile.filter((c) => c.confirmed).length} of {a.capabilityProfile.length} capabilities confirmed</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}

import { Link, useParams } from "wouter";
import { useGetRun, getGetRunQueryKey } from "@workspace/api-client-react";
import { Shell, PageHead, Skeleton, ErrorBox } from "@/components/bits";
import { RunReport } from "@/components/run-report";

export default function Report() {
  const { id = "" } = useParams<{ id: string }>();
  const q = useGetRun(id, { query: { enabled: !!id, queryKey: getGetRunQueryKey(id) } });
  return (
    <Shell>
      <PageHead eyebrow="Evidence report" title="Examination report">
        <Link href="/history" className="btn" data-testid="link-back-history">Run history</Link>
        {q.data && <Link href={`/agents/${q.data.agentId}`} className="btn" data-testid="link-agent">Agent profile</Link>}
      </PageHead>
      {q.isLoading && <Skeleton rows={4} />}
      {q.isError && <ErrorBox error={q.error} retry={() => q.refetch()} />}
      {q.data && <RunReport run={q.data} />}
    </Shell>
  );
}

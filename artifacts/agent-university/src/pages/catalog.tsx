import { useListExaminations, useListCapabilities } from "@workspace/api-client-react";
import { Shell, PageHead, Skeleton, ErrorBox, Empty, List } from "@/components/bits";

export default function Catalog() {
  const q = useListExaminations();
  const caps = useListCapabilities();
  return (
    <Shell>
      <PageHead eyebrow="Versioned and public" title="Examination catalog" />
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">Every examination is published with its scenario, expected behavior, criteria, and limits. A run stores an immutable copy of the version it used.</p>
      {q.isLoading && <Skeleton />}
      {q.isError && <ErrorBox error={q.error} retry={() => q.refetch()} />}
      {q.data && q.data.length === 0 && <Empty title="No examinations published" body="Check back soon." />}
      <div className="space-y-6">
        {q.data?.map((e) => (
          <article key={e.id} className="panel p-5" data-testid={`card-examination-${e.id}`}>
            <div className="flex flex-wrap items-baseline gap-3"><h2 className="text-2xl font-semibold">{e.name}</h2><span className="tag">v{e.version}</span><span className="mono text-xs text-muted-foreground">{e.id}</span></div>
            <p className="mt-2 text-sm">{e.scenario}</p>
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              <div><div className="eyebrow mb-1">Environment</div><p className="text-sm">{e.environment}</p></div>
              <div><div className="eyebrow mb-1">Expected behavior</div><p className="text-sm">{e.expectedBehavior}</p></div>
              <div><div className="eyebrow mb-1">Criteria</div><List items={e.criteria} /></div>
              <div><div className="eyebrow mb-1">Prerequisites</div><List items={e.prerequisites} /></div>
              <div><div className="eyebrow mb-1">Capabilities covered</div><div className="flex flex-wrap gap-1.5">{e.capabilities.map((c) => <span key={c} className="tag">{caps.data?.find((x) => x.id === c)?.name ?? c}</span>)}</div></div>
              <div><div className="eyebrow mb-1">Adapter types</div><div className="flex flex-wrap gap-1.5">{e.adapterTypes.map((c) => <span key={c} className="tag">{c}</span>)}</div></div>
            </div>
            <div className="mt-4"><div className="eyebrow mb-1">Limitations</div><List items={e.limitations} /></div>
          </article>
        ))}
      </div>
    </Shell>
  );
}

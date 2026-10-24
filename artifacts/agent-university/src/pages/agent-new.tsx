import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateAgent, getListAgentsQueryKey, getGetDashboardQueryKey } from "@workspace/api-client-react";
import { Shell, PageHead } from "@/components/bits";
import { AgentForm, emptyAgent } from "@/components/agent-form";
import { errMsg } from "@/lib/format";

export default function AgentNew() {
  const [, nav] = useLocation();
  const qc = useQueryClient();
  const m = useCreateAgent();
  return (
    <Shell>
      <PageHead eyebrow="Onboarding" title="Register an agent" />
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">Tell us what your agent is for. Nothing here is verified. After saving, the system suggests capabilities from your description and you decide which ones to confirm.</p>
      {m.isError && <div role="alert" className="panel mb-4 border-destructive/50 p-3 text-sm text-destructive" data-testid="status-error">{errMsg(m.error)}</div>}
      <AgentForm initial={emptyAgent()} pending={m.isPending} submitLabel="Save and review capabilities"
        onSubmit={(data) => m.mutate({ data }, { onSuccess: (a) => {
          qc.invalidateQueries({ queryKey: getListAgentsQueryKey() });
          qc.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          nav(`/agents/${a.id}`);
        } })} />
    </Shell>
  );
}

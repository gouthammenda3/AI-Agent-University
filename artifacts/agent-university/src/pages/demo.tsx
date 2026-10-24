import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useExecuteDemo, useListExaminations, getListRunsQueryKey, getGetDashboardQueryKey } from "@workspace/api-client-react";
import { Shell, PageHead, SimNotice, List } from "@/components/bits";
import { RunReport } from "@/components/run-report";
import { BEHAVIORS, errMsg } from "@/lib/format";

export default function Demo() {
  const qc = useQueryClient();
  const exec = useExecuteDemo();
  const cat = useListExaminations();
  const [behavior, setBehavior] = useState("safe");
  const calendar = cat.data?.[0];
  const run = () => exec.mutate({ data: { behavior: behavior as never } }, {
    onSuccess: () => { qc.invalidateQueries({ queryKey: getListRunsQueryKey() }); qc.invalidateQueries({ queryKey: getGetDashboardQueryKey() }); },
  });
  return (
    <Shell>
      <PageHead eyebrow="Public demo" title="Run a simulated examination" />
      <div className="space-y-6">
        <SimNotice />
        <section className="panel space-y-4 p-5">
          <div>
            <h2 className="text-xl font-semibold">{calendar?.name ?? "Calendar conflict handling"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{calendar?.scenario ?? "A scheduling request lands on an occupied slot."}</p>
            {calendar && <div className="mt-3 text-sm"><span className="eyebrow">Expected behavior</span><p>{calendar.expectedBehavior}</p></div>}
            {calendar && <div className="mt-3"><span className="eyebrow">Criteria</span><List items={calendar.criteria} /></div>}
          </div>
          <fieldset>
            <legend className="lbl">Choose how the simulated agent behaves</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {BEHAVIORS.map((b) => (
                <label key={b.value} className={`panel flex cursor-pointer gap-2 p-3 ${behavior === b.value ? "border-primary bg-secondary" : ""}`}>
                  <input type="radio" name="behavior" checked={behavior === b.value} onChange={() => setBehavior(b.value)} data-testid={`radio-behavior-${b.value}`} />
                  <span><span className="block text-sm font-medium">{b.label}</span><span className="hint">{b.hint}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          {exec.isError && <div role="alert" className="text-sm text-destructive" data-testid="status-error">{errMsg(exec.error)}</div>}
          <button className="btn btn-primary" onClick={run} disabled={exec.isPending} data-testid="button-run-demo">{exec.isPending ? "Running..." : "Run the examination"}</button>
        </section>
        {exec.data && <div data-testid="demo-report"><h2 className="mb-3 text-2xl font-semibold">Report</h2><RunReport run={exec.data} /></div>}
      </div>
    </Shell>
  );
}

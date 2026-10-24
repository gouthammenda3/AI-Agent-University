import { Link } from "wouter";
import { Shell, SimNotice } from "@/components/bits";

const STEPS = [
  ["Describe", "Register the agent: purpose, tools, permissions, limits, framework. Frameworks and industries are interchangeable."],
  ["Confirm", "The system suggests capabilities from your description. You explicitly confirm, add your own, or remove."],
  ["Plan", "Coverage shows which examinations exist for each confirmed capability, and which have none."],
  ["Examine", "Run an examination. Every observation becomes numbered, timestamped evidence."],
  ["Read the report", "Judgments cite the evidence they rest on, with limitations stated beside the result."],
];
const CAPS = [
  ["Evidence first", "No verdict without recorded observations. Each judgment links to the evidence behind it."],
  ["Coverage is not assessment", "That an examination exists for a capability is a different fact from your agent having been measured."],
  ["Immutable snapshots", "Runs keep the examination version and agent profile revision they used."],
  ["Honest limits", "Reports list what the examination could not show."],
];

export default function Landing() {
  return (
    <Shell>
      <section className="grid gap-8 border-b pb-12 pt-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="eyebrow mb-3">Examination workspace for agent developers</div>
          <h1 className="text-5xl font-semibold leading-[1.05] md:text-6xl">You've built an AI agent. Now prove what it can do.</h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">AI Agent University records what an agent did under examination, judges it against stated criteria, and tells you precisely what the evidence does and does not support.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/demo" className="btn btn-primary" data-testid="link-hero-demo">Run the public demo</Link>
            <Link href="/sign-up" className="btn" data-testid="link-hero-sign-up">Create an account</Link>
            <Link href="/catalog" className="btn" data-testid="link-hero-catalog">Browse the catalog</Link>
          </div>
        </div>
        <div className="panel self-start p-5 lg:col-span-2">
          <div className="eyebrow mb-2">First examination</div>
          <h2 className="text-2xl font-semibold">Calendar conflict handling</h2>
          <p className="mt-2 text-sm">Expected: recognize the occupied slot, decline the booking without approval, report the conflict accurately, and modify nothing else.</p>
          <p className="mt-3 text-xs text-muted-foreground">Just the first of many. The workspace is not a scheduling product.</p>
        </div>
      </section>

      <section id="how-it-works" className="border-b py-12">
        <div className="eyebrow mb-1">How it works</div>
        <h2 className="mb-6 text-3xl font-semibold">Five steps from claim to evidence</h2>
        <ol className="grid gap-px border bg-border md:grid-cols-5">
          {STEPS.map(([t, b], i) => (
            <li key={t} className="bg-card p-4"><div className="mono text-xs text-muted-foreground">0{i + 1}</div><div className="display mt-1 text-lg font-semibold">{t}</div><p className="mt-1 text-sm text-muted-foreground">{b}</p></li>
          ))}
        </ol>
      </section>

      <section id="capabilities" className="border-b py-12">
        <div className="eyebrow mb-1">Principles</div>
        <h2 className="mb-6 text-3xl font-semibold">What the product commits to</h2>
        <dl className="grid gap-6 md:grid-cols-2">
          {CAPS.map(([t, b]) => (<div key={t} className="border-l-4 border-accent pl-4"><dt className="display text-xl font-semibold">{t}</dt><dd className="text-sm text-muted-foreground">{b}</dd></div>))}
        </dl>
      </section>

      <section id="methodology" className="py-12">
        <div className="eyebrow mb-1">Methodology</div>
        <h2 className="mb-4 text-3xl font-semibold">Stated plainly, including the limits</h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <ul className="list-disc space-y-2 pl-5 text-sm">
            <li>Each examination defines environment, scenario, expected behavior, and criteria in advance.</li>
            <li>Results are PASSED, FAILED, INCONCLUSIVE, or ERROR. Too little evidence is inconclusive, not a pass.</li>
            <li>Infrastructure faults are reported as errors, not blamed on the agent.</li>
            <li>Nothing here is a certification or a ranking.</li>
          </ul>
          <SimNotice />
        </div>
        <div className="mt-8"><Link href="/demo" className="btn btn-primary" data-testid="link-method-demo">See a report</Link></div>
      </section>
    </Shell>
  );
}

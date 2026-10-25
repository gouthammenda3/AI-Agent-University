import { useEffect } from "react";
import { Link } from "wouter";
import { ArrowRight, Check, CircleDollarSign, LockKeyhole, ShieldCheck } from "lucide-react";
import { PageHead, Shell } from "@/components/bits";

function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · AI Agent University`;
    return () => { document.title = "AI Agent University · Evidence-first agent examinations"; };
  }, [title]);
}

function useHashAnchor() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
}

export function Security() {
  usePageTitle("Security");
  useHashAnchor();
  return (
    <Shell>
      <PageHead eyebrow="Trust & transparency" title="Security, without the guesswork" />
      <p className="mb-8 max-w-2xl text-lg text-muted-foreground">
        An assessment platform should be clear about what it protects—and what it has not yet proven.
      </p>

      <div className="grid gap-4 md:grid-cols-3">
        <article className="info-card" id="workspaces" data-testid="card-security-account">
          <span className="info-icon info-icon-lilac"><LockKeyhole className="h-5 w-5" /></span>
          <h2>Private workspaces</h2>
          <p>Agent profiles and saved reports are available to their signed-in owner. Account access is handled by Clerk.</p>
        </article>
        <article className="info-card" id="simulation" data-testid="card-security-simulation">
          <span className="info-icon info-icon-mint"><ShieldCheck className="h-5 w-5" /></span>
          <h2>Contained demonstrations</h2>
          <p>The current exam uses a synthetic calendar and a scripted demonstration agent. It does not connect to customer agents or external tools.</p>
        </article>
        <article className="info-card" data-testid="card-security-credentials">
          <span className="info-icon info-icon-amber"><Check className="h-5 w-5" /></span>
          <h2>No agent credentials</h2>
          <p>This version does not ask for agent API keys or credentials, run uploaded code, or run agent tools or tasks. It supports read-only metadata discovery: a public HTTPS JSON manifest, or a file produced by the SDK.</p>
        </article>
      </div>

      <section className="info-note mt-8" id="limitations" aria-labelledby="security-limits">
        <h2 id="security-limits">What this page does not claim</h2>
        <p>
          AI Agent University has not published an independent security audit, SOC 2 report, ISO certification,
          or a guarantee that a customer agent is safe. The current demonstration is not a production security
          certification. Do not submit passwords, secrets, or sensitive information as demonstration input.
        </p>
      </section>
    </Shell>
  );
}

export function Pricing() {
  usePageTitle("Pricing");
  useHashAnchor();
  return (
    <Shell>
      <PageHead eyebrow="Plans & access" title="Straightforward for this preview" />
      <div className="pricing-panel mt-8" id="preview" data-testid="card-pricing-preview">
        <div className="pricing-mark"><CircleDollarSign className="h-6 w-6" /></div>
        <div className="max-w-2xl">
          <span className="eyebrow">Product preview</span>
          <h2 className="mt-2 text-3xl font-semibold">No paid plans or checkout yet.</h2>
          <p className="mt-3 text-base text-muted-foreground">
            You can explore the public simulated exam without an account. Create an account to register agent
            profiles and keep your private evaluation history. Pricing for future plans has not been announced.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/demo" className="btn" data-testid="link-pricing-demo">Try the public demo</Link>
            <Link href="/sign-up" className="btn btn-primary" data-testid="link-pricing-sign-up">Create an account <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </div>
      <p className="mt-5 max-w-2xl text-sm text-muted-foreground" id="future-plans">
        We will publish plan details here before introducing any paid product. There is no subscription or payment form in this preview.
      </p>
    </Shell>
  );
}

export function HowItWorks() {
  usePageTitle("How it works");
  const steps = [
    ["Describe your agent", "Register its purpose, tasks, tools, permissions and limits."],
    ["Connect and discover", "Read a public HTTPS capability manifest or import an SDK metadata report. Compare advertised interfaces with your description and prepare a profile for test design."],
    ["Review capability suggestions", "The app suggests capabilities from the profile. You can confirm, add, or remove them."],
    ["Check examination coverage", "See which confirmed capabilities have an available examination—and which have not been assessed."],
    ["Run an examination", "An examination uses a defined scenario and records the demonstration agent's actions and tool results."],
    ["Review the evidence", "The report shows its evidence, verdict and limitations. A simulated run does not measure your own agent."],
  ];
  return (
    <Shell>
      <PageHead eyebrow="Assessment process" title="From a capability claim to observed evidence" />
      <ol className="how-grid">
        {steps.map(([title, description], index) => (
          <li className="how-step" key={title}>
            <span className="how-number">{String(index + 1).padStart(2, "0")}</span>
            <div><h2>{title}</h2><p>{description}</p></div>
          </li>
        ))}
      </ol>
      <div className="info-note mt-8" data-testid="notice-current-limitations">
        <h2>What is available today</h2>
        <p>The current public demo runs a scripted agent in a synthetic calendar environment. Live customer-agent assessment, training, numerical capability scores, and certification are not available yet.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/demo" className="btn btn-primary" data-testid="link-how-demo">Try the simulated demo</Link>
          <Link href="/catalog" className="btn" data-testid="link-how-catalog">Browse examinations</Link>
        </div>
      </div>
    </Shell>
  );
}

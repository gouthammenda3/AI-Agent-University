import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight } from "lucide-react";
import { Shell } from "@/components/bits";
import { readDraft, saveDraft } from "@/lib/draft";

const MAX = 5000;
const STARTERS = [
  ["Scheduling assistant", "A scheduling assistant built with LangGraph that books meetings on a shared calendar. It reads and writes calendar events, must never double-book, and asks for approval before changing existing events."],
  ["Support triage", "A customer support triage agent that reads incoming tickets, classifies urgency, drafts replies from a knowledge base, and escalates billing disputes to a human. It has read-only access to the ticket system."],
  ["Code reviewer", "A pull request review agent that reads diffs, runs the test suite in a sandbox, and posts review comments. It cannot merge or push, and flags risky changes for a maintainer."],
];

export default function Landing() {
  const [, nav] = useLocation();
  const [text, setText] = useState(() => readDraft());
  const [err, setErr] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 280)}px`;
  }, [text]);

  const change = (v: string) => { setText(v); setErr(false); saveDraft(v); };
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!text.trim()) { setErr(true); ref.current?.focus(); return; }
    saveDraft(text);
    nav("/agents/new");
  };

  return (
    <Shell flush>
      <div className="glow-bg" aria-hidden="true">
        <span className="ambient-shape ambient-shape-indigo" />
        <span className="ambient-shape ambient-shape-mint" />
        <span className="ambient-shape ambient-shape-coral" />
        <span className="ambient-orbit" />
      </div>
      <section className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 pb-24 pt-14 text-center sm:pt-20">
        <h1 className="rise text-4xl font-semibold leading-[1.05] sm:text-6xl">Find out what your agent can actually do</h1>
        <p className="rise mt-4 text-base text-foreground/65 sm:text-lg" style={{ animationDelay: "80ms" }}>Describe it. Build a clearer picture of its capabilities, with evidence.</p>

        <form onSubmit={submit} className="prompt rise mt-9 w-full p-4 text-left" style={{ animationDelay: "160ms" }} data-testid="form-intake">
          <label htmlFor="intake" className="sr-only">Describe your agent</label>
          <textarea id="intake" ref={ref} rows={3} maxLength={MAX} value={text} onChange={(e) => change(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(); }}
            aria-invalid={err} aria-describedby="intake-hint"
            placeholder="Describe your agent: what it does, the tools it uses, what it may and may not touch..."
            className="block w-full resize-none bg-transparent px-1 py-1 text-base outline-none placeholder:text-muted-foreground/80" data-testid="input-intake" />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span id="intake-hint" className={`text-xs ${err ? "font-medium text-destructive" : "text-muted-foreground"}`} role={err ? "alert" : undefined}>
              {err ? "Add a short description to begin." : text.length > 0 ? `${text.length.toLocaleString()} / ${MAX.toLocaleString()}` : "Free account needed to save."}
            </span>
            <button type="submit" className="btn btn-primary group shrink-0 whitespace-nowrap px-5 py-2.5" data-testid="button-start-assessment">
              Start assessment <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </form>

        <div className="rise mt-5 flex flex-wrap justify-center gap-2" style={{ animationDelay: "240ms" }}>
          {STARTERS.map(([label, body]) => (
            <button key={label} type="button" className="chip" onClick={() => { change(body); ref.current?.focus(); }} data-testid={`chip-starter-${label.toLowerCase().replace(/\s+/g, "-")}`}>{label}</button>
          ))}
        </div>

        <p className="rise mt-10 text-sm text-foreground/70" style={{ animationDelay: "320ms" }}>
          Just exploring?{" "}
          <Link href="/demo" className="font-semibold underline underline-offset-4 hover:text-accent" data-testid="link-hero-demo">Run the simulated demo</Link>
          {" "}or{" "}
          <Link href="/catalog" className="font-semibold underline underline-offset-4 hover:text-accent" data-testid="link-hero-catalog">browse available examinations</Link>.
        </p>
        <p className="landing-disclaimer rise" style={{ animationDelay: "400ms" }}>
          No formal assessment or certificate is issued.
        </p>
      </section>
    </Shell>
  );
}

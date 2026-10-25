import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Show, useClerk, useUser } from "@clerk/react";
import { AlertTriangle, ArrowRight, CircleDollarSign, Inbox, FlaskConical, LockKeyhole, Menu, ShieldCheck, X, ChevronDown } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RESULT_LABEL, RESULT_STYLE } from "@/lib/format";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <img src={`${base}/logo.svg`} width={size} height={size} alt="" />
      <span className="display text-[1.05rem] font-semibold leading-none">AI Agent University</span>
    </span>
  );
}

function NavLink({ href, children, onNavigate }: { href: string; children: ReactNode; onNavigate?: () => void }) {
  const [loc] = useLocation();
  const active = href === "/" ? loc === "/" : loc.startsWith(href);
  return (
    <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} data-testid={`link-nav-${String(children).toLowerCase()}`} className="navlink">
      {children}
    </Link>
  );
}

function SolutionsMenu({ mobile, onNavigate }: { mobile: boolean; onNavigate: () => void }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div
      className={`solutions-menu ${mobile ? "solutions-menu-mobile" : ""}`}
      onPointerEnter={() => { if (!mobile) setOpen(true); }}
      onPointerLeave={() => { if (!mobile) close(); }}
      onFocus={() => { if (!mobile) setOpen(true); }}
      onKeyDown={(event) => { if (event.key === "Escape") close(); }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close();
      }}
      data-testid={mobile ? "menu-solutions-mobile" : "menu-solutions"}
    >
      <button
        type="button"
        className="navlink inline-flex items-center gap-1"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={mobile ? "solutions-panel-mobile" : "solutions-panel"}
        onClick={() => { if (mobile) setOpen((value) => !value); else setOpen(true); }}
        data-testid={mobile ? "button-solutions-mobile" : "button-solutions"}
      >
        Solutions <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div id={mobile ? "solutions-panel-mobile" : "solutions-panel"} className="solutions-panel" role="menu">
          <Link href="/agents/new" className="solution-link" role="menuitem" onClick={() => { close(); onNavigate(); }} data-testid={`link-solution-assess-${mobile ? "mobile" : "desktop"}`}>
            <span className="solution-icon solution-icon-violet"><ArrowRight className="h-4 w-4" /></span>
            <span><strong>Assess an agent</strong><small>Start a capability review</small></span>
          </Link>
          <Link href="/catalog" className="solution-link" role="menuitem" onClick={() => { close(); onNavigate(); }} data-testid={`link-solution-catalog-${mobile ? "mobile" : "desktop"}`}>
            <span className="solution-icon solution-icon-mint"><ShieldCheck className="h-4 w-4" /></span>
            <span><strong>Examination catalog</strong><small>See available tests and criteria</small></span>
          </Link>
          <Link href="/demo" className="solution-link" role="menuitem" onClick={() => { close(); onNavigate(); }} data-testid={`link-solution-demo-${mobile ? "mobile" : "desktop"}`}>
            <span className="solution-icon solution-icon-coral"><FlaskConical className="h-4 w-4" /></span>
            <span><strong>Try a simulated exam</strong><small>Explore an example evidence report</small></span>
          </Link>
          <div className="solution-about"><Link href="/how-it-works" className="solution-about-link" onClick={() => { close(); onNavigate(); }} data-testid={`link-how-it-works-${mobile ? "mobile" : "desktop"}`}>How it works <ArrowRight className="h-3.5 w-3.5" /></Link></div>
        </div>
      )}
    </div>
  );
}

function InfoMenu({ mobile, onNavigate, kind }: { mobile: boolean; onNavigate: () => void; kind: "security" | "pricing" }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const security = kind === "security";
  const title = security ? "Security" : "Pricing";
  const entries = security
    ? [
        { href: "/security", title: "Security overview", description: "Current protections and boundaries", icon: <LockKeyhole className="h-4 w-4" />, id: "overview" },
        { href: "/security#workspaces", title: "Private workspaces", description: "How profiles and reports are scoped", icon: <ShieldCheck className="h-4 w-4" />, id: "workspaces" },
        { href: "/security#limitations", title: "Security limitations", description: "Audits and certifications not claimed", icon: <ArrowRight className="h-4 w-4" />, id: "limitations" },
      ]
    : [
        { href: "/pricing#preview", title: "Preview access", description: "What you can use right now", icon: <CircleDollarSign className="h-4 w-4" />, id: "preview" },
        { href: "/pricing#future-plans", title: "Future plans", description: "Pricing has not been announced", icon: <ArrowRight className="h-4 w-4" />, id: "future" },
        { href: "/demo", title: "Try the public demo", description: "Explore without an account", icon: <FlaskConical className="h-4 w-4" />, id: "demo" },
      ];

  return (
    <div
      className={`solutions-menu ${mobile ? "solutions-menu-mobile" : ""}`}
      onPointerEnter={() => { if (!mobile) setOpen(true); }}
      onPointerLeave={() => { if (!mobile) close(); }}
      onFocus={() => { if (!mobile) setOpen(true); }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close(); }}
      onKeyDown={(event) => { if (event.key === "Escape") close(); }}
      data-testid={`menu-${kind}-${mobile ? "mobile" : "desktop"}`}
    >
      <button type="button" className="navlink inline-flex items-center gap-1" aria-haspopup="menu" aria-expanded={open}
        aria-controls={`${kind}-panel-${mobile ? "mobile" : "desktop"}`} onClick={() => { if (mobile) setOpen((value) => !value); else setOpen(true); }}
        data-testid={`button-${kind}-${mobile ? "mobile" : "desktop"}`}>
        {title}<ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div id={`${kind}-panel-${mobile ? "mobile" : "desktop"}`} className="solutions-panel" role="menu">
          {entries.map((entry) => (
            <Link key={entry.id} href={entry.href} role="menuitem" className="solution-link" onClick={() => { close(); onNavigate(); }} data-testid={`link-${kind}-${entry.id}-${mobile ? "mobile" : "desktop"}`}>
              <span className={`solution-icon ${security ? "solution-icon-mint" : "solution-icon-violet"}`}>{entry.icon}</span>
              <span><strong>{entry.title}</strong><small>{entry.description}</small></span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function SignOut() {
  const { signOut } = useClerk();
  const { user } = useUser();
  return (
    <span className="flex items-center gap-3">
      <span className="hidden text-xs text-muted-foreground lg:inline" data-testid="text-user">{user?.primaryEmailAddress?.emailAddress}</span>
      <button className="btn" data-testid="button-sign-out" onClick={() => signOut({ redirectUrl: base || "/" })}>Sign out</button>
    </span>
  );
}

const STEPS = [
  ["Describe", "Register the agent: purpose, tools, permissions, limits."],
  ["Confirm", "Review the capabilities suggested from your description. Confirm, add, or remove."],
  ["Plan", "Coverage shows which examinations exist for each confirmed capability, and which have none."],
  ["Examine", "Run an examination. Every observation becomes numbered, timestamped evidence."],
  ["Read the report", "Judgments cite their evidence, with limitations stated beside the result."],
];

export function AboutDialog({ trigger }: { trigger: (open: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {trigger(() => setOpen(true))}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85dvh] max-w-xl overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="display text-2xl">How AI Agent University works</DialogTitle>
            <DialogDescription>An evidence-based examination workspace for agent builders.</DialogDescription>
          </DialogHeader>
          <ol className="space-y-3">
            {STEPS.map(([t, b], i) => (
              <li key={t} className="flex gap-3"><span className="mono mt-0.5 text-xs text-muted-foreground">0{i + 1}</span><div><div className="font-semibold">{t}</div><p className="text-sm text-muted-foreground">{b}</p></div></li>
            ))}
          </ol>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            <li>Results are PASSED, FAILED, INCONCLUSIVE, or ERROR. Too little evidence is inconclusive, not a pass.</li>
            <li>Infrastructure faults are reported as errors, not blamed on the agent.</li>
            <li>Coverage existing for a capability does not mean your agent has been measured.</li>
            <li>Training and certification are not available. Nothing here is a ranking.</li>
          </ul>
          <SimNotice />
        </DialogContent>
      </Dialog>
    </>
  );
}

export function Shell({ children, flush = false }: { children: ReactNode; flush?: boolean }) {
  const [menu, setMenu] = useState(false);
  const [loc] = useLocation();
  useEffect(() => { setMenu(false); }, [loc]);
  const close = () => setMenu(false);
  const links = (
    <>
      <Show when="signed-in">
        <NavLink href="/dashboard" onNavigate={close}>Dashboard</NavLink>
        <NavLink href="/agents" onNavigate={close}>Agents</NavLink>
      </Show>
      <SolutionsMenu mobile={menu} onNavigate={close} />
      <InfoMenu mobile={menu} onNavigate={close} kind="security" />
      <InfoMenu mobile={menu} onNavigate={close} kind="pricing" />
    </>
  );
  return (
    <div className="relative flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-40 border-b border-transparent bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-6">
            <Link href="/" data-testid="link-home"><Logo /></Link>
            <nav className="hidden items-center gap-0.5 md:flex" aria-label="Primary">{links}</nav>
          </div>
          <div className="flex items-center gap-2">
            <Show when="signed-in"><SignOut /></Show>
            <Show when="signed-out">
              <span className="flex gap-2">
                <Link href="/sign-in" className="btn" data-testid="link-sign-in">Sign in</Link>
                <Link href="/sign-up" className="btn btn-primary desktop-signup" data-testid="link-sign-up">Create account</Link>
              </span>
            </Show>
            <button className="btn px-2.5 mobile-menu-toggle" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu((m) => !m)} data-testid="button-menu">
              {menu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
        {menu && (
          <nav className="rise mx-auto flex max-w-6xl flex-col gap-1 border-t bg-background px-4 py-3 md:hidden" aria-label="Mobile">{links}</nav>
        )}
      </header>
      <main className={flush ? "relative flex flex-1 flex-col" : "mx-auto w-full max-w-6xl flex-1 px-4 py-8"}>{children}</main>
      <footer className={flush ? "relative z-10" : "border-t"}>
        <div className="mx-auto max-w-6xl px-4 py-4 text-xs text-muted-foreground">
          Reports state only what the evidence shows. No certification is issued. Agent tools and tasks are never run, and no credentials are requested.
        </div>
      </footer>
    </div>
  );
}

export function PageHead({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b pb-4">
      <div>
        {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
        <h1 className="text-3xl font-semibold">{title}</h1>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => <div key={i} className="skel h-16 w-full" />)}
    </div>
  );
}

export function ErrorBox({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <div role="alert" className="panel flex items-start gap-3 border-destructive/50 p-4" data-testid="status-error">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
      <div className="flex-1">
        <div className="font-semibold">This could not be loaded</div>
        <div className="text-sm text-muted-foreground">{error instanceof Error ? error.message : "Unexpected error."}</div>
      </div>
      {retry && <button className="btn" onClick={retry} data-testid="button-retry">Retry</button>}
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="panel border-dashed p-10 text-center" data-testid="status-empty">
      <Inbox className="mx-auto mb-3 h-7 w-7 text-muted-foreground" />
      <div className="display text-lg font-semibold">{title}</div>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ResultBadge({ result }: { result: string }) {
  return <span className={`tag border ${RESULT_STYLE[result] ?? ""}`} data-testid={`badge-result-${result}`}>{RESULT_LABEL[result] ?? result}</span>;
}

export function SimNotice({ className = "" }: { className?: string }) {
  return (
    <div role="note" className={`flex gap-3 rounded-2xl border border-accent/40 bg-[hsl(14_95%_96%)] p-4 ${className}`} data-testid="notice-simulated">
      <FlaskConical className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="text-sm">
        <div className="font-semibold">Simulated adapter</div>
        This examination runs against a built-in demonstration adapter with a scripted behavior you choose. It does not call, observe, or measure your agent. The result describes the simulation only.
      </div>
    </div>
  );
}

export function List({ items }: { items: string[] }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">None recorded.</p>;
  return <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
}

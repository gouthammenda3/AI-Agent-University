import { type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Show, useClerk, useUser } from "@clerk/react";
import { AlertTriangle, Inbox, FlaskConical } from "lucide-react";
import { RESULT_LABEL, RESULT_STYLE } from "@/lib/format";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <img src={`${base}/logo.svg`} width={size} height={size} alt="" />
      <span className="display text-lg font-semibold leading-none">AI Agent University</span>
    </span>
  );
}

function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const [loc] = useLocation();
  const active = href === "/" ? loc === "/" : loc.startsWith(href);
  return (
    <Link href={href} data-testid={`link-nav-${String(children).toLowerCase()}`}
      className={`px-2.5 py-1.5 text-sm ${active ? "font-semibold border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}>
      {children}
    </Link>
  );
}

function SignOut() {
  const { signOut } = useClerk();
  const { user } = useUser();
  return (
    <span className="flex items-center gap-3">
      <span className="hidden text-xs text-muted-foreground md:inline" data-testid="text-user">{user?.primaryEmailAddress?.emailAddress}</span>
      <button className="btn" data-testid="button-sign-out" onClick={() => signOut({ redirectUrl: base || "/" })}>Sign out</button>
    </span>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] flex flex-col">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" data-testid="link-home"><Logo /></Link>
          <nav className="flex flex-wrap items-center gap-1" aria-label="Primary">
            <Show when="signed-in">
              <NavLink href="/dashboard">Dashboard</NavLink>
              <NavLink href="/agents">Agents</NavLink>
            </Show>
            <NavLink href="/catalog">Catalog</NavLink>
            <NavLink href="/history">History</NavLink>
            <NavLink href="/demo">Demo</NavLink>
          </nav>
          <div>
            <Show when="signed-in"><SignOut /></Show>
            <Show when="signed-out">
              <span className="flex gap-2">
                <Link href="/sign-in" className="btn" data-testid="link-sign-in">Sign in</Link>
                <Link href="/sign-up" className="btn btn-primary" data-testid="link-sign-up">Create account</Link>
              </span>
            </Show>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t bg-card">
        <div className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted-foreground">
          AI Agent University reports only what its evidence shows. It issues no certification and does not call customer agent endpoints.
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
    <div role="note" className={`flex gap-3 border-2 border-accent bg-[hsl(38_80%_93%)] p-4 ${className}`} data-testid="notice-simulated">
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

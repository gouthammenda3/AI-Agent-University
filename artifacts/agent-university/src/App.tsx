import { useEffect, useRef, type ReactNode } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Route, Switch, Redirect, useLocation, Router as WouterRouter } from "wouter";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Logo } from "@/components/bits";
import { CeremonyArtwork } from "@/components/ceremony-artwork";
import { hasDraft } from "@/lib/draft";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Agents from "@/pages/agents";
import AgentNew from "@/pages/agent-new";
import AgentDetail from "@/pages/agent-detail";
import Catalog from "@/pages/catalog";
import History from "@/pages/history";
import Report from "@/pages/report";
import Demo from "@/pages/demo";
import { HowItWorks, Pricing, Security } from "@/pages/product-info";

const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || "/" : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#1c2038",
    colorForeground: "#171a2e",
    colorMutedForeground: "#5a6076",
    colorDanger: "#b3261e",
    colorBackground: "#ffffff",
    colorInput: "#ffffff",
    colorInputForeground: "#171a2e",
    colorNeutral: "#6b7088",
    fontFamily: "'DM Sans', sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-white/95 backdrop-blur border border-white w-[500px] max-w-full overflow-hidden !rounded-3xl shadow-[0_30px_60px_-28px_rgba(23,26,46,0.45)]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "!font-semibold !text-2xl !leading-tight",
    headerSubtitle: "!text-base",
    formFieldLabel: "!text-base",
    formFieldHintText: "!text-base",
    formFieldInputShowPasswordButton: "!text-base",
    formFieldInput: "!min-h-[54px] !px-[15px] !py-[13px] !text-base",
    formField: "!mb-[18px]",
    formButtonPrimary: "!min-h-[52px] !rounded-full !bg-[#1c2038] !text-base !text-white hover:!bg-[#2b3052] disabled:!bg-[#1c2038] disabled:!text-white disabled:!opacity-100",
    socialButtonsBlockButton: "!min-h-[52px] !text-base",
    footerAction: "!text-base",
    footerActionText: "!text-base",
    footerActionLink: "!text-[#e0502f] !font-semibold",
    logoBox: "justify-center",
    logoImage: "h-10 w-10",
  },
};

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <main className="auth-shell" data-testid="auth-screen">
      <section className="auth-form-side" aria-label="Account access">
        <div className="auth-brand"><Logo size={34} /></div>
        <div className="auth-form-content rise">
          <div className="auth-kicker"><span className="auth-kicker-dot" /> THE BUILDER’S WORKSPACE</div>
          <h1>Good work<br /><em>starts here.</em></h1>
          <p className="auth-intro">A thoughtful home for building, testing, and understanding your AI agents.</p>
          <div className="auth-clerk" data-testid="clerk-auth-form">{children}</div>
          <p className="auth-privacy"><span aria-hidden="true" /> Your agents and run history are private to your account.</p>
        </div>
        <div className="auth-form-footer"><span>BUILT FOR THE CURIOUS</span><span>01 / 04</span></div>
      </section>
      <section className="auth-art-side" aria-label="A playful imagined graduation ceremony">
        <CeremonyArtwork />
      </section>
    </main>
  );
}

function SignInPage() {
  return <AuthFrame><SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} /></AuthFrame>;
}
function SignUpPage() {
  return <AuthFrame><SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} /></AuthFrame>;
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) queryClient.clear();
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);
  return null;
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in"><Redirect to={hasDraft() ? "/agents/new" : "/dashboard"} /></Show>
      <Show when="signed-out"><Landing /></Show>
    </>
  );
}

function Protected({ children }: { children: ReactNode }) {
  return (
    <>
      <Show when="signed-in">{children}</Show>
      <Show when="signed-out"><Redirect to="/sign-in" /></Show>
    </>
  );
}

const guard = (C: () => ReactNode) => () => <Protected><C /></Protected>;
const PDashboard = guard(Dashboard);
const PAgents = guard(Agents);
const PAgentNew = guard(AgentNew);
const PAgentDetail = guard(AgentDetail);
const PHistory = guard(History);
const PReport = guard(Report);

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: { start: { title: "Welcome back", subtitle: "Sign in to AI Agent University" } },
        signUp: { start: { title: "Open your workspace", subtitle: "Create an AI Agent University account" } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <RoutedErrorBoundary>
            <Switch>
              <Route path="/" component={HomeRedirect} />
              <Route path="/sign-in/*?" component={SignInPage} />
              <Route path="/sign-up/*?" component={SignUpPage} />
              <Route path="/dashboard" component={PDashboard} />
              <Route path="/agents" component={PAgents} />
              <Route path="/agents/new" component={PAgentNew} />
              <Route path="/agents/:id" component={PAgentDetail} />
              <Route path="/catalog" component={Catalog} />
              <Route path="/history" component={PHistory} />
              <Route path="/reports/:id" component={PReport} />
              <Route path="/demo" component={Demo} />
              <Route path="/how-it-works" component={HowItWorks} />
              <Route path="/security" component={Security} />
              <Route path="/pricing" component={Pricing} />
              <Route component={NotFound} />
            </Switch>
          </RoutedErrorBoundary>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;

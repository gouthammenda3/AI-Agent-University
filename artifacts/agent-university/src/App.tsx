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
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Agents from "@/pages/agents";
import AgentNew from "@/pages/agent-new";
import AgentDetail from "@/pages/agent-detail";
import Catalog from "@/pages/catalog";
import History from "@/pages/history";
import Report from "@/pages/report";
import Demo from "@/pages/demo";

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
    colorPrimary: "#6f2232",
    colorForeground: "#1c2130",
    colorMutedForeground: "#586071",
    colorDanger: "#a8281f",
    colorBackground: "#fbf8ef",
    colorInput: "#fbf8ef",
    colorInputForeground: "#1c2130",
    colorNeutral: "#8f8670",
    fontFamily: "'IBM Plex Sans', sans-serif",
    borderRadius: "0.25rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[#fbf8ef] border border-[#d6cfbc] w-[440px] max-w-full overflow-hidden",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "!text-[#1c2130] !font-semibold",
    headerSubtitle: "!text-[#586071]",
    socialButtonsBlockButtonText: "!text-[#1c2130]",
    formFieldLabel: "!text-[#1c2130] !font-semibold",
    footerActionLink: "!text-[#6f2232] !font-semibold",
    footerActionText: "!text-[#586071]",
    dividerText: "!text-[#586071]",
    identityPreviewEditButton: "!text-[#6f2232]",
    formFieldSuccessText: "!text-[#1f6b57]",
    alertText: "!text-[#a8281f]",
    logoBox: "justify-center",
    logoImage: "h-10 w-10",
    socialButtonsBlockButton: "!border-[#b9b19b]",
    formButtonPrimary: "!bg-[#6f2232] !text-[#f3ecdc] hover:!bg-[#561a27]",
    formFieldInput: "!border-[#b9b19b]",
    footerAction: "",
    dividerLine: "!bg-[#d6cfbc]",
    alert: "!border-[#a8281f]",
    otpCodeFieldInput: "!border-[#b9b19b]",
    formFieldRow: "",
    main: "",
  },
};

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-6 bg-background px-4 py-8">
      <Logo size={36} />
      {children}
      <p className="max-w-sm text-center text-xs text-muted-foreground">Your agents and run history are private to your account.</p>
    </div>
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
      <Show when="signed-in"><Redirect to="/dashboard" /></Show>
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
        signIn: { start: { title: "Return to your examinations", subtitle: "Sign in to AI Agent University" } },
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

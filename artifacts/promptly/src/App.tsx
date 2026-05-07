import { useEffect, useRef, useState } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Switch, Route, useLocation, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/context/ThemeContext";
import ChatLayout from "@/pages/ChatLayout";
import SharedView from "@/pages/SharedView";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const clerkPubKey =
  publishableKeyFromHost(window.location.hostname, import.meta.env.VITE_CLERK_PUBLISHABLE_KEY) ??
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

const clerkProxyUrl =
  import.meta.env.VITE_CLERK_PROXY_URL ||
  `${window.location.origin}/api/__clerk`;

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
    socialButtonsPlacement: "top" as const,
    socialButtonsVariant: "blockButton" as const,
  },
  variables: {
    colorPrimary: "hsl(262, 83%, 65%)",
    colorForeground: "hsl(220, 14%, 92%)",
    colorMutedForeground: "hsl(220, 12%, 55%)",
    colorDanger: "hsl(0, 62%, 50%)",
    colorBackground: "hsl(220, 18%, 8%)",
    colorInput: "hsl(220, 14%, 18%)",
    colorInputForeground: "hsl(220, 14%, 92%)",
    colorNeutral: "hsl(220, 14%, 16%)",
    fontFamily: "'Inter', sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[hsl(220,16%,11%)] rounded-2xl w-[440px] max-w-full overflow-hidden border border-[hsl(220,14%,16%)]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-[hsl(220,14%,92%)]",
    headerSubtitle: "text-[hsl(220,12%,55%)]",
    socialButtonsBlockButtonText: "text-[hsl(220,14%,92%)]",
    socialButtonsBlockButton: "border-[hsl(220,14%,22%)] bg-[hsl(220,14%,14%)] hover:bg-[hsl(220,14%,18%)]",
    formFieldLabel: "text-[hsl(220,14%,85%)]",
    footerActionLink: "text-[hsl(262,83%,65%)]",
    footerActionText: "text-[hsl(220,12%,55%)]",
    dividerText: "text-[hsl(220,12%,55%)]",
    identityPreviewEditButton: "text-[hsl(262,83%,65%)]",
    formFieldSuccessText: "text-green-400",
    alertText: "text-[hsl(220,14%,92%)]",
    logoBox: "h-10",
    logoImage: "h-10 w-10",
    formButtonPrimary: "bg-[hsl(262,83%,65%)] hover:bg-[hsl(262,83%,60%)] text-white",
    formFieldInput: "bg-[hsl(220,14%,18%)] border-[hsl(220,14%,22%)] text-[hsl(220,14%,92%)]",
    footerAction: "bg-transparent",
    dividerLine: "bg-[hsl(220,14%,20%)]",
    alert: "bg-[hsl(0,20%,15%)] border-[hsl(0,62%,40%)]",
    otpCodeFieldInput: "bg-[hsl(220,14%,18%)] border-[hsl(220,14%,22%)] text-[hsl(220,14%,92%)]",
    formFieldRow: "gap-3",
    main: "gap-4",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsub = addListener(({ user }) => {
      const uid = user?.id ?? null;
      if (prevRef.current !== undefined && prevRef.current !== uid) qc.clear();
      prevRef.current = uid;
    });
    return unsub;
  }, [addListener, qc]);

  return null;
}

function Router() {
  const { user, isSignedIn } = useUser();

  return (
    <Switch>
      <Route path="/" component={ChatLayout} />
      <Route path="/chat/:id" component={ChatLayout} />
      <Route path="/shared/:token" component={SharedView} />
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey ?? ""}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      afterSignOutUrl={`${basePath}/`}
      localization={{
        signIn: { start: { title: "Welcome to Promptly", subtitle: "Sign in to your account" } },
        signUp: { start: { title: "Create your account", subtitle: "Get started with Promptly" } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <Router />
        <Toaster richColors position="top-right" />
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <ThemeProvider>
      <WouterRouter base={basePath}>
        <ClerkProviderWithRoutes />
      </WouterRouter>
    </ThemeProvider>
  );
}

export default App;

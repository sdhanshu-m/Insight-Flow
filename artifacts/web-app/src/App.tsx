import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toast";
import { setupFetchInterceptor } from "@/lib/fetch-interceptor";

// Initialize Interceptor before anything renders
setupFetchInterceptor();

// Pages
import { Splash } from "@/pages/splash";
import { Login } from "@/pages/auth/login";
import { Register } from "@/pages/auth/register";
import { AppLayout } from "@/pages/app/layout";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/app" component={AppLayout} />
      
      {/* Root redirect logic */}
      <Route path="/">
        {() => {
          const hasToken = localStorage.getItem("auth_token") !== null;
          return <Redirect to={hasToken ? "/app" : "/login"} />;
        }}
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

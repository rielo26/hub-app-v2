import { startReactDsfr } from "@codegouvfr/react-dsfr/spa";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { RouterProvider } from "react-router-dom";

import { router } from "./router";
import type { AuthUser } from "./store";
import { useAuthStore } from "./store";

window.localStorage.setItem("scheme", "light");

startReactDsfr({
  defaultColorScheme: "light",
  useLang: () => "fr"
});

export function App() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1
          }
        }
      })
  );
  const setUser = useAuthStore((state) => state.setUser);
  const [authError, setAuthError] = useState<Error | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadSession() {
      try {
        const response = await fetch("/auth/me", {
          credentials: "include",
          headers: {
            Accept: "application/json"
          }
        });

        if (response.status === 401) {
          window.location.href = "/auth/login";
          return;
        }

        if (!response.ok) {
          throw new Error(`Session request failed: HTTP ${response.status}`);
        }

        const user = (await response.json()) as AuthUser;
        if (isMounted) {
          setUser(user);
          setIsCheckingSession(false);
        }
      } catch (error) {
        if (isMounted) {
          setAuthError(error instanceof Error ? error : new Error("Erreur de session inconnue"));
          setIsCheckingSession(false);
        }
      }
    }

    void loadSession();

    return () => {
      isMounted = false;
    };
  }, [setUser]);

  if (isCheckingSession) {
    return (
      <main className="hub-page">
        <div className="hub-state">
          <div className="fr-spinner" aria-label="Chargement" />
          <p>Chargement de la session...</p>
        </div>
      </main>
    );
  }

  if (authError) {
    return (
      <main className="hub-page">
        <div className="fr-alert fr-alert--error">
          <h1 className="fr-alert__title">Erreur de session</h1>
          <p>{authError.message}</p>
        </div>
      </main>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}

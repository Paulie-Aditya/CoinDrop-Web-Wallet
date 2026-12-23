import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { isUnauthenticated } from "../api/http";

export const sessionKey = ["session"] as const;

/** A 401 while signed in means the session ended. Check it again, so RequireAuth
 *  sends them to log in rather than each card showing its own error. Signed-out
 *  visitors (tip pages) are left alone, or this would repeat forever. */
function onError(error: unknown): void {
  if (isUnauthenticated(error) && queryClient.getQueryState(sessionKey)?.status === "success") {
    void queryClient.invalidateQueries({ queryKey: sessionKey });
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (isUnauthenticated(error)) return false;
        return failureCount < 2;
      },
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Default "online" mode pauses queries (fetchStatus: "paused") whenever
      // TanStack's own online/offline heuristic thinks the browser is
      // offline — and if that heuristic ever gets stuck (observed live: a
      // dispatched `online` event didn't unstick it), the query just spins
      // forever with no error, indistinguishable from a hung backend. Axios
      // already surfaces real connectivity failures as rejected promises, so
      // this extra gating only adds a failure mode, never a benefit here.
      networkMode: "always",
    },
    mutations: {
      networkMode: "always",
    },
  },
});

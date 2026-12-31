import { useQuery } from "@tanstack/react-query";
import { fetchSession } from "../../api/auth";
import { isUnauthenticated } from "../../api/http";
import { sessionKey } from "../../lib/queryClient";

export function useSession() {
  const query = useQuery({
    queryKey: sessionKey,
    queryFn: fetchSession,
    retry: false,
    staleTime: 5 * 60_000,
  });

  const unauthenticated = isUnauthenticated(query.error);

  return {
    // a session that ended still has its last user cached
    user: unauthenticated ? null : (query.data ?? null),
    isPending: query.isPending,
    isAuthenticated: !!query.data && !unauthenticated,
    /** was signed in on this page, then the session ended */
    expired: !!query.data && unauthenticated,
    /** a real 401 vs. a network/server error we couldn't classify */
    unauthenticated,
    /** couldn't find out, and there's no earlier answer to go by */
    error: query.error && !unauthenticated && !query.data ? query.error : null,
    refetch: query.refetch,
  };
}

import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import { checkUsername, fetchUsername, saveUsername, USERNAME_PATTERN } from "../../api/username";
import type { UsernameStatus } from "../../api/types";
import { queryClient, sessionKey } from "../../lib/queryClient";
import { useSession } from "../auth/useSession";
import { suggestUsernames } from "./suggestUsername";

const usernameKey = ["wallet", "username"] as const;

export const usernameQuery = queryOptions({ queryKey: usernameKey, queryFn: fetchUsername });

export const useUsername = () => useQuery(usernameQuery);

/** Availability of an already-normalized name; only asks once it's well formed. */
export function useUsernameAvailability(name: string) {
  return useQuery({
    queryKey: [...usernameKey, "available", name],
    queryFn: () => checkUsername(name),
    enabled: USERNAME_PATTERN.test(name),
    staleTime: 30_000,
    retry: false,
  });
}

/** A free username based on the signed-in name, or "" while looking or when there's none. */
export function useSuggestedUsername(enabled: boolean): string {
  const { user } = useSession();
  const [first = "", second = ""] = enabled && user ? suggestUsernames(user.username, user.publicId) : [];
  const firstCheck = useUsernameAvailability(first);
  const secondCheck = useUsernameAvailability(firstCheck.data?.available === false ? second : "");
  if (firstCheck.data?.available) return first;
  return secondCheck.data?.available ? second : "";
}

export function useSaveUsername() {
  return useMutation({
    mutationFn: (handle: string) => saveUsername(handle),
    onSuccess: (data) => {
      queryClient.setQueryData<UsernameStatus>(usernameKey, (old) => ({ ...old, ...data }));
      void queryClient.invalidateQueries({ queryKey: sessionKey });
    },
  });
}

import { useMutation, useQuery } from "@tanstack/react-query";
import { checkUsername, fetchUsername, saveUsername, USERNAME_PATTERN } from "../../api/username";
import type { UsernameStatus } from "../../api/types";
import { queryClient } from "../../lib/queryClient";
import { sessionKey } from "../auth/useSession";

const usernameKey = ["wallet", "username"] as const;

export function useUsername() {
  return useQuery({ queryKey: usernameKey, queryFn: fetchUsername });
}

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

export function useSaveUsername() {
  return useMutation({
    mutationFn: (handle: string) => saveUsername(handle),
    onSuccess: (data) => {
      queryClient.setQueryData<UsernameStatus>(usernameKey, (old) => ({ ...old, ...data }));
      void queryClient.invalidateQueries({ queryKey: sessionKey });
    },
  });
}

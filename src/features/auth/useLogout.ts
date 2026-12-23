import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { logout } from "../../api/auth";
import { turnPushOff } from "../notifications/push";
import { queryClient } from "../../lib/queryClient";

/** Stops alerts first, so a shared phone doesn't keep showing this account's
 *  deposits. Never holds up the logout itself for long. */
async function stopAlertsAndLogout(): Promise<void> {
  await Promise.race([
    turnPushOff().catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
  await logout();
}

export function useLogout() {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: stopAlertsAndLogout,
    onSettled: () => {
      queryClient.clear();
      navigate("/login", { replace: true });
    },
  });
}

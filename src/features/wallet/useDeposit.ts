import { useMutation, useQuery } from "@tanstack/react-query";
import { createDepositInvoice, fetchDepositAddress } from "../../api/wallet";

export function useDepositAddress(symbol: string | null) {
  return useQuery({
    queryKey: ["wallet", "deposit", symbol],
    queryFn: () => fetchDepositAddress(symbol as string),
    enabled: !!symbol,
    retry: false,
    staleTime: 5 * 60_000,
  });
}

/** An invoice for an exact amount. Making one again gives a new one, so nothing is kept. */
export function useDepositInvoice(symbol: string) {
  return useMutation({ mutationFn: (amount: string) => createDepositInvoice(symbol, amount) });
}

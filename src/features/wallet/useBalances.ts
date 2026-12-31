import { queryOptions, useQuery } from "@tanstack/react-query";
import { fetchBalances, fetchCurrencies } from "../../api/wallet";

export const balancesKey = ["wallet", "balances"] as const;

export const currenciesQuery = queryOptions({
  queryKey: ["wallet", "currencies"],
  queryFn: fetchCurrencies,
  staleTime: 30 * 60_000,
  retry: false,
});

export const balancesQuery = queryOptions({ queryKey: balancesKey, queryFn: fetchBalances });

/** Every coin CoinDrop supports; changes only when a coin is added. */
export const useCurrencies = () => useQuery(currenciesQuery);

/** `dataUpdatedAt` 0 means it's what they held last time, and the real answer is on its way. */
export const useBalances = () => useQuery(balancesQuery);

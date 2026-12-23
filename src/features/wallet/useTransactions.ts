import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchTransactions } from "../../api/wallet";
import type { TxFilter } from "../../api/types";

export function transactionsKey(filter: TxFilter, currency: string | null, limit?: number) {
  return ["wallet", "transactions", filter, currency ?? "*", limit ?? "default"] as const;
}

export function useTransactions(filter: TxFilter, currency: string | null, limit?: number) {
  return useInfiniteQuery({
    queryKey: transactionsKey(filter, currency, limit),
    queryFn: ({ pageParam }) =>
      fetchTransactions({ filter, currency, cursor: pageParam, limit }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}

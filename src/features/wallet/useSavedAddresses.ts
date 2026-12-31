import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import { deleteSavedAddress, fetchSavedAddresses, saveAddress } from "../../api/addresses";
import { queryClient } from "../../lib/queryClient";

const KEY = ["wallet", "addresses"];
const refresh = () => queryClient.invalidateQueries({ queryKey: KEY });

export const addressesQuery = queryOptions({ queryKey: KEY, queryFn: fetchSavedAddresses });

export const useSavedAddresses = () => useQuery(addressesQuery);

export function useSaveAddress() {
  return useMutation({ mutationFn: saveAddress, onSuccess: refresh });
}

export function useDeleteSavedAddress() {
  // Also when it fails: "not found" means it was removed somewhere else.
  return useMutation({ mutationFn: deleteSavedAddress, onSettled: refresh });
}

import { useMutation, useQuery } from "@tanstack/react-query";
import { deleteSavedAddress, fetchSavedAddresses, saveAddress } from "../../api/addresses";
import { queryClient } from "../../lib/queryClient";

const KEY = ["wallet", "addresses"];
const refresh = () => queryClient.invalidateQueries({ queryKey: KEY });

export function useSavedAddresses() {
  return useQuery({ queryKey: KEY, queryFn: fetchSavedAddresses });
}

export function useSaveAddress() {
  return useMutation({ mutationFn: saveAddress, onSuccess: refresh });
}

export function useDeleteSavedAddress() {
  // Also when it fails: "not found" means it was removed somewhere else.
  return useMutation({ mutationFn: deleteSavedAddress, onSettled: refresh });
}

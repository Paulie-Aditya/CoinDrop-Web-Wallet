import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { cancelLink, confirmLink, fetchLinkOutcome, fetchLinks } from "../../api/links";
import type { LinkOffer, LinksResponse } from "../../api/types";
import { queryClient } from "../../lib/queryClient";

// The same file in coindrop-web and coindrop-app: change both together.

const KEY = ["wallet", "links"];

/** Answered: stop showing it, whatever an earlier request still brings back. */
async function dropOffer(): Promise<void> {
  await queryClient.cancelQueries({ queryKey: KEY, exact: true });
  queryClient.setQueryData<LinksResponse>(KEY, (old) => old && { ...old, offer: null });
}

export const refreshLinks = () => queryClient.invalidateQueries({ queryKey: KEY, exact: true });

/** The accounts on this wallet, and adding one: `offer` is an account they just logged in
 *  to, `agree` and `decline` answer it, and `status` follows it once they agreed. That
 *  carries on when the offer is closed. */
export function useLinking() {
  const links = useQuery({ queryKey: KEY, queryFn: fetchLinks, staleTime: 0 });
  // Its own copy: once they agree, the backend no longer lists it.
  const [offer, setOffer] = useState<LinkOffer | null>(null);
  const [shown, setShown] = useState<number | null>(null); // each one opens once
  const waiting = links.data?.offer ?? null;
  if (waiting && waiting.id !== shown) {
    setShown(waiting.id);
    setOffer(waiting);
  }

  const confirm = useMutation({ mutationFn: (o: LinkOffer) => confirmLink(o.id), onSuccess: dropOffer });
  const cancel = useMutation({
    mutationFn: cancelLink,
    onMutate: dropOffer,
    onSettled: refreshLinks,
  });

  const agreed = confirm.isSuccess ? confirm.variables : null;
  const outcome = useQuery({
    queryKey: [...KEY, "outcome", agreed?.id],
    queryFn: () => fetchLinkOutcome(agreed!.id),
    enabled: agreed !== null,
    staleTime: 0,
    refetchInterval: (q) => (q.state.data && q.state.data.status !== "linking" ? false : 1500), // it takes a few seconds
  });
  const status = agreed ? (outcome.data?.status ?? "linking") : null;

  // Two accounts became one, so everything shown may have changed: name, balances, history.
  useEffect(() => {
    if (status === "linked") void queryClient.invalidateQueries();
  }, [status]);

  return {
    links,
    offer,
    /** the platform being added, once they agreed */
    adding: agreed?.platform ?? null,
    /** null until they agree to this offer */
    status: agreed?.id === offer?.id || !offer ? status : null,
    problem: status === "failed" ? (outcome.data?.detail ?? null) : null,
    agree: confirm,
    /** closes the offer; "no" when they haven't agreed to it */
    close() {
      if (offer && agreed?.id !== offer.id) cancel.mutate(offer.id);
      setOffer(null);
    },
  };
}

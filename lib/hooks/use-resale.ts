import { soldSaleOf } from "@/lib/sold-sale";
import type { PayWith } from "@/lib/types/payments";
import { resaleService } from "@/lib/services/resale.service";
import { type CreateResalePayload } from "@/lib/types/organizer";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

/* The backend only serves resale listings to signed-in people, so callers pass whether there is a session. */
export const useResaleMarketplace = (eventId: string, page = 1, enabled = true) =>
  useQuery({
    queryKey: ["resale", "marketplace", eventId, page],
    queryFn: () => resaleService.listMarketplace(eventId, { page, limit: 20 }),
    enabled: Boolean(eventId) && enabled,
  });

export const useListTicketForResale = (ticketId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateResalePayload) =>
      resaleService.listTicket(ticketId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["resale"] });
    },
  });
};

export const useCancelResaleListing = (ticketId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => resaleService.cancelListing(ticketId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["resale"] });
    },
  });
};

export const useResaleBids = (ticketId: string, enabled = true) =>
  useQuery({
    queryKey: ["resale", "bids", ticketId],
    queryFn: () => resaleService.listBids(ticketId),
    /* Sold is an answer: asking again won't change it. */
    retry: (failures, error) => !soldSaleOf(error) && failures < 3,
    enabled: Boolean(ticketId) && enabled,
  });

export const usePlaceBid = (ticketId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (amountNaira: number) =>
      resaleService.placeBid(ticketId, amountNaira),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resale"] });
    },
  });
};

export const useRespondToBid = (ticketId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      bidId,
      action,
    }: {
      bidId: string;
      action: "accept" | "reject";
    }) => resaleService.respondToBid(ticketId, bidId, action),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resale"] });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
};

export const useInitializeResalePurchase = () =>
  useMutation({
    mutationFn: ({
      ticketId,
      payWith,
    }: {
      ticketId: string;
      payWith?: PayWith;
    }) => resaleService.initializePurchase(ticketId, payWith),
  });

export const useVerifyResalePurchase = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      ticketId,
      reference,
      paymentAttemptId,
    }: {
      ticketId: string;
      reference?: string;
      paymentAttemptId?: string;
    }) =>
      resaleService.verifyPurchase(ticketId, { reference, paymentAttemptId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["resale"] });
    },
  });
};

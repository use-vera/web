import type { PayWith } from "@/lib/types/payments";
import { ticketService } from "@/lib/services/ticket.service";
import {
  type MyTicketsQuery,
  type PromoCodePreviewPayload,
  type TicketPurchasePayload,
} from "@/lib/types/event";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

const normalizeMyTicketsQuery = (query?: MyTicketsQuery) => ({
  page: query?.page ?? 1,
  limit: query?.limit ?? 50,
  search: query?.search ?? "",
  status: query?.status ?? "all",
});

export const useMyTickets = (query?: MyTicketsQuery) => {
  const normalized = normalizeMyTicketsQuery(query);

  return useQuery({
    queryKey: ["tickets", "mine", normalized],
    queryFn: () => ticketService.listMyTickets(normalized),
  });
};

/**
 * Paginated (not capped at a single page like useMyTickets). Accumulates
 * pages via TanStack Query's own cache rather than a manual
 * useEffect+setState merge, since this repo's lint rules disallow setting
 * state synchronously inside an effect.
 */
export const useMyTicketsInfinite = (
  query?: Omit<MyTicketsQuery, "page">,
) => {
  const limit = query?.limit ?? 20;
  const search = query?.search ?? "";
  const status = query?.status ?? "all";

  return useInfiniteQuery({
    queryKey: ["tickets", "mine", "infinite", { limit, search, status }],
    queryFn: ({ pageParam }) =>
      ticketService.listMyTickets({ page: pageParam, limit, search, status }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasNextPage ? lastPage.page + 1 : undefined,
  });
};

/**
 * Fetches every ticket from one purchase (quantity > 1 issues one row per
 * seat, each with its own code). Used by the post-checkout success step
 * to show all codes, not just the primary ticket the purchase/verify
 * response itself carries.
 */
export const useTicketsByPurchaseBatch = (purchaseBatchId: string | null) =>
  useQuery({
    queryKey: ["tickets", "batch", purchaseBatchId],
    queryFn: () =>
      ticketService.listMyTickets({
        purchaseBatchId: purchaseBatchId as string,
        limit: 50,
      }),
    enabled: Boolean(purchaseBatchId),
  });

/** The codes this event is advertising, for the buyer's own list. */
export const useAvailablePromoCodes = (eventId: string) =>
  useQuery({
    queryKey: ["events", eventId, "promo-codes", "available"],
    queryFn: () => ticketService.listAvailablePromoCodes(eventId),
    enabled: Boolean(eventId),
    staleTime: 60 * 1000,
  });

/**
 * Prices a typed code against the order the buyer is holding.
 *
 * A mutation rather than a query: applying a code is something the buyer
 * does, and it must not re-run on its own while they are editing the order.
 */
export const usePreviewPromoCode = (eventId: string) =>
  useMutation({
    mutationFn: (payload: PromoCodePreviewPayload) =>
      ticketService.previewPromoCode(eventId, payload),
  });

export const useInitializeTicketPurchase = (eventId: string) =>
  useMutation({
    mutationFn: (payload: TicketPurchasePayload) =>
      ticketService.initializePurchase(eventId, payload),
  });

/** Tiers this ticket could move up to, priced as a difference. */
export const useTicketUpgradeOptions = (ticketId: string, enabled: boolean) =>
  useQuery({
    queryKey: ["tickets", ticketId, "upgrade-options"],
    queryFn: () => ticketService.getUpgradeOptions(ticketId),
    enabled: Boolean(ticketId) && enabled,
  });

export const useInitializeTicketUpgrade = (ticketId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { ticketCategoryId: string; payWith?: PayWith }) =>
      ticketService.initializeUpgrade(ticketId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets", "mine"] });
      queryClient.invalidateQueries({
        queryKey: ["tickets", ticketId, "upgrade-options"],
      });
    },
  });
};

export const useVerifyTicketPayment = () =>
  useMutation({
    mutationFn: ({
      ticketId,
      reference,
    }: {
      ticketId: string;
      reference?: string;
    }) => ticketService.verifyPayment(ticketId, reference),
  });

/** An order that won't be paid. If this fails, the hold runs out by itself. */
export const useCancelOrder = () =>
  useMutation({ mutationFn: ticketService.cancelOrder });

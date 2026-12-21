import type { PayWith } from "@/lib/types/payments";
import clientHttp from "@/lib/api/client-http";
import {
  type MyTicketApi,
  type MyTicketsQuery,
  type PaginatedResponse,
  type AvailablePromoCodeApi,
  type PromoCodePreviewApi,
  type PromoCodePreviewPayload,
  type TicketPurchasePayload,
  type TicketUpgradeOptionsApi,
  type TicketPurchaseResponse,
  type VerifyTicketResponse,
} from "@/lib/types/event";

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export const ticketService = {
  initializePurchase: async (
    eventId: string,
    payload: TicketPurchasePayload,
  ): Promise<TicketPurchaseResponse> => {
    const response = await clientHttp.post<ApiEnvelope<TicketPurchaseResponse>>(
      `/events/${eventId}/tickets/initialize`,
      payload,
    );

    return response.data.data;
  },

  /** What this event is advertising, for the buyer's own list. */
  listAvailablePromoCodes: async (
    eventId: string,
  ): Promise<AvailablePromoCodeApi[]> => {
    const response = await clientHttp.get<
      ApiEnvelope<{ items: AvailablePromoCodeApi[] }>
    >(`/events/${eventId}/promo-codes/available`);

    return response.data.data.items ?? [];
  },

  /** Prices a typed code against the order the buyer is holding. */
  previewPromoCode: async (
    eventId: string,
    payload: PromoCodePreviewPayload,
  ): Promise<PromoCodePreviewApi> => {
    const response = await clientHttp.post<ApiEnvelope<PromoCodePreviewApi>>(
      `/events/${eventId}/promo-codes/preview`,
      payload,
    );

    return response.data.data;
  },

  verifyPayment: async (
    ticketId: string,
    reference?: string,
  ): Promise<VerifyTicketResponse> => {
    const response = await clientHttp.post<ApiEnvelope<VerifyTicketResponse>>(
      `/tickets/${ticketId}/verify`,
      { reference },
    );

    return response.data.data;
  },

  getUpgradeOptions: async (
    ticketId: string,
  ): Promise<TicketUpgradeOptionsApi> => {
    const response = await clientHttp.get<ApiEnvelope<TicketUpgradeOptionsApi>>(
      `/tickets/${ticketId}/upgrade-options`,
    );

    return response.data.data;
  },
  /** Lets go of an unpaid order's tickets, rather than holding them until it runs out. */
  cancelOrder: async (orderId: string): Promise<void> => {
    await clientHttp.post(`/tickets/${orderId}/cancel-order`);
  },
  initializeUpgrade: async (
    ticketId: string,
    payload: { ticketCategoryId: string; payWith?: PayWith },
  ): Promise<TicketPurchaseResponse> => {
    const response = await clientHttp.post<ApiEnvelope<TicketPurchaseResponse>>(
      `/tickets/${ticketId}/upgrade/initialize`,
      payload,
    );

    return response.data.data;
  },
  listMyTickets: async (
    query: MyTicketsQuery,
  ): Promise<PaginatedResponse<MyTicketApi>> => {
    const response = await clientHttp.get<ApiEnvelope<PaginatedResponse<MyTicketApi>>>(
      "/tickets",
      { params: query },
    );

    return response.data.data;
  },
};

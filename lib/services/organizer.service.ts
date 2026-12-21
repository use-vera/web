import type { PayWith } from "@/lib/types/payments";
import clientHttp from "@/lib/api/client-http";
import { type PaginatedResponse } from "@/lib/types/event";
import {
  type CancelEventResponse,
  type CreateEventExportPayload,
  type CreateEventPayload,
  type EventCenterSuggestion,
  type AddOnFulfilmentItem,
  type EventPromoCodesResponse,
  type GeocodeResult,
  type UploadedAsset,
  type EventExportApi,
  type EventExportPreviewApi,
  type EventRatingsResponse,
  type EventTicketApi,
  type EventTicketsQuery,
  type FeatureAvailabilityResponse,
  type InitializeEventFeatureResponse,
  type MyEventsQuery,
  type OrganizerEventApi,
  type OrganizerEventDetails,
  type PurchaseRefundApi,
  type TicketCheckInPayload,
  type TicketAddOnApi,
  type TicketCheckInResponse,
} from "@/lib/types/organizer";

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

const unwrap = <T,>(response: { data: ApiEnvelope<T> }) => response.data.data;

export const organizerService = {
  /* --- events --- */

  listMyEvents: async (
    query: MyEventsQuery,
  ): Promise<PaginatedResponse<OrganizerEventApi>> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<PaginatedResponse<OrganizerEventApi>>>(
        "/organizer/events",
        { params: query },
      ),
    ),

  /**
   * The organizer's own view of one event. Goes through the authenticated
   * route rather than the public one so drafts and cancelled events, which
   * the public endpoint hides. Still resolve for their owner.
   */
  getEvent: async (eventId: string): Promise<OrganizerEventDetails> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<OrganizerEventDetails>>(
        `/organizer/events/${eventId}`,
      ),
    ),

  listPromoCodes: async (eventId: string): Promise<EventPromoCodesResponse> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<EventPromoCodesResponse>>(
        `/organizer/events/${eventId}/promo-codes`,
      ),
    ),

  createEvent: async (payload: CreateEventPayload): Promise<OrganizerEventApi> =>
    unwrap(
      await clientHttp.post<ApiEnvelope<OrganizerEventApi>>(
        "/organizer/events",
        payload,
      ),
    ),

  updateEvent: async (
    eventId: string,
    payload: Partial<CreateEventPayload>,
  ): Promise<OrganizerEventApi> =>
    unwrap(
      await clientHttp.patch<ApiEnvelope<OrganizerEventApi>>(
        `/organizer/events/${eventId}`,
        payload,
      ),
    ),

  cancelEvent: async (
    eventId: string,
    reason?: string,
  ): Promise<CancelEventResponse> =>
    unwrap(
      await clientHttp.post<ApiEnvelope<CancelEventResponse>>(
        `/organizer/events/${eventId}/cancel`,
        { reason },
      ),
    ),

  /** Ticket sales across every event this organizer runs. */
  listSales: async (
    query: EventTicketsQuery,
  ): Promise<PaginatedResponse<EventTicketApi>> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<PaginatedResponse<EventTicketApi>>>(
        "/organizer/tickets/sales",
        { params: query },
      ),
    ),

  deleteEvent: async (eventId: string): Promise<{ deleted: boolean }> =>
    unwrap(
      await clientHttp.delete<ApiEnvelope<{ deleted: boolean }>>(
        `/organizer/events/${eventId}`,
      ),
    ),

  /** Announces a change in the event's channel, where ticket holders see it. */
  postEventMessage: async (eventId: string, message: string): Promise<void> => {
    await clientHttp.post(`/organizer/events/${eventId}/chat`, { message });
  },

  /* --- attendees --- */

  listEventTickets: async (
    eventId: string,
    query: EventTicketsQuery,
  ): Promise<PaginatedResponse<EventTicketApi>> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<PaginatedResponse<EventTicketApi>>>(
        `/organizer/events/${eventId}/tickets`,
        { params: query },
      ),
    ),

  previewRefund: async (ticketId: string): Promise<PurchaseRefundApi> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<PurchaseRefundApi>>(
        `/organizer/tickets/${ticketId}/refund`,
      ),
    ),

  /** Refunds the whole purchase the ticket came from. */
  refundTicket: async (ticketId: string): Promise<PurchaseRefundApi> =>
    unwrap(
      await clientHttp.post<ApiEnvelope<PurchaseRefundApi>>(
        `/organizer/tickets/${ticketId}/refund`,
      ),
    ),

  /* --- door --- */

  checkInTicket: async (
    payload: TicketCheckInPayload,
  ): Promise<TicketCheckInResponse> =>
    unwrap(
      await clientHttp.post<ApiEnvelope<TicketCheckInResponse>>(
        "/organizer/tickets/check-in",
        payload,
      ),
    ),

  /* --- add-ons at the door and the desk --- */

  /**
   * A ticket and what it still holds, without admitting anyone.
   *
   * The desk cannot use the check-in call for this: that admits an
   * un-scanned ticket as a side effect, which would put someone through the
   * gate from the merch table.
   */
  lookupTicket: async (
    eventId: string,
    code: string,
  ): Promise<TicketCheckInResponse> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<TicketCheckInResponse>>(
        `/organizer/events/${eventId}/tickets/lookup`,
        { params: { code } },
      ),
    ),

  /** Hands one add-on over. The server decides whether it can be. */
  redeemAddOn: async (
    eventId: string,
    purchaseId: string,
    quantity = 1,
  ): Promise<TicketAddOnApi> =>
    unwrap(
      await clientHttp.post<ApiEnvelope<TicketAddOnApi>>(
        `/organizer/events/${eventId}/add-ons/${purchaseId}/redeem`,
        { quantity },
      ),
    ),

  /** What has been sold, what has been collected, what is still owed. */
  listAddOnFulfilment: async (
    eventId: string,
    redemption?: "door" | "desk",
  ): Promise<{ items: AddOnFulfilmentItem[] }> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<{ items: AddOnFulfilmentItem[] }>>(
        `/organizer/events/${eventId}/add-ons/fulfilment`,
        { params: redemption ? { redemption } : undefined },
      ),
    ),

  /* --- insights --- */

  listEventRatings: async (
    eventId: string,
    query: { page?: number; limit?: number },
  ): Promise<EventRatingsResponse> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<EventRatingsResponse>>(
        `/organizer/events/${eventId}/ratings`,
        { params: query },
      ),
    ),

  /* --- exports --- */

  listEventExports: async (
    eventId: string,
    query: { page?: number; limit?: number },
  ): Promise<PaginatedResponse<EventExportApi>> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<PaginatedResponse<EventExportApi>>>(
        `/organizer/events/${eventId}/exports`,
        { params: query },
      ),
    ),

  createEventExport: async (
    eventId: string,
    payload: CreateEventExportPayload,
  ): Promise<EventExportApi> =>
    unwrap(
      await clientHttp.post<ApiEnvelope<EventExportApi>>(
        `/organizer/events/${eventId}/exports`,
        payload,
      ),
    ),

  getEventExportPreview: async (
    eventId: string,
    exportId: string,
  ): Promise<EventExportPreviewApi> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<EventExportPreviewApi>>(
        `/organizer/events/${eventId}/exports/${exportId}/preview`,
      ),
    ),

  /**
   * The download itself streams a file, so it is fetched as a blob through the
   * BFF rather than unwrapped as JSON. The caller owns the object URL.
   */
  downloadExport: async (eventId: string, exportId: string): Promise<Blob> => {
    const response = await clientHttp.get(
      `/organizer/events/${eventId}/exports/${exportId}/download`,
      { responseType: "blob" },
    );

    return response.data as Blob;
  },

  /* --- location & media --- */

  searchEventCenters: async (
    query: string,
    near?: { latitude: number; longitude: number },
  ): Promise<{ items: EventCenterSuggestion[] }> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<{ items: EventCenterSuggestion[] }>>(
        "/organizer/centers/search",
        { params: { query, limit: 6, ...near } },
      ),
    ),

  geocodeSearch: async (query: string): Promise<GeocodeResult[]> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<GeocodeResult[]>>("/geocode/search", {
        params: { q: query },
      }),
    ),

  reverseGeocode: async (
    latitude: number,
    longitude: number,
  ): Promise<GeocodeResult | null> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<GeocodeResult | null>>(
        "/geocode/reverse",
        { params: { lat: latitude, lng: longitude } },
      ),
    ),

  uploadImage: async (dataUri: string): Promise<UploadedAsset> =>
    unwrap(
      await clientHttp.post<ApiEnvelope<UploadedAsset>>("/organizer/upload", {
        dataUri,
        folder: "events",
        resourceType: "image",
      }),
    ),

  /* --- promote --- */

  getFeatureAvailability: async (query: {
    startDate: string;
    days?: number;
  }): Promise<FeatureAvailabilityResponse> =>
    unwrap(
      await clientHttp.get<ApiEnvelope<FeatureAvailabilityResponse>>(
        "/organizer/feature-availability",
        { params: query },
      ),
    ),

  initializeEventFeature: async (
    eventId: string,
    payload: { startDate: string; days: number; payWith?: PayWith },
  ): Promise<InitializeEventFeatureResponse> =>
    unwrap(
      await clientHttp.post<ApiEnvelope<InitializeEventFeatureResponse>>(
        `/organizer/events/${eventId}/feature/initialize`,
        payload,
      ),
    ),

  /** Checks a featured-days payment with Paystack; "paid" once it's landed. */
  verifyEventFeature: async (paymentAttemptId: string): Promise<{ booking: { status: string } }> =>
    unwrap(
      await clientHttp.post<ApiEnvelope<{ booking: { status: string } }>>(
        "/organizer/feature/verify",
        { paymentAttemptId },
      ),
    ),
};

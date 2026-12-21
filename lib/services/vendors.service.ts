import type { PayWith } from "@/lib/types/payments";
import clientHttp from "@/lib/api/client-http";
import { isAxiosError } from "axios";
import type {
  ItemInput,
  OpenEvent,
  OpenEventPage,
  RequestInput,
  VendorInput,
  VendorItem,
  Vendor,
  DirectoryQuery,
  InviteInput,
  Stall,
  StallActionInput,
  StallPlan,
  StallPlanInput,
  StallSummary,
  VendorDirectory,
  VendorPage,
} from "@/lib/types/vendors";

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

const data = <T>(response: { data: ApiEnvelope<T> }) => response.data.data;

export const vendorsService = {
  directory: async (query: DirectoryQuery) =>
    data(
      await clientHttp.get<ApiEnvelope<VendorDirectory>>("/organizer/vendors", {
        params: {
          q: query.q || undefined,
          category: query.category || undefined,
          city: query.city || undefined,
          shortlisted: query.shortlisted ? "true" : undefined,
          page: query.page && query.page > 1 ? query.page : undefined,
        },
      }),
    ),
  profile: async (vendorId: string) => data(await clientHttp.get<ApiEnvelope<VendorPage>>(`/organizer/vendors/${vendorId}`)),
  setShortlisted: async (vendorId: string, on: boolean) =>
    on
      ? data(await clientHttp.put<ApiEnvelope<{ shortlisted: boolean }>>(`/organizer/vendors/${vendorId}/shortlist`))
      : data(await clientHttp.delete<ApiEnvelope<{ shortlisted: boolean }>>(`/organizer/vendors/${vendorId}/shortlist`)),

  plan: async (eventId: string) => data(await clientHttp.get<ApiEnvelope<StallPlan>>(`/organizer/events/${eventId}/stall-plan`)),
  savePlan: async (eventId: string, input: StallPlanInput) =>
    data(await clientHttp.put<ApiEnvelope<StallPlan>>(`/organizer/events/${eventId}/stall-plan`, input)),

  eventStalls: async (eventId: string) =>
    data(await clientHttp.get<ApiEnvelope<{ items: StallSummary[] }>>(`/organizer/events/${eventId}/stalls`)).items,
  invite: async (eventId: string, input: InviteInput) =>
    data(await clientHttp.post<ApiEnvelope<{ stall: Stall }>>(`/organizer/events/${eventId}/stalls`, input)).stall,

  stall: async (stallId: string) => data(await clientHttp.get<ApiEnvelope<{ stall: Stall }>>(`/organizer/stalls/${stallId}`)).stall,
  act: async (stallId: string, action: "approve" | "decline" | "cancel" | "remove", input: StallActionInput = {}) =>
    data(await clientHttp.post<ApiEnvelope<{ stall: Stall }>>(`/organizer/stalls/${stallId}/${action}`, input)).stall,

  /* ---- The vendor's own side ---- */

  /** The signed-in person's shop, or null before they've set one up. */
  myShop: async (): Promise<VendorPage | null> => {
    try {
      return data(await clientHttp.get<ApiEnvelope<VendorPage>>("/vendor/me"));
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },
  saveShop: async (input: VendorInput) => data(await clientHttp.put<ApiEnvelope<{ vendor: Vendor }>>("/vendor/me", input)).vendor,
  addItem: async (input: ItemInput) => data(await clientHttp.post<ApiEnvelope<{ item: VendorItem }>>("/vendor/items", input)).item,
  updateItem: async (itemId: string, input: ItemInput) =>
    data(await clientHttp.patch<ApiEnvelope<{ item: VendorItem }>>(`/vendor/items/${itemId}`, input)).item,
  removeItem: async (itemId: string) => data(await clientHttp.delete<ApiEnvelope<{ removed: boolean }>>(`/vendor/items/${itemId}`)),
  uploadPicture: async (dataUri: string) =>
    data(await clientHttp.post<ApiEnvelope<{ url: string; publicId: string }>>("/vendor/upload", { file: dataUri })).url,

  myStalls: async () => data(await clientHttp.get<ApiEnvelope<{ items: StallSummary[] }>>("/vendor/stalls")).items,
  myStall: async (stallId: string) => data(await clientHttp.get<ApiEnvelope<{ stall: Stall }>>(`/vendor/stalls/${stallId}`)).stall,
  vendorAct: async (stallId: string, action: "accept" | "decline" | "withdraw" | "pay" | "verify", input: { reason?: string; payWith?: PayWith } = {}) =>
    data(await clientHttp.post<ApiEnvelope<{ stall: Stall }>>(`/vendor/stalls/${stallId}/${action}`, input)).stall,

  openEvents: async () => data(await clientHttp.get<ApiEnvelope<{ items: OpenEvent[] }>>("/vendor/events")).items,
  openEvent: async (eventId: string) => data(await clientHttp.get<ApiEnvelope<OpenEventPage>>(`/vendor/events/${eventId}`)),
  requestStall: async (eventId: string, input: RequestInput) =>
    data(await clientHttp.post<ApiEnvelope<{ stall: Stall }>>(`/vendor/events/${eventId}/requests`, input)).stall,
};

import type { PayWith } from "@/lib/types/payments";
import { vendorsService } from "@/lib/services/vendors.service";
import type { DirectoryQuery, InviteInput, ItemInput, RequestInput, StallActionInput, StallPlanInput, VendorInput } from "@/lib/types/vendors";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const vendorKeys = {
  all: ["vendors"] as const,
  directory: (query: DirectoryQuery) => ["vendors", "directory", query] as const,
  profile: (vendorId: string) => ["vendors", "profile", vendorId] as const,
  plan: (eventId: string) => ["vendors", "plan", eventId] as const,
  eventStalls: (eventId: string) => ["vendors", "event-stalls", eventId] as const,
  stall: (stallId: string) => ["vendors", "stall", stallId] as const,
  myShop: ["vendors", "me"] as const,
  myStalls: ["vendors", "my-stalls"] as const,
  myStall: (stallId: string) => ["vendors", "my-stall", stallId] as const,
  openEvents: ["vendors", "open-events"] as const,
  openEvent: (eventId: string) => ["vendors", "open-event", eventId] as const,
};

export const useVendorDirectory = (query: DirectoryQuery) =>
  useQuery({
    queryKey: vendorKeys.directory(query),
    queryFn: () => vendorsService.directory(query),
    placeholderData: keepPreviousData,
  });

export const useVendorProfile = (vendorId: string) =>
  useQuery({
    queryKey: vendorKeys.profile(vendorId),
    queryFn: () => vendorsService.profile(vendorId),
    enabled: Boolean(vendorId),
  });

export const useShortlist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ vendorId, on }: { vendorId: string; on: boolean }) => vendorsService.setShortlisted(vendorId, on),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: vendorKeys.all }),
  });
};

export const useStallPlan = (eventId: string) =>
  useQuery({
    queryKey: vendorKeys.plan(eventId),
    queryFn: () => vendorsService.plan(eventId),
    enabled: Boolean(eventId),
  });

export const useSaveStallPlan = (eventId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: StallPlanInput) => vendorsService.savePlan(eventId, input),
    onSuccess: (plan) => queryClient.setQueryData(vendorKeys.plan(eventId), plan),
  });
};

export const useEventStalls = (eventId: string) =>
  useQuery({
    queryKey: vendorKeys.eventStalls(eventId),
    queryFn: () => vendorsService.eventStalls(eventId),
    enabled: Boolean(eventId),
  });

export const useInviteVendor = (eventId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: InviteInput) => vendorsService.invite(eventId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: vendorKeys.all }),
  });
};

export const useStall = (stallId: string) =>
  useQuery({
    queryKey: vendorKeys.stall(stallId),
    queryFn: () => vendorsService.stall(stallId),
    enabled: Boolean(stallId),
  });

export const useStallAction = (stallId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ action, input }: { action: "approve" | "decline" | "cancel" | "remove"; input?: StallActionInput }) =>
      vendorsService.act(stallId, action, input),
    onSuccess: (stall) => {
      queryClient.setQueryData(vendorKeys.stall(stallId), stall);
      return queryClient.invalidateQueries({ queryKey: vendorKeys.all });
    },
  });
};

/* ---- The vendor's own side ---- */

export const useMyShop = () => useQuery({ queryKey: vendorKeys.myShop, queryFn: vendorsService.myShop });

export const useSaveShop = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: VendorInput) => vendorsService.saveShop(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: vendorKeys.myShop }),
  });
};

export const useSaveItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, input }: { itemId?: string; input: ItemInput }) =>
      itemId ? vendorsService.updateItem(itemId, input) : vendorsService.addItem(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: vendorKeys.myShop }),
  });
};

export const useRemoveItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => vendorsService.removeItem(itemId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: vendorKeys.myShop }),
  });
};

export const useUploadVendorPicture = () => useMutation({ mutationFn: (dataUri: string) => vendorsService.uploadPicture(dataUri) });

export const useMyStalls = (enabled = true) => useQuery({ queryKey: vendorKeys.myStalls, queryFn: vendorsService.myStalls, enabled });

export const useMyStall = (stallId: string) =>
  useQuery({ queryKey: vendorKeys.myStall(stallId), queryFn: () => vendorsService.myStall(stallId), enabled: Boolean(stallId) });

export const useVendorStallAction = (stallId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ action, ...input }: { action: "accept" | "decline" | "withdraw" | "pay" | "verify"; reason?: string; payWith?: PayWith }) =>
      vendorsService.vendorAct(stallId, action, input),
    onSuccess: (stall) => {
      queryClient.setQueryData(vendorKeys.myStall(stallId), stall);
      return queryClient.invalidateQueries({ queryKey: vendorKeys.myStalls });
    },
  });
};

export const useOpenEvents = () => useQuery({ queryKey: vendorKeys.openEvents, queryFn: vendorsService.openEvents });

export const useOpenEvent = (eventId: string) =>
  useQuery({ queryKey: vendorKeys.openEvent(eventId), queryFn: () => vendorsService.openEvent(eventId), enabled: Boolean(eventId), retry: false });

export const useRequestStall = (eventId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: RequestInput) => vendorsService.requestStall(eventId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: vendorKeys.all }),
  });
};

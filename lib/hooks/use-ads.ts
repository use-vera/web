import { reportVisit } from "@/lib/ads/arrivals";
import { countView } from "@/lib/ads/seen-queue";
import { adService } from "@/lib/services/ad.service";
import type { AdFormat, PromotePayload } from "@/lib/types/ads";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

export const useBanners = () =>
  useQuery({
    queryKey: ["ads", "banners"],
    queryFn: adService.listBanners,
    staleTime: 60 * 1000,
  });

/** Half of it on screen for this long is a view. */
const VIEW_MS = 1000;

/** Whether at least half of something is on screen, in a tab being looked at. */
export const useOnScreen = <T extends HTMLElement>() => {
  const ref = useRef<T>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [tabShown, setTabShown] = useState(true);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting && entry.intersectionRatio >= 0.5),
      { threshold: [0, 0.5] },
    );
    observer.observe(node);
    const onVisibility = () => setTabShown(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return { ref, visible: onScreen && tabShown };
};

/** Counts a view of an ad once it has been on screen for a second. */
export const useCountView = (adId: string | undefined, format: AdFormat, visible: boolean) => {
  useEffect(() => {
    if (!adId || !visible) return;
    const timer = window.setTimeout(() => countView(adId, format), VIEW_MS);
    return () => window.clearTimeout(timer);
  }, [adId, format, visible]);
};

/** On an event's page: says so if they came through its ad. userId is undefined until it's known. */
export const useAdVisit = (eventId: string, userId: string | undefined) => {
  useEffect(() => {
    if (userId !== undefined) void reportVisit(eventId, userId);
  }, [eventId, userId]);
};

/* ---- the organizer's side ---- */

const MY_ADS_KEY = ["ads", "mine"] as const;

/* Room for the longest run, starting later in the month. */
const OPTION_DAYS = 60;

/** Prices, and the places left on the days from one. */
export const useAdOptions = (from: string, eventId: string) =>
  useQuery({
    queryKey: ["ads", "options", eventId, from],
    queryFn: () => adService.getOptions(from, OPTION_DAYS, eventId),
    placeholderData: keepPreviousData,
    /* Places go while someone is choosing. */
    refetchInterval: 15 * 1000,
    refetchOnWindowFocus: true,
  });

/** The numbers move while they're looking, so coming back to the page asks again. */
export const useMyAds = () =>
  useQuery({
    queryKey: MY_ADS_KEY,
    queryFn: adService.listMine,
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: 60 * 1000,
  });

export const useAdInsights = (adId: string) =>
  useQuery({
    queryKey: [...MY_ADS_KEY, adId],
    queryFn: () => adService.getInsights(adId),
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: 60 * 1000,
  });

/* Anything that changes an ad changes the list and the places left. */
const useAdMutation = <T, R>(mutationFn: (input: T) => Promise<R>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: MY_ADS_KEY });
      void queryClient.invalidateQueries({ queryKey: ["ads", "options"] });
    },
  });
};

export const usePromote = (eventId: string) =>
  useAdMutation((payload: PromotePayload) => adService.promote(eventId, payload));

export const useUploadBanner = () => useMutation({ mutationFn: adService.uploadBanner });

export const useReplaceBanner = () =>
  useAdMutation(({ adId, uploadId }: { adId: string; uploadId: string }) => adService.replaceBanner(adId, uploadId));

export const useRefundBanner = () => useAdMutation((adId: string) => adService.refund(adId));

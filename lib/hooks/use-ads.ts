import { countView } from "@/lib/ads/seen-queue";
import { adService } from "@/lib/services/ad.service";
import type { AdFormat } from "@/lib/types/ads";
import { useQuery } from "@tanstack/react-query";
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

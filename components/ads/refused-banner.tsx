"use client";

import { useBannerPicker } from "@/components/ads/banner-picker";
import { ConfirmDialog } from "@/components/confirm-dialog";
import Button from "@/components/ui/button";
import { POSTER_TONES } from "@/components/vera/event-poster";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { useRefundBanner, useReplaceBanner } from "@/lib/hooks/use-ads";
import type { MyAd } from "@/lib/types/ads";
import { useState } from "react";
import { toast } from "sonner";

/** What a refused banner needs: another picture, or the money back. */
const RefusedBanner = ({ ad }: { ad: MyAd }) => {
  const replace = useReplaceBanner();
  const refund = useRefundBanner();
  const [asking, setAsking] = useState(false);

  const sendPicture = async (uploadId: string) => {
    try {
      await replace.mutateAsync({ adId: ad.id, uploadId });
      toast.success("Sent. We'll check it before it shows.");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "That didn't send. Try again."));
    }
  };
  const { picker, open, uploading } = useBannerPicker(
    (picture) => void sendPicture(picture.uploadId),
  );
  const takeBack = async () => {
    try {
      await refund.mutateAsync(ad.id);
      setAsking(false);
      toast.success(
        "Your money is on its way back. Banks usually take a few days.",
      );
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Couldn't start the refund. Try again."),
      );
    }
  };

  return (
    <div
      className="flex flex-col gap-3 rounded-[22px] p-5"
      style={{
        backgroundColor: POSTER_TONES.pink.bg,
        color: POSTER_TONES.pink.fg,
      }}
    >
      <p className="text-[15px] leading-relaxed font-semibold text-pretty">
        We couldn&apos;t run this banner. {ad.reviewNote}
      </p>
      <div className="flex flex-wrap gap-2.5">
        {picker}
        <Button
          size="sm"
          className="bg-[#3B1F27] text-[#F0B9C7] hover:opacity-90"
          loading={uploading || replace.isPending}
          onClick={open}
        >
          Send a new picture
        </Button>
        <Button
          size="sm"
          className="border-[1.5px] border-[#3B1F27] bg-transparent text-[#3B1F27] hover:opacity-80"
          onClick={() => setAsking(true)}
        >
          Take my money back
        </Button>
      </div>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Take your money back?"
        description={
          ad.formats.length > 1
            ? "You get back what the banner cost, and lose its place. Your featured place carries on."
            : "You get back what you paid, and lose the banner's place."
        }
        confirmLabel="Take it back"
        cancelLabel="Not now"
        loading={refund.isPending}
        onConfirm={() => void takeBack()}
      />
    </div>
  );
};

export default RefusedBanner;

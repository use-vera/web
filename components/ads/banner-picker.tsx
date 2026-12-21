"use client";

import { ImageCropper } from "@/components/organizer/image-cropper";
import { getApiErrorMessage } from "@/lib/api/error-message";
import { useUploadBanner } from "@/lib/hooks/use-ads";
import { useRef, useState } from "react";
import { toast } from "sonner";

/** Twice as wide as it's tall, everywhere it shows. */
const BANNER_ASPECT = 2;
const MAX_BYTES = 10 * 1024 * 1024;
/* Narrower than this and the crop would be blown up, which looks soft. */
const MIN_WIDTH = 1000;
const MIN_HEIGHT = 500;

const sizeOf = (src: string) =>
  new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = reject;
    image.src = src;
  });

export interface BannerPicture {
  url: string;
  uploadId: string;
}

/** Picks, crops and uploads a banner's picture. Render `picker` once; call `open` to start. */
export const useBannerPicker = (onPicked: (picture: BannerPicture) => void) => {
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadBanner();
  const [src, setSrc] = useState<string | null>(null);

  const close = () => {
    if (src) URL.revokeObjectURL(src);
    setSrc(null);
  };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("That file isn't a picture.");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Pictures can be up to 10 MB.");
      return;
    }
    const url = URL.createObjectURL(file);
    const size = await sizeOf(url).catch(() => null);
    if (!size || size.width < MIN_WIDTH || size.height < MIN_HEIGHT) {
      URL.revokeObjectURL(url);
      toast.error(
        size
          ? `That picture is too small. Use one at least ${MIN_WIDTH} by ${MIN_HEIGHT} pixels.`
          : "Your browser can't open that picture. Try a JPG or PNG.",
      );
      return;
    }
    setSrc(url);
  };

  const use = async (dataUri: string) => {
    try {
      onPicked(await upload.mutateAsync(dataUri));
      close();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "The picture didn't upload. Try again."));
    }
  };

  const picker = (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-label="Banner picture"
        onChange={(event) => {
          void pick(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <ImageCropper
        src={src}
        aspect={BANNER_ASPECT}
        title="Position the banner"
        isUploading={upload.isPending}
        onCancel={close}
        onCropped={(dataUri) => void use(dataUri)}
      />
    </>
  );
  return { picker, open: () => input.current?.click(), uploading: upload.isPending };
};

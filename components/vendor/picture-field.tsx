"use client";

import { getApiErrorMessage } from "@/lib/api/error-message";
import { cloudinaryVariant } from "@/lib/cloudinary";
import { useUploadVendorPicture } from "@/lib/hooks/use-vendors";
import { cn } from "@/lib/utils";
import { ImagePlus, Loader2, X } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

/* v2 takes up to 10 MB; base64 adds a third on the way, so stay well under. */
const MAX_BYTES = 7 * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp,image/heic";

const readAsDataUri = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Couldn't read that file."));
    reader.readAsDataURL(file);
  });

/* Picks a file and uploads it to Vera, returning its address. */
const usePicker = (onUploaded: (url: string) => void) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useUploadVendorPicture();
  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPT.split(",").includes(file.type)) {
      toast.error("Pick a JPG, PNG, WebP or HEIC picture.");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Pictures can be up to 7 MB.");
      return;
    }
    try {
      onUploaded(await upload.mutateAsync(await readAsDataUri(file)));
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "The picture didn't upload. Try again."),
      );
    }
  };
  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={ACCEPT}
      className="sr-only"
      tabIndex={-1}
      onChange={(event) => {
        void pick(event.target.files?.[0]);
        event.target.value = "";
      }}
    />
  );
  return {
    input,
    open: () => inputRef.current?.click(),
    uploading: upload.isPending,
  };
};

const EmptyTile = ({
  label,
  uploading,
  onClick,
  className,
}: {
  label: string;
  uploading: boolean;
  onClick: () => void;
  className?: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={uploading}
    className={cn(
      "flex aspect-square w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[22px] border-[1.5px] border-dashed border-border text-[13px] font-semibold text-muted-foreground transition-colors hover:border-foreground hover:text-foreground disabled:cursor-wait",
      className,
    )}
  >
    {uploading ? (
      <Loader2 className="h-5 w-5 animate-spin" />
    ) : (
      <ImagePlus className="h-5 w-5" />
    )}
    {uploading ? "Uploading…" : label}
  </button>
);

const FilledTile = ({
  url,
  onRemove,
  removeLabel,
  className,
}: {
  url: string;
  onRemove: () => void;
  removeLabel: string;
  className?: string;
}) => (
  <div
    className={cn(
      "relative aspect-square w-full overflow-hidden rounded-[22px] bg-foreground/5",
      className,
    )}
  >
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img
      src={cloudinaryVariant(url, "square") || url}
      alt=""
      className="h-full w-full object-cover"
    />
    <button
      type="button"
      onClick={onRemove}
      aria-label={removeLabel}
      className="absolute top-2 right-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-foreground text-background transition-opacity hover:opacity-80"
    >
      <X className="h-4 w-4" />
    </button>
  </div>
);

/** One picture: a logo or an item's photo. */
export const PictureField = ({
  value,
  onChange,
  label,
  className,
}: {
  value: string;
  onChange: (url: string) => void;
  label: string;
  className?: string;
}) => {
  const picker = usePicker(onChange);
  return (
    <div className={cn("w-36", className)}>
      {picker.input}
      {value ? (
        <FilledTile
          url={value}
          onRemove={() => onChange("")}
          removeLabel={`Remove the ${label.toLowerCase().replace(/^add /, "")}`}
        />
      ) : (
        <EmptyTile
          label={label}
          uploading={picker.uploading}
          onClick={picker.open}
        />
      )}
    </div>
  );
};

/** Several pictures, up to a limit: a shop's photos. */
export const PhotosField = ({
  value,
  onChange,
  max,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  max: number;
}) => {
  // One upload at a time (the tile is disabled while it runs), so the list can't move underneath it.
  const picker = usePicker((url) => onChange([...value, url].slice(0, max)));
  return (
    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
      {picker.input}
      {value.map((url, index) => (
        <FilledTile
          key={url}
          url={url}
          removeLabel={`Remove photo ${index + 1}`}
          onRemove={() => onChange(value.filter((item) => item !== url))}
        />
      ))}
      {value.length < max ? (
        <EmptyTile
          label="Add photo"
          uploading={picker.uploading}
          onClick={picker.open}
        />
      ) : null}
    </div>
  );
};

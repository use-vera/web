import { backendData } from "@/lib/api/backend";

interface UploadPermissionV2 {
  uploadId: string;
  url: string;
  fields: Record<string, string>;
  expiresAt: string;
  maxBytes: number;
}

export class UploadError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

const DATA_URI = /^data:(image\/(?:jpeg|jpg|png|webp|heic));base64,([A-Za-z0-9+/=]+)$/;

/**
 * Uploads a picture the browser sent as a data URI: v2 signs a one-file
 * permission, and the BFF sends the file to Cloudinary with it. The browser
 * never holds the signature. Returns the file's https address.
 */
export const uploadPicture = async (dataUri: string, purpose: "avatar" | "event_image" | "vendor_image" | "ad_banner") => {
  const match = DATA_URI.exec(dataUri);
  if (!match) {
    throw new UploadError("Pick a JPG, PNG, WebP or HEIC picture.");
  }
  const bytes = Buffer.from(match[2], "base64");
  const permission = await backendData<UploadPermissionV2>("post", "/uploads", {
    body: { purpose, kind: "image" },
  });
  if (bytes.byteLength > permission.maxBytes) {
    throw new UploadError(`Pictures can be up to ${Math.floor(permission.maxBytes / (1024 * 1024))} MB.`);
  }

  const form = new FormData();
  for (const [key, value] of Object.entries(permission.fields)) {
    form.append(key, value);
  }
  form.append("file", new Blob([bytes], { type: match[1] }), "picture");

  const response = await fetch(permission.url, { method: "POST", body: form });
  const body = (await response.json().catch(() => null)) as { secure_url?: string } | null;
  if (!response.ok || !body?.secure_url) {
    throw new UploadError("The picture didn't upload. Try again.", 502);
  }
  return { url: body.secure_url, publicId: permission.uploadId };
};

import { readBody } from "@/lib/api/organizer-proxy";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { UploadError, uploadPicture } from "@/lib/api/v2/uploads";
import { NextRequest, NextResponse } from "next/server";

/** A picture as a base64 data URI, for an event or a profile (purpose: "avatar"). */
export async function POST(request: NextRequest) {
  const body = (await readBody(request)) as { file?: string; dataUri?: string; purpose?: string };
  const dataUri = body.file ?? body.dataUri ?? "";

  try {
    const asset = await uploadPicture(dataUri, body.purpose === "avatar" ? "avatar" : "event_image");
    return ok({ ...asset, resourceType: "image" }, "Uploaded");
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json(
        { success: false, message: error.message, code: "UPLOAD_FAILED", details: null },
        { status: error.status },
      );
    }
    return forwardBackendError(error);
  }
}

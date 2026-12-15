import { readBody } from "@/lib/api/organizer-proxy";
import { forwardBackendError, ok } from "@/lib/api/route-helpers";
import { UploadError, uploadPicture } from "@/lib/api/v2/uploads";
import { NextRequest, NextResponse } from "next/server";

/** A vendor's logo, shop photo or item photo, as a base64 data URI. */
export async function POST(request: NextRequest) {
  const body = (await readBody(request)) as { file?: string };
  try {
    const asset = await uploadPicture(body.file ?? "", "vendor_image");
    return ok(asset, "Uploaded");
  } catch (error) {
    if (error instanceof UploadError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
          code: "UPLOAD_FAILED",
          details: null,
        },
        { status: error.status },
      );
    }
    return forwardBackendError(error);
  }
}

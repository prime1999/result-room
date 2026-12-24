import type { NextRequest } from "next/server";
import { AppError } from "@/lib/errors";
import {
  assertSameOrigin,
  errorResponse,
  ok,
  requireUserId,
} from "@/lib/api/http";
import {
  RULES,
  clientIp,
  enforceRateLimit,
  type RateRule,
} from "@/lib/api/rate-limit.server";
import {
  deleteAvatar,
  sniffImage,
  uploadAvatar,
} from "@/lib/cloudinary.server";
import { AVATAR } from "@/lib/onboarding/config";

/**
 * POST   /api/profile/avatar   multipart form, field "file": uploads the signed-in
 *                              user's profile picture to Cloudinary and returns { url }.
 *                              The browser then saves that url in user_profiles.avatar_url.
 * DELETE /api/profile/avatar   removes the signed-in user's picture from Cloudinary.
 *
 * The user comes from the session cookie only. Type and size are checked here on the
 * server, so a tampered browser can't push anything else through.
 */

const UPLOAD_RULE: RateRule = {
  name: "avatar",
  limit: 10,
  windowMs: 10 * 60_000,
};
/** the file plus multipart overhead */
const MAX_REQUEST_BYTES = AVATAR.maxBytes + 64 * 1024;

async function guard(request: NextRequest) {
  assertSameOrigin(request);
  enforceRateLimit(RULES.ip, clientIp(request));
  const userId = await requireUserId();
  enforceRateLimit(UPLOAD_RULE, userId);
  return userId;
}

export async function POST(request: NextRequest) {
  try {
    const userId = await guard(request);

    const declared = Number(request.headers.get("content-length") ?? 0);
    if (declared > MAX_REQUEST_BYTES) {
      throw new AppError(
        "payload_too_large",
        413,
        "Your photo must be smaller than 2 MB.",
      );
    }
    const type = request.headers.get("content-type") ?? "";
    if (!type.toLowerCase().includes("multipart/form-data")) {
      throw new AppError(
        "unsupported_media_type",
        415,
        "Send the photo as a form upload.",
      );
    }

    let file: FormDataEntryValue | null = null;
    try {
      file = (await request.formData()).get("file");
    } catch {
      throw new AppError("invalid_form", 400, "We couldn't read that upload.");
    }
    if (!(file instanceof File) || file.size === 0) {
      throw new AppError("missing_file", 400, "Choose a photo to upload.");
    }
    if (file.size > AVATAR.maxBytes) {
      throw new AppError(
        "payload_too_large",
        413,
        "Your photo must be smaller than 2 MB.",
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const mime = sniffImage(bytes);
    if (!mime)
      throw new AppError(
        "unsupported_image",
        415,
        "Use a PNG, JPG or WebP image.",
      );

    const url = await uploadAvatar(userId, bytes, mime);
    return ok({ url });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const userId = await guard(request);
    await deleteAvatar(userId);
    return ok({ removed: true });
  } catch (e) {
    return errorResponse(e);
  }
}

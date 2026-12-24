import "server-only";
import { createHash } from "node:crypto";
import { AppError } from "@/lib/errors";

/**
 * Cloudinary, server side only. The API secret never leaves this file's callers:
 * it signs requests here, and the browser only ever receives the final image URL.
 *
 * One profile picture per user: the asset's public_id is derived from the
 * signed-in user's id (never from the request), and uploading again overwrites
 * it, so a user can never leave piles of old photos behind.
 */

const FOLDER = "result-room/avatars";
const ALLOWED_FORMATS = "jpg,png,webp";
/** Stored image: a 512px square, cropped around the face when there is one. */
const INCOMING_TRANSFORMATION = "c_fill,g_auto,w_512,h_512";
/** Applied when the picture is shown: best format and quality for each browser. */
const DELIVERY_TRANSFORMATION = "f_auto,q_auto";

type Config = { cloudName: string; apiKey: string; apiSecret: string };

function readConfig(): Config {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError(
      "photo_uploads_unavailable",
      501,
      "Photo uploads aren't available right now. You can skip this and add a photo later.",
    );
  }
  return { cloudName, apiKey, apiSecret };
}

/**
 * Cloudinary's signature: every parameter except file, cloud_name, resource_type
 * and api_key, sorted by name and joined as `k=v&k=v`, then the API secret is
 * appended and the whole string is SHA-1 hashed (hex).
 */
export function signParams(
  params: Record<string, string | number | boolean>,
  apiSecret: string,
): string {
  const toSign = Object.keys(params)
    .filter(
      (k) => params[k] !== "" && params[k] !== undefined && params[k] !== null,
    )
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1")
    .update(toSign + apiSecret)
    .digest("hex");
}

export function avatarPublicId(userId: string): string {
  return `${FOLDER}/${userId}`;
}

/** Sniffs the real image type from the first bytes (a client's `file.type` can lie). */
export function sniffImage(
  bytes: Uint8Array,
): "image/png" | "image/jpeg" | "image/webp" | null {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

/** Adds the delivery transformation to a plain `.../image/upload/v123/...` URL. */
function withDelivery(secureUrl: string): string {
  return secureUrl.replace(
    "/image/upload/",
    `/image/upload/${DELIVERY_TRANSFORMATION}/`,
  );
}

export async function uploadAvatar(
  userId: string,
  bytes: Uint8Array,
  mime: string,
): Promise<string> {
  const { cloudName, apiKey, apiSecret } = readConfig();
  const params = {
    allowed_formats: ALLOWED_FORMATS,
    invalidate: "true",
    overwrite: "true",
    public_id: avatarPublicId(userId),
    timestamp: Math.floor(Date.now() / 1000),
    transformation: INCOMING_TRANSFORMATION,
  };

  const form = new FormData();
  form.append("file", new Blob([bytes as BlobPart], { type: mime }), "avatar");
  for (const [k, v] of Object.entries(params)) form.append(k, String(v));
  form.append("api_key", apiKey);
  form.append("signature", signParams(params, apiSecret));

  let res: Response;
  try {
    res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(20_000),
      },
    );
  } catch {
    throw new AppError(
      "photo_upload_failed",
      502,
      "We couldn't upload your photo. Try again or skip it for now.",
    );
  }
  const json = (await res.json().catch(() => null)) as {
    secure_url?: string;
    error?: { message?: string };
  } | null;
  if (!res.ok || !json?.secure_url) {
    console.error(
      "[cloudinary] upload failed",
      res.status,
      json?.error?.message,
    );
    throw new AppError(
      "photo_upload_failed",
      502,
      "We couldn't upload your photo. Try again or skip it for now.",
    );
  }
  // Only ever hand back an address on our own Cloudinary account.
  if (!json.secure_url.startsWith(`https://res.cloudinary.com/${cloudName}/`)) {
    console.error("[cloudinary] unexpected url host");
    throw new AppError(
      "photo_upload_failed",
      502,
      "We couldn't upload your photo. Try again or skip it for now.",
    );
  }
  return withDelivery(json.secure_url);
}

/** Deletes the user's picture. Best effort: a missing picture is not an error. */
export async function deleteAvatar(userId: string): Promise<void> {
  const { cloudName, apiKey, apiSecret } = readConfig();
  const params = {
    invalidate: "true",
    public_id: avatarPublicId(userId),
    timestamp: Math.floor(Date.now() / 1000),
  };
  const form = new FormData();
  for (const [k, v] of Object.entries(params)) form.append(k, String(v));
  form.append("api_key", apiKey);
  form.append("signature", signParams(params, apiSecret));
  try {
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,
      {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!res.ok) console.error("[cloudinary] destroy failed", res.status);
  } catch (e) {
    console.error("[cloudinary] destroy error", e);
  }
}

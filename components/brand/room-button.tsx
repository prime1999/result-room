import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { WORKSPACE_HREF } from "@/lib/countdown/config";
import { cn } from "@/lib/utils";

/** Gray-white 3D pill: gradient body, bright rim, light welling up from the bottom, lifted shadow. */
export const roomPill = cn(
  "group relative inline-flex h-11 items-center justify-center gap-2 overflow-hidden rounded-full px-6 text-[14px] font-medium whitespace-nowrap",
  "text-slate-800 bg-gradient-to-b from-white to-[#cfd4dc]",
  "shadow-[inset_0_1px_0_rgba(255,255,255,1),inset_0_0_0_1px_rgba(255,255,255,0.8),inset_0_-12px_18px -8px_rgba(120,128,145,0.55),0_0_0_1px_rgba(15,23,42,0.08),0_12px_28px_-8px_rgba(51,65,85,0.45)]",
  "transition duration-200 hover:-translate-y-px hover:brightness-[1.03] active:translate-y-0 active:scale-[0.97]",
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-400/40",
);

function Inner({ label }: { label: string }) {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 -bottom-3 h-6 rounded-full bg-white/90 opacity-80 blur-md transition-opacity group-hover:opacity-100"
      />
      <span className="relative">{label}</span>
      <ArrowRight className="relative h-4 w-4 transition-transform group-hover:translate-x-0.5" />
    </>
  );
}

/** Shown while the session is being checked (same size, so nothing jumps). */
export function RoomButtonFallback({ className }: { className?: string }) {
  return (
    <span
      className={cn(roomPill, "pointer-events-none", className)}
      aria-hidden="true"
    >
      <Inner label="Join the Room" />
    </span>
  );
}

/**
 * New visitor        -> "Join the Room"  (sign up)
 * Signed-in member   -> "Open Room"      (workspace)
 *
 *   <Suspense fallback={<RoomButtonFallback />}>
 *     <RoomButton />
 *   </Suspense>
 */
export async function RoomButton({
  className,
  joinLabel = "Join the Room",
  openLabel = "Open Room",
  joinHref = "/auth/sign-up",
  openHref = WORKSPACE_HREF,
}: {
  className?: string;
  joinLabel?: string;
  openLabel?: string;
  joinHref?: string;
  openHref?: string;
}) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const signedIn = !!data?.claims;

  return (
    <Link
      href={signedIn ? openHref : joinHref}
      className={cn(roomPill, className)}
    >
      <Inner label={signedIn ? openLabel : joinLabel} />
    </Link>
  );
}

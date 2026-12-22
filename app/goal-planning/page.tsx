import { redirect } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { authButtonClasses } from "@/components/auth/ui";

export const metadata: Metadata = {
  title: "Plan your goal | Result Room",
  description: "Start planning the goal you will work towards in Result Room.",
};

/**
 * Destination for anyone who has a seat. The actual goal-planning experience can be mounted
 * here when its product screens are ready; access is checked on the server.
 */
export default function GoalPlanningPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-[70vh] w-full max-w-2xl items-center justify-center px-5 py-16 text-center">
          <p role="status" className="text-sm text-auth-mu">
            Checking your access…
          </p>
        </main>
      }
    >
      <GoalPlanningContent />
    </Suspense>
  );
}

async function GoalPlanningContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/auth/login");

  const admin = createAdminClient();
  const { data: participant, error } = await admin
    .from("participants")
    .select("seat_number")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (error) {
    console.error("[goal-planning] could not verify the seat:", error.message);
    redirect("/payment");
  }
  if (participant?.seat_number == null) redirect("/payment");

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col items-center justify-center px-5 py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-auth-mu">
        Result Room
      </p>
      <h1 className="mt-4 font-heading text-3xl font-bold text-auth-tx sm:text-4xl">
        Let’s plan your goal.
      </h1>
      <p className="mt-3 max-w-lg text-sm leading-6 text-auth-mu">
        Your seat is confirmed. This is your goal-planning entry point.
        The planning experience can be connected here when its screens are ready.
      </p>
      {process.env.NEXT_PUBLIC_RESULT_ROOM_WHATSAPP_URL && (
        <a
          href={process.env.NEXT_PUBLIC_RESULT_ROOM_WHATSAPP_URL}
          target="_blank"
          rel="noreferrer"
          className={authButtonClasses.primary + " mt-6"}
        >
          Join the Result Room WhatsApp group
        </a>
      )}
      <Link href="/payment" className={authButtonClasses.ghost + " mt-3"}>
        View payment details
      </Link>
    </main>
  );
}

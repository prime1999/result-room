import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasEnvVars } from "../utils";
import { createAdminClient } from "./admin";
import { getPlanOpensTime } from "../countdown/config";

/**
 * What a signed-in user needs before a page opens. Checked on the server.
 *   "seat":      onboarding completed AND a seat_number in `participants`
 *   "onboarded": onboarding completed (payment is how you get the seat)
 */
const GATES = [
  { path: "/protected", needs: "seat" },
  { path: "/goal-planning", needs: "seat" },
  { path: "/payment", needs: "onboarded" },
  { path: "/receipt", needs: "onboarded" },
] as const;

const gateFor = (pathname: string) =>
  GATES.find((g) => pathname === g.path || pathname.startsWith(`${g.path}/`));

/** Where to send the user, or null when they may continue. Throws if a lookup fails. */
async function requiredStep(userId: string, needs: "seat" | "onboarded") {
  // Service role, so a missing RLS policy can't lock out paid users.
  // userId comes from the verified token, never from the request.
  const db = createAdminClient();

  const profile = await db
    .from("user_profiles")
    .select("onboarding_status")
    .eq("user_id", userId)
    .maybeSingle();
  if (profile.error) throw profile.error;
  if (profile.data?.onboarding_status !== "completed") return "/onboarding";
  if (needs === "onboarded") return null;

  const participant = await db
    .from("participants")
    .select("seat_number")
    .eq("user_id", userId)
    .maybeSingle();
  if (participant.error) throw participant.error;
  return participant.data?.seat_number != null ? null : "/payment";
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  // If the env vars are not set, skip proxy check. You can remove this
  // once you setup the project.
  if (!hasEnvVars) {
    return supabaseResponse;
  }

  // With Fluid compute, don't put this client in a global environment
  // variable. Always create a new one on each request.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Do not run code between createServerClient and
  // supabase.auth.getClaims(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // IMPORTANT: If you remove getClaims() and you use server-side rendering
  // with the Supabase client, your users may be randomly logged out.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (
    request.nextUrl.pathname !== "/" &&
    !user &&
    !request.nextUrl.pathname.startsWith("/login") &&
    !request.nextUrl.pathname.startsWith("/countdown") &&
    !request.nextUrl.pathname.startsWith("/auth") &&
    // the payment provider calls this with no session; the route checks a signature instead
    request.nextUrl.pathname !== "/api/payment/webhook"
  ) {
    // API calls get a JSON 401 (a redirect to an HTML page would hide the real status)
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json(
        { ok: false, error: { code: "unauthenticated", message: "Please log in to continue." } },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    // no user, potentially respond by redirecting the user to the login page
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    return NextResponse.redirect(url);
  }

  const gate = gateFor(request.nextUrl.pathname);
  if (gate && user) {
    let target: string | null;
    try {
      target = await requiredStep(user.sub, gate.needs);
    } catch (error) {
      // fail closed: never open a gated page when we couldn't check
      console.error("[proxy] access check failed:", (error as Error).message);
      return new NextResponse("We couldn't check your access. Please refresh.", {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      });
    }
    // People with a seat wait on the countdown until goal planning opens
    if (!target && gate.needs === "seat") {
      if (Date.now() < getPlanOpensTime()) target = "/countdown";
      // remove this line when /protected is ready
      else if (gate.path === "/protected") target = "/goal-planning";
    }
    if (target) {
      const url = request.nextUrl.clone();
      url.pathname = target;
      url.search = "";
      const redirect = NextResponse.redirect(url);
      // keep any refreshed session cookies, or the user can be logged out
      supabaseResponse.cookies.getAll().forEach((c) => redirect.cookies.set(c));
      return redirect;
    }
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is.
  // If you're creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  return supabaseResponse;
}

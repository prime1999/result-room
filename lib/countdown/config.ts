/**
 * Countdown configuration.
 *
 * Set the real launch moment in .env as an ISO 8601 timestamp WITH a time zone
 * offset, e.g.  NEXT_PUBLIC_LAUNCH_DATE=2027-02-01T09:00:00+01:00
 *
 * The fallback below is only a PLACEHOLDER so the page renders before you set it.
 */
export const FALLBACK_LAUNCH_DATE = "2027-02-01T09:00:00+01:00";

/** When the "Plan your goal" button unlocks. PLACEHOLDER: set NEXT_PUBLIC_PLAN_OPENS_DATE in .env. */
export const FALLBACK_PLAN_OPENS_DATE = "2027-01-15T09:00:00+01:00";

/** Where the two buttons go. Change these when the real pages exist. */
export const WORKSPACE_HREF = "/protected";
export const PLAN_HREF = "/goal-planning";

export function getPlanOpensTime(): number {
  const raw =
    process.env.NEXT_PUBLIC_PLAN_OPENS_DATE || FALLBACK_PLAN_OPENS_DATE;
  const t = Date.parse(raw);
  return Number.isNaN(t) ? Date.parse(FALLBACK_PLAN_OPENS_DATE) : t;
}

export function getLaunchTime(): number {
  const raw = process.env.NEXT_PUBLIC_LAUNCH_DATE || FALLBACK_LAUNCH_DATE;
  const t = Date.parse(raw);
  return Number.isNaN(t) ? Date.parse(FALLBACK_LAUNCH_DATE) : t;
}

export type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
};

export function timeLeft(target: number, now: number): TimeLeft {
  const ms = Math.max(0, target - now);
  const total = Math.floor(ms / 1000);
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    done: ms <= 0,
  };
}

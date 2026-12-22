"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, CircleCheck, CircleMinus } from "lucide-react";

// [feature, in 2.0, in 3.0]. "None" and "Not connected" get a minus icon
const ROWS: [string, string, string][] = [
  [
    "Finding your goal",
    "You work it out yourself",
    "Rix helps you find the one goal that matters most",
  ],
  [
    "Your plan",
    "You build your own",
    "Rix builds your milestones, weekly targets and daily tasks. You approve it before you start",
  ],
  [
    "Checking your work",
    "Your partner reports if you were on time",
    "Rix checks your proof against the task and gives you feedback. A real person reviews anything unclear",
  ],
  [
    "Coaching",
    "None",
    "Chat with Rix any time about your goal and your progress",
  ],
  [
    "Resources and opportunities",
    "None",
    "Rix finds courses, tools, jobs, scholarships, grants and competitions for your goal",
  ],
  [
    "Your fine",
    "Fixed at ₦500",
    "You choose ₦500, ₦1,000, ₦1,500 or ₦2,000, and you can raise it anytime to stay more committed.",
  ],
  ["Not reporting your partner", "₦500 fine", "No fine"],
  [
    "Paying fines",
    "You pay each fine yourself",
    "The wallet pays them automatically",
  ],
  [
    "Rewards for consistency",
    "Streaks are counted",
    "Streaks earn discounts. A 30-day streak earns 50% off your next fine",
  ],
  [
    "Real emergencies",
    "You use your Xcuse slots",
    "You request an emergency pause. Your deadlines stop and your end date moves",
  ],
  [
    "Progress tracking",
    "Streak days and day count",
    "Milestones, goal progress and a full report at the end",
  ],
  ["Competition", "None", "The leaderboard, with rewards for top performers"],
  ["Morning habit", "None", "The optional 5AM Club"],
  [
    "Your schedule",
    "Not connected",
    "Google Calendar and Google Tasks inside Result Room",
  ],
];

const PREVIEW = 6;
const COLS = "md:grid-cols-[1.1fr_1fr_1.6fr]";

export default function ResultRoomComparison({
  roomButton,
}: {
  roomButton: ReactNode;
}) {
  const [all, setAll] = useState(false);

  const renderRow = ([feature, before, after]: [string, string, string]) => {
    const missing = before === "None" || before === "Not connected";

    return (
      <div
        role="row"
        key={feature}
        className={`grid grid-cols-2 border-b border-blue-950/10 text-xs leading-snug ${COLS}`}
      >
        <span
          role="rowheader"
          className="font-heading col-span-2 px-4 pt-3 text-[13px] font-semibold md:col-span-1 md:py-3"
        >
          {feature}
        </span>
        <span role="cell" className="px-4 py-3 text-slate-500">
          <span
            aria-hidden
            className="mb-1 block text-[10px] font-semibold uppercase md:hidden"
          >
            In 2.0
          </span>
          <span className="flex gap-2">
            {missing && (
              <CircleMinus
                size={15}
                className="shrink-0 text-slate-400"
                aria-hidden
              />
            )}
            {before}
          </span>
        </span>
        <span role="cell" className="bg-blue-600/10 px-4 py-3 font-medium">
          <span
            aria-hidden
            className="mb-1 block text-[10px] font-semibold uppercase text-blue-700 md:hidden"
          >
            In 3.0
          </span>
          <span className="flex gap-2">
            <CircleCheck
              size={15}
              className="shrink-0 text-emerald-600"
              aria-hidden
            />
            {after}
          </span>
        </span>
      </div>
    );
  };

  return (
    <section className="font-body px-4 py-12 text-[#0b1437]">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-blue-700">
            Result Room 2.0 vs 3.0
          </p>
          <h2 className="font-heading mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">
            2.0 was strong.
            <br /> 3.0 is a BIG upgrade.
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-[13px] leading-relaxed text-slate-600">
            Same strict room. Same 90 days. But almost everything around it has
            leveled up. Here’s exactly what’s new.
          </p>
        </header>

        <div className="relative isolate">
          {/* Blue colour that shows through the glass */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10"
          >
            <div className="absolute inset-2 rounded-3xl bg-gradient-to-br from-sky-300/70 via-blue-200/50 to-cyan-100/70" />
            <div className="absolute -right-3 -top-5 h-36 w-36 rounded-full bg-blue-500/50 blur-2xl" />
            <div className="absolute -bottom-5 -left-3 h-40 w-40 rounded-full bg-cyan-300/70 blur-2xl" />
          </div>
          <div className="overflow-hidden rounded-3xl border border-white/90 bg-gradient-to-br from-white/60 via-white/25 to-sky-200/40 shadow-[inset_0_1px_1px_white,0_24px_50px_-24px_rgba(2,80,180,0.45)] backdrop-blur-xl backdrop-saturate-150">
            <div
              role="table"
              aria-label="Result Room 2.0 compared with 3.0"
              id="comparison"
            >
              <div
                role="row"
                className={`font-heading hidden border-b border-blue-950/10 text-xs font-semibold md:grid ${COLS}`}
              >
                <span role="columnheader" className="px-4 py-3">
                  What you get
                </span>
                <span role="columnheader" className="px-4 py-3 text-slate-500">
                  In 2.0
                </span>
                <span
                  role="columnheader"
                  className="bg-blue-600/10 px-4 py-3 text-blue-800"
                >
                  In 3.0
                </span>
              </div>

              <div role="rowgroup">{ROWS.slice(0, PREVIEW).map(renderRow)}</div>

              {/* Extra rows: the height slides open while the rows fade up one by one */}
              <div
                role="rowgroup"
                className={`grid transition-[grid-template-rows,visibility] duration-700 ease-[cubic-bezier(.65,0,.35,1)] motion-reduce:transition-none ${
                  all ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
                }`}
              >
                <div className="min-h-0 overflow-hidden">
                  {ROWS.slice(PREVIEW).map((row, i) => (
                    <div
                      key={row[0]}
                      style={{
                        transitionDelay: all ? `${150 + i * 55}ms` : "0ms",
                      }}
                      className={`transition-[opacity,transform] duration-500 motion-reduce:transition-none ${
                        all
                          ? "translate-y-0 opacity-100"
                          : "translate-y-3 opacity-0"
                      }`}
                    >
                      {renderRow(row)}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAll(!all)}
              aria-expanded={all}
              aria-controls="comparison"
              className="flex w-full items-center justify-center gap-1.5 py-3 text-xs font-semibold text-blue-800 hover:bg-white/40"
            >
              {all ? "Show less" : "See all upgrades"}
              <ChevronDown
                size={15}
                className={`transition-transform duration-500 ${all ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-[13px] text-slate-600">
          That is 13 upgrades in one room, for the same 90 days.
          <span className="font-heading mt-1 block font-semibold text-[#0b1437]">
            One thing hasn’t changed: you still have to show up.
          </span>
        </p>
        <div className="mt-6 flex justify-center">{roomButton}</div>
      </div>
    </section>
  );
}

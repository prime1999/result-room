"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { GitBranch } from "lucide-react";

type Row = {
  t: string;
  d: string;
  tag?: string;
  final?: boolean;
  chips?: string[];
};

const STEPS: Row[] = [
  { t: "Join and pay", d: "Secure one of 50 slots." },
  { t: "Pick your fine", d: "Choose what you’ll pay if you default." },
  { t: "Find your goal", d: "Talk to Rix and settle on one goal." },
  {
    t: "Approve your plan",
    d: "Rix builds your milestones and daily tasks. You approve.",
  },
  {
    t: "Start on Jan 28",
    d: "Do your task every day and send proof.",
    tag: "Jan 28",
  },
  { t: "Get checked", d: "Rix reviews your work. Your partner checks in." },
  {
    t: "Finish on Apr 27",
    d: "See what you achieved.",
    tag: "Apr 27",
    final: true,
  },
];

const STAKES: Row[] = [
  {
    t: "Choose your fine",
    d: "After you pay, pick an amount:",
    chips: ["₦500", "₦1,000", "₦1,500", "₦2,000"],
  },
  { t: "Level up anytime", d: "Too easy? Raise it anytime." },
  {
    t: "Use the wallet",
    d: "Add money (e.g. ₦5,000). Fines come out automatically.",
  },
  {
    t: "Earn streak discounts",
    d: "A 30-day streak earns 50% off your next fine. Other streaks unlock perks and giveaways.",
    tag: "30 days · 50% off",
    final: true,
  },
];

const TABS = [
  { id: "days", label: "Your 90 days" },
  { id: "stakes", label: "Your stakes" },
] as const;

function Timeline({ rows, numbered }: { rows: Row[]; numbered?: boolean }) {
  const half = Math.ceil(rows.length / 2);

  return (
    <div className="grid gap-x-8 md:grid-cols-2">
      {[rows.slice(0, half), rows.slice(half)].map((col, c) => (
        <ol key={c}>
          {col.map((r, i) => (
            <li data-row key={r.t} className="relative flex gap-3 pb-4">
              {/* The line continues into the next column on mobile */}
              {!(c === 1 && i === col.length - 1) && (
                <span
                  aria-hidden
                  className={`absolute bottom-0 left-[10px] top-6 w-px bg-gradient-to-b from-blue-900/25 to-blue-900/5 ${
                    i === col.length - 1 ? "md:hidden" : ""
                  }`}
                />
              )}
              <span
                aria-hidden
                className={`mt-px grid h-[21px] w-[21px] shrink-0 place-items-center rounded-full font-mono text-[10px] ${
                  r.final
                    ? "bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 shadow-[0_0_14px_rgba(227,154,11,0.55)]"
                    : "border border-white bg-white/80 text-blue-950 shadow-sm"
                }`}
              >
                {numbered ? c * half + i + 1 : "•"}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold tracking-tight text-[#0b1437]">
                    {r.t}
                  </p>
                  {r.tag && (
                    <span
                      className={`whitespace-nowrap font-mono text-[10px] ${r.final ? "text-amber-700" : "text-slate-500"}`}
                    >
                      {r.tag}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[13px] leading-snug text-slate-600">
                  {r.d}
                </p>
                {r.chips && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {r.chips.map((chip) => (
                      <span
                        key={chip}
                        className="rounded-full border border-white bg-white/70 px-2.5 py-0.5 font-mono text-[11px] text-[#0b1437] shadow-sm"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      ))}
    </div>
  );
}

export function NinetyDays({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState<"days" | "stakes">("days");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(`#panel-${open} [data-row]`, {
        y: 10,
        autoAlpha: 0,
        duration: 0.45,
        stagger: 0.05,
        ease: "power3.out",
        clearProps: "all",
      });
    });
    return () => mm.revert();
  }, [open]);

  return (
    <div ref={root} className={`px-4 py-10 sm:px-6 sm:py-14 ${className}`}>
      <div className="mx-auto max-w-3xl rounded-3xl border border-white/80 bg-gradient-to-br from-white/50 via-white/15 to-sky-200/30 p-4 shadow-[inset_0_1px_1px_white,inset_0_-10px_24px_rgba(255,255,255,0.35),0_24px_50px_-24px_rgba(2,80,180,0.45)] backdrop-blur-xl backdrop-saturate-150 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-950/10 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-b from-[#24346b] to-[#0b1437] text-white shadow-md">
              <GitBranch size={15} />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-[#0b1437]">
                Result Room
              </p>
              <p className="font-mono text-[10px] text-slate-500">
                90_day_plan
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Plan details"
            className="flex w-full rounded-full bg-blue-950/[0.07] p-1 shadow-inner sm:w-auto"
          >
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={open === tab.id}
                aria-controls={`panel-${tab.id}`}
                onClick={() => setOpen(tab.id)}
                className={`flex-1 rounded-full px-4 py-1.5 text-xs font-medium transition sm:flex-none ${
                  open === tab.id
                    ? "bg-white text-[#0b1437] shadow-md"
                    : "text-slate-600 hover:text-[#0b1437]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Both panels share one grid cell, so the card never jumps in height */}
        <div className="grid pt-5">
          <div
            id="panel-days"
            role="tabpanel"
            aria-labelledby="tab-days"
            className={`col-start-1 row-start-1 ${open === "days" ? "" : "invisible"}`}
          >
            <h3 className="mb-4 text-lg font-semibold tracking-tight text-[#0b1437]">
              How your 90 days work
            </h3>
            <Timeline rows={STEPS} numbered />
          </div>

          <div
            id="panel-stakes"
            role="tabpanel"
            aria-labelledby="tab-stakes"
            className={`col-start-1 row-start-1 ${open === "stakes" ? "" : "invisible"}`}
          >
            <h3 className="text-lg font-semibold tracking-tight text-[#0b1437]">
              Your money makes you serious.
            </h3>
            <p className="mb-4 mt-1 text-[13px] text-slate-600">
              Anyone can say “I’ll be consistent.” Result Room makes you prove
              it.
            </p>
            <Timeline rows={STAKES} />
            <p className="rounded-xl border border-white bg-white/45 px-3.5 py-3 text-[13px] leading-snug text-slate-700">
              <span className="font-semibold text-[#0b1437]">
                The rules are fair.
              </span>{" "}
              If your work is unclear, a person reviews it first. You can
              appeal. And if a real emergency hits, you can ask for a pause.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

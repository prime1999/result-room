"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Check } from "lucide-react";

const INCLUDED = [
  "90 days inside Result Room 3.0, with daily tasks, structure and tracking",
  "Rix, your AI progress buddy, for the full 90 days",
  "Your own accountability partner",
  "Your personal dashboard and progress tracking",
  "The leaderboard, the optional 5AM Club, and Google Calendar and Tasks",
  "Access to all The Result Conversations (worth ₦20,000)",
  "December X-Deep (worth ₦8,500)",
];

const PAYMENT = [
  { label: "Payment opens", text: "Dec 18, 2026, 8PM" },
  { label: "Payment closes", text: "Jan 18, 2027, 8PM" },
  {
    label: "Pay your way",
    text: "Pay in full, or pay in parts. Start with at least ₦7,500, then pay the rest any way you like before the deadline.",
  },
  {
    label: "No refunds",
    text: "Once you pay, in full or in part, you get access to all The Result Conversations and December X-Deep.",
  },
];

const PLANS = [
  {
    id: "first",
    name: "First 30 people",
    price: "₦15,500",
    daily: "About ₦172 a day for 90 days",
  },
  {
    id: "next",
    name: "Next 20 people",
    price: "₦20,500",
    daily: "About ₦228 a day for 90 days",
  },
];

export default function ResultRoomPricing({
  payHref = "#",
}: {
  payHref?: string;
}) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(root);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from("[data-reveal]", {
        y: 20,
        autoAlpha: 0,
        duration: 0.6,
        ease: "power3.out",
        clearProps: "all",
        scrollTrigger: { trigger: root.current, start: "top 80%", once: true },
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="font-body px-4 py-12">
      <div className="relative isolate mx-auto max-w-3xl">
        {/* Blue colour that shows through the glass */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-2 rounded-3xl bg-gradient-to-br from-sky-300/80 via-blue-200/60 to-cyan-100/80" />
          <div className="absolute -right-3 -top-6 h-40 w-40 rounded-full bg-blue-500/60 blur-2xl" />
          <div className="absolute -bottom-6 -left-3 h-44 w-44 rounded-full bg-cyan-300/80 blur-2xl" />
        </div>
        <div
          data-reveal
          className="overflow-hidden rounded-3xl border border-white/90 bg-gradient-to-br from-white/55 via-white/25 to-white/40 text-[#0b1437] shadow-[inset_0_1px_1px_white,inset_0_-10px_24px_rgba(255,255,255,0.35),0_24px_50px_-24px_rgba(2,80,180,0.45)] backdrop-blur-xl backdrop-saturate-150"
        >
          <header className="border-b border-white/70 p-5 sm:px-7">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-blue-700">
              What you get
            </p>
            <h2 className="font-heading mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
              Look at everything you’re getting.
            </h2>
          </header>

          <div className="grid md:grid-cols-[1.25fr_1fr]">
            <div className="p-5 sm:p-7">
              <ul className="space-y-2.5">
                {INCLUDED.map((item) => (
                  <li
                    key={item}
                    className="flex gap-2.5 text-[13px] leading-snug text-slate-800"
                  >
                    <Check
                      size={15}
                      className="mt-px shrink-0 text-blue-700"
                      aria-hidden
                    />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-4 rounded-xl border border-white/70 bg-white/45 p-3 text-xs leading-relaxed text-slate-600">
                <span className="font-semibold text-[#0b1437]">
                  Bonuses worth ₦28,500 in total.
                </span>{" "}
                The bonuses alone are worth more than the price of entry. The
                room, Rix and your partner come on top.
              </p>
            </div>

            <div className="border-t border-white/70 p-5 sm:p-7 md:border-l md:border-t-0">
              <h3 className="font-heading text-sm font-semibold">
                Pick your slot. There are only 50.
              </h3>

              {PLANS.map((plan) => {
                const first = plan.id === "first";
                return (
                  <a
                    key={plan.id}
                    href={payHref}
                    className={`group mt-3 block rounded-2xl border p-4 backdrop-blur-md transition hover:-translate-y-0.5 ${
                      first
                        ? "border-blue-500/60 bg-sky-200/60 shadow-md"
                        : "border-white/80 bg-white/45"
                    }`}
                  >
                    <span className="flex items-center justify-between text-xs text-slate-600">
                      {plan.name}
                      {first && (
                        <span className="rounded-full bg-blue-700 px-2 py-0.5 text-[10px] font-semibold text-white">
                          Early price
                        </span>
                      )}
                    </span>
                    <span className="mt-1 flex items-end justify-between">
                      <span className="text-2xl font-semibold tracking-tight">
                        {plan.price}
                      </span>
                      <ArrowRight
                        size={17}
                        className="mb-1.5 transition-transform group-hover:translate-x-1"
                        aria-hidden
                      />
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      {plan.daily}
                    </span>
                  </a>
                );
              })}
            </div>
          </div>

          <div className="border-t border-white/70 p-5 sm:px-7">
            <h3 className="font-heading text-xs font-semibold">
              How payment works
            </h3>
            <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {PAYMENT.map((p) => (
                <div key={p.label}>
                  <dt className="text-[10px] uppercase tracking-wider text-slate-500">
                    {p.label}
                  </dt>
                  <dd className="mt-0.5 text-xs leading-relaxed text-slate-800 font-ody font-bold">
                    {p.text}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

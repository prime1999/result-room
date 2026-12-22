"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

const FAQS = [
  [
    "What is Result Room 3.0?",
    "A strict 90-day accountability room. You pick one goal, plan it with Rix, send proof of your work daily, and get checked by a partner. It runs from Jan 28 to Apr 27, 2027.",
  ],
  [
    "Who is it for?",
    "Anyone with a goal they keep postponing: students, job seekers, creatives, business owners, professionals. If you want to finish what you start, it’s for you.",
  ],
  [
    "What is Rix?",
    "Rix is your AI progress buddy. It helps you find your goal, plan it, break it into daily tasks, review your work, answer your questions, and find resources and opportunities.",
  ],
  [
    "Will I get a partner?",
    "Yes. You’ll be paired with another participant who checks on you.",
  ],
  [
    "What happens if I miss a day?",
    "The fine you chose applies. If it was a real emergency, you can ask for a pause. If you think a decision is wrong, you can appeal.",
  ],
  [
    "What is the wallet?",
    "You can put money in your wallet in advance. If you get a fine, it comes out of the wallet automatically.",
  ],
  [
    "Can I change my fine?",
    "You can raise it anytime. You pick it after payment, and it applies for the rest of the room.",
  ],
  [
    "How does payment work?",
    "Payment opens Dec 18, 8PM and closes Jan 18, 8PM. Pay in full, or start with at least ₦7,500 and pay the rest before the deadline.",
  ],
  [
    "Can I get a refund?",
    "No. Once you pay, in full or in part, your slot and your bonuses are yours.",
  ],
  [
    "Will I get a result?",
    "Result Room doesn’t promise a result. It gives you a plan, a daily system, an AI buddy, a partner, and a fine that keeps you honest. If you show up every day, you give yourself the best chance. The work is still yours.",
  ],
];

export default function ResultRoomFaq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="font-body px-4 py-14 text-[#0b1437]">
      <div className="mx-auto max-w-xl">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-700">
          FAQ
        </p>
        <h2 className="font-heading mt-2 text-3xl font-semibold tracking-tight">
          Questions and answers
        </h2>

        <div className="relative isolate mt-7">
          {/* Blue colour that shows through the glass */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10"
          >
            <div className="absolute inset-2 rounded-3xl bg-gradient-to-br from-sky-300/70 via-blue-200/50 to-cyan-100/70" />
            <div className="absolute -right-3 top-6 h-40 w-40 rounded-full bg-blue-500/50 blur-2xl" />
            <div className="absolute -left-3 top-1/2 h-44 w-44 rounded-full bg-cyan-300/70 blur-2xl" />
            <div className="absolute -bottom-4 right-8 h-36 w-36 rounded-full bg-indigo-400/40 blur-2xl" />
          </div>

          {/* Outer tray */}
          <div className="space-y-2 rounded-[1.75rem] border border-white/80 bg-white/25 p-2 shadow-[inset_0_1px_1px_white,0_24px_50px_-24px_rgba(2,80,180,0.45)] backdrop-blur-xl backdrop-saturate-150">
            {FAQS.map(([question, answer], i) => {
              const isOpen = open === i;

              return (
                <div
                  key={question}
                  className={`rounded-2xl border border-white/90 shadow-[inset_0_1px_1px_white,0_4px_12px_-6px_rgba(2,80,180,0.25)] transition-colors duration-500 ${
                    isOpen ? "bg-white/75" : "bg-white/40 hover:bg-white/55"
                  }`}
                >
                  <h3 className="font-heading">
                    <button
                      type="button"
                      id={`faq-btn-${i}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${i}`}
                      onClick={() => setOpen(isOpen ? null : i)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-sm font-medium sm:px-5"
                    >
                      {question}
                      <span
                        aria-hidden
                        className={`relative grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white bg-white/70 shadow-sm transition-transform duration-500 motion-reduce:transition-none ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      >
                        {/* The plus turns into a minus */}
                        {isOpen ? (
                          <span className="h-0.5 w-3 rounded-full bg-current" />
                        ) : (
                          <Plus size={15} />
                        )}
                      </span>
                    </button>
                  </h3>

                  <div
                    id={`faq-panel-${i}`}
                    role="region"
                    aria-labelledby={`faq-btn-${i}`}
                    className={`grid transition-[grid-template-rows,visibility] duration-500 ease-[cubic-bezier(.65,0,.35,1)] motion-reduce:transition-none ${
                      isOpen
                        ? "visible grid-rows-[1fr]"
                        : "invisible grid-rows-[0fr]"
                    }`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <p
                        className={`px-4 pb-4 text-[13px] leading-relaxed text-slate-600 transition duration-500 motion-reduce:transition-none sm:px-5 ${
                          isOpen
                            ? "translate-y-0 opacity-100 delay-150"
                            : "translate-y-2 opacity-0"
                        }`}
                      >
                        {answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

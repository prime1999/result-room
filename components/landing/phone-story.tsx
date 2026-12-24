"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * PhoneStory
 * Phone starts showing its back, rotates to the front, then the screens
 * slide in/out one after another while the matching copy follows.
 * Plays when ≥25% in view, resets when fully out of view (replays on re-entry).
 *
 * Assets: /public/images/story/{phone-back,phone-front,slide-*}.webp
 */

const STEPS = [
  {
    key: "focus",
    word: "Focus",
    text: "Pick one goal that matters. Not seven. One.",
    slide: "/images/story/slide-roadmap.jpeg",
    alt: "Roadmap screen",
  },
  {
    key: "execute",
    word: "Execute",
    text: "Do a task every day and send proof. No proof, no progress.",
    slide: "/images/story/slide-roommind.jpeg",
    alt: "Upload proof screen",
  },
  {
    key: "achieve",
    word: "Achieve",
    text: "Track your progress daily and finish Day 90 with real work to show.",
    slide: "/images/story/slide-progress.jpeg",
    alt: "Progress screen",
  },
] as const;
// To reorder: just reorder the objects above (slide + text travel together).

const FLIP_MS = 3400; // back -> front: travel across the page + spin
const SLIDE_MS = 1300; // one slide moving
const HOLD_MS = 4800; // time each screen stays
const EASE = "cubic-bezier(.65,0,.35,1)";

// screen rect inside the 760x1581 phone face (from public/images/story/geometry.json)
const SCREEN = {
  left: `${(34 / 760) * 100}%`,
  top: `${(29 / 1581) * 100}%`,
  width: `${(693 / 760) * 100}%`,
  height: `${(1524 / 1581) * 100}%`,
};
const THICKNESS = 9;

export function PhoneStory({ className }: { className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);
  const [started, setStarted] = useState(false); // flip finished -> carousel runs
  const [step, setStep] = useState(0);
  const [instant, setInstant] = useState(false); // kills transitions during reset
  const reduced = useRef(false);

  // in-view start / reset
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    reduced.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let playing = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const clear = () => {
      timers.forEach(clearTimeout);
      timers.length = 0;
    };

    const play = () => {
      if (playing) return;
      playing = true;
      clear();
      setInstant(false);
      if (reduced.current) {
        setFlipped(true);
        setStarted(true);
        return;
      }
      // two frames so the browser paints the "back" pose before rotating
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setFlipped(true);
          timers.push(setTimeout(() => setStarted(true), FLIP_MS - 600));
        }),
      );
    };

    const reset = () => {
      if (!playing) return;
      playing = false;
      clear();
      setInstant(true);
      setStarted(false);
      setFlipped(false);
      setStep(0);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.intersectionRatio >= 0.25) play();
          else if (e.intersectionRatio === 0) reset();
        }
      },
      { threshold: [0, 0.25] },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clear();
    };
  }, []);

  // carousel auto-advance
  useEffect(() => {
    if (!started || reduced.current) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), HOLD_MS);
    return () => clearTimeout(t);
  }, [started, step]);

  const n = STEPS.length;
  const tr = (ms: number, delay = 0) =>
    instant
      ? "none"
      : `transform ${ms}ms ${EASE} ${delay}ms, opacity ${ms}ms ${EASE} ${delay}ms`;

  return (
    <section
      ref={rootRef}
      className={cn("w-full overflow-x-clip my-12", className)}
    >
      <div className="mx-auto max-w-2xl px-5 text-center">
        <h1 className="text-3xl font-bold font-heading mb-2 tracking-tighter text-secondary-blue md:text-4xl">
          What is Result Room
        </h1>
        <h6 className="text-xs font-body text-gray-800 mb-4">
          {" "}
          One goal. 90 days. No more “next year.”
        </h6>
        <p className="text-md font-body leading-relaxed tracking-tighter text-[#4a5578]">
          Result Room is a strict accountability room built to help you focus,
          execute and achieve your goal. You get an AI buddy, a daily system, a
          partner who checks on you, and valuable resources based on your
          streak.
        </p>
      </div>
      <div className="mx-auto mt-12 flex w-full max-w-2xl flex-col items-center gap-10 px-5 md:flex-row md:gap-16">
        {/* ── copy ── */}
        <div className="order-2 w-full text-center md:order-1 md:flex-1 md:text-left">
          <div className="relative min-h-[170px] md:min-h-[210px]">
            {STEPS.map((s, i) => {
              const off = (i - step + n) % n; // 0 current, 1 next, n-1 previous
              const active = started && off === 0;
              const leaving = started && off === n - 1;
              return (
                <div
                  key={s.key}
                  aria-hidden={!active}
                  className="absolute inset-0"
                  style={{
                    opacity: active ? 1 : 0,
                    transform: active
                      ? "translateY(0)"
                      : leaving
                        ? "translateY(-22px)"
                        : "translateY(22px)",
                    transition: instant
                      ? "none"
                      : `opacity 900ms ${EASE} ${active ? 450 : 0}ms, transform 900ms ${EASE} ${active ? 450 : 0}ms`,
                    pointerEvents: active ? "auto" : "none",
                  }}
                >
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#2563eb]">
                    0{i + 1} / 0{n}
                  </p>
                  <h3 className="mt-3 text-2xl font-bold font-heading tracking-tight text-[#0b1437] md:text-4xl">
                    {s.word}
                  </h3>
                  <p className="mx-auto mt-4 max-w-xs font-body text-md leading-relaxed tracking-tighter text-[#4a5578] md:mx-0 md:text-lg">
                    {s.text}
                  </p>
                </div>
              );
            })}
          </div>

          <div
            className="mt-6 flex items-center justify-center gap-2 md:justify-start"
            role="tablist"
          >
            {STEPS.map((s, i) => (
              <button
                key={s.key}
                type="button"
                role="tab"
                aria-selected={step === i}
                aria-label={s.word}
                onClick={() => started && setStep(i)}
                className="h-2 rounded-full"
                style={{
                  width: step === i ? 36 : 8,
                  background: step === i ? "#0b1437" : "#b9c4e0",
                  transition: "width 600ms, background 600ms",
                }}
              />
            ))}
          </div>
        </div>

        {/* ── phone ── */}
        <div
          className="order-1 mx-auto w-full max-w-[220px] md:order-2 md:mx-0 md:max-w-[250px]"
          style={{ perspective: 1800 }}
        >
          <div
            className="relative w-full"
            style={{ aspectRatio: "760 / 1581" }}
          >
            {/* ground shadow */}
            <div
              aria-hidden
              className="absolute left-1/2 -translate-x-1/2"
              style={{
                bottom: "-4%",
                width: "70%",
                height: "5%",
                background:
                  "radial-gradient(closest-side, rgba(11,20,55,.28), transparent)",
                opacity: flipped ? 1 : 0.35,
                transition: instant ? "none" : `opacity ${FLIP_MS}ms ${EASE}`,
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                transformStyle: "preserve-3d",
                transform: flipped
                  ? "translateX(0) rotateY(0deg) rotateX(0deg) rotateZ(0deg) scale(1)"
                  : "translateX(-85vw) rotateY(540deg) rotateX(6deg) rotateZ(-5deg) scale(.85)",
                transition: instant ? "none" : `transform ${FLIP_MS}ms ${EASE}`,
              }}
            >
              {/* thickness */}
              {Array.from({ length: THICKNESS }).map((_, k) => (
                <div
                  key={k}
                  aria-hidden
                  className="absolute inset-0"
                  style={{
                    transform: `translateZ(${(k - (THICKNESS - 1) / 2) * 1.6}px)`,
                    borderRadius: "13% / 6.3%",
                    background: "#1c3a97",
                  }}
                />
              ))}

              {/* back */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/story/phone-back.webp"
                alt=""
                draggable={false}
                className="absolute inset-0 h-full w-full select-none"
                style={{
                  transform: `rotateY(180deg) translateZ(${THICKNESS * 0.8 + 1}px)`,
                  backfaceVisibility: "hidden",
                }}
              />

              {/* front: slides behind frame */}
              <div
                className="absolute inset-0"
                style={{
                  transform: `translateZ(${THICKNESS * 0.8 + 1}px)`,
                  backfaceVisibility: "hidden",
                }}
              >
                <div
                  className="absolute overflow-hidden"
                  style={{
                    ...SCREEN,
                    borderRadius: "9% / 4.2%",
                    background: "#fff",
                  }}
                >
                  {STEPS.map((s, i) => {
                    const off = (i - step + n) % n;
                    const x = off === 0 ? 0 : off === 1 ? 100 : -100;
                    // the slide wrapping from far-left to far-right must not animate
                    const jump = off === 1 && started;
                    return (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={s.key}
                        src={s.slide}
                        alt={s.alt}
                        draggable={false}
                        className="absolute inset-0 h-full w-full select-none"
                        style={{
                          transform: `translateX(${x}%)`,
                          transition:
                            instant || jump || !started ? "none" : tr(SLIDE_MS),
                        }}
                      />
                    );
                  })}
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/story/phone-front.webp"
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full select-none"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

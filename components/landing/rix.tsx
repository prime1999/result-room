"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import rix from "@/public/images/landing/rix.png";
import rixicon from "@/public/icons/rix.png";

const features = [
  {
    title: "Discover your goal",
    text: "Not sure what to focus on? Rix looks at your interests, skills and priorities and helps you find the one goal that matters most.",
  },
  {
    title: "Plan your goal",
    text: "Rix builds a clear plan with milestones and daily steps. You review it and approve it before you start.",
  },
  {
    title: "Break it into small steps",
    text: "Big goals become small daily tasks you can finish.",
  },
  {
    title: "Review your tasks",
    text: "Send your proof. Rix checks it against the task and tells you how to do better.",
  },
  {
    title: "Chat about your goal",
    text: "Stuck? Ask Rix. Get answers and advice based on your goal and your progress.",
  },
  {
    title: "Find resources",
    text: "Get courses, tools and learning materials that fit your goal.",
  },
  {
    title: "Find opportunities",
    text: "Get jobs, scholarships, grants and competitions that match what you’re working on.",
  },
  {
    title: "Track your progress",
    text: "See what you’ve done and what still needs your attention.",
  },
] as const;

const glassBase =
  "border border-white/80 bg-white/60 backdrop-blur-xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_12px_32px_-12px_rgba(30,64,175,0.22)]";

export default function RixFeatures({ roomButton }: { roomButton: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(root);

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: {
          trigger: root.current,
          start: "top 75%",
          once: true,
        },
      });

      // 1. Ambient aura blooms softly
      tl.from("[data-aura]", {
        scale: 0.7,
        autoAlpha: 0,
        duration: 1.0,
        ease: "power2.out",
      })
        // 2. Rix enters cleanly with slight blur-to-sharp
        .from(
          "[data-rix]",
          {
            y: 44,
            scale: 0.96,
            autoAlpha: 0,
            filter: "blur(6px)",
            duration: 0.85,
            clearProps: "transform,opacity,filter",
          },
          "-=0.75",
        )
        // 3. Left & right cards fan outward from behind Rix
        .from(
          '[data-card="left"]',
          {
            x: 64,
            y: 18,
            scale: 0.84,
            rotate: 4,
            autoAlpha: 0,
            duration: 0.75,
            ease: "back.out(1.15)",
            stagger: { amount: 0.28, from: "start" },
            clearProps: "transform,opacity",
          },
          "-=0.45",
        )
        .from(
          '[data-card="right"]',
          {
            x: -64,
            y: 18,
            scale: 0.84,
            rotate: -4,
            autoAlpha: 0,
            duration: 0.75,
            ease: "back.out(1.15)",
            stagger: { amount: 0.28, from: "start" },
            clearProps: "transform,opacity",
          },
          "<",
        )
        // 4. Mobile detail card rises into place
        .from(
          "[data-detail]",
          {
            y: 24,
            autoAlpha: 0,
            duration: 0.6,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
          "-=0.35",
        );

      // Gentle idle float for Rix after entrance
      gsap.to("[data-rix-float]", {
        y: -10,
        duration: 3.4,
        delay: 0.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    });

    return () => mm.revert();
  }, []);

  // Subtle transition on mobile when a user taps a new card
  useEffect(() => {
    if (!detailRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.fromTo(
      detailRef.current,
      { y: 6, autoAlpha: 0.6 },
      {
        y: 0,
        autoAlpha: 1,
        duration: 0.28,
        ease: "power2.out",
        overwrite: "auto",
      },
    );
  }, [active]);

  const column = (side: "left" | "right") => {
    const offset = side === "left" ? 0 : 4;

    return (
      <ul
        className={`absolute top-[16%] bottom-[22%] z-10 flex w-[38%] flex-col justify-between lg:static lg:w-auto lg:justify-center lg:gap-4 ${
          side === "left" ? "left-0 lg:order-1" : "right-0 lg:order-3"
        }`}
      >
        {features.slice(offset, offset + 4).map(({ title, text }, i) => {
          const index = offset + i;
          const selected = active === index;
          const num = String(index + 1).padStart(2, "0");

          const curve =
            i === 1 || i === 2
              ? side === "left"
                ? "lg:-translate-x-5"
                : "lg:translate-x-5"
              : "";

          return (
            <li key={title} className={curve}>
              <div data-card={side}>
                <button
                  type="button"
                  onClick={() => setActive(index)}
                  onMouseEnter={() => setActive(index)}
                  aria-pressed={selected}
                  className={`group relative flex w-full items-start gap-2 rounded-2xl p-2.5 text-left transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 lg:gap-3 lg:rounded-3xl lg:p-5 ${glassBase} ${
                    selected
                      ? "bg-white/85 ring-2 ring-blue-500/70 shadow-[inset_0_1px_0_rgba(255,255,255,1),0_18px_38px_-14px_rgba(37,99,235,0.32)]"
                      : "hover:bg-white/75 hover:-translate-y-0.5"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold tracking-tight transition-colors duration-300 lg:h-7 lg:w-7 lg:text-xs ${
                      selected
                        ? "bg-blue-600 text-white shadow-sm shadow-blue-600/30"
                        : "bg-blue-100/90 text-blue-700 group-hover:bg-blue-200"
                    }`}
                  >
                    {num}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-semibold leading-tight text-slate-900 lg:text-[15px] lg:leading-snug">
                      {title}
                    </span>
                    <span className="mt-1 hidden text-xs leading-relaxed text-slate-600 lg:block lg:text-[13px]">
                      {text}
                    </span>
                  </span>
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <section
      ref={root}
      className="relative overflow-hidden px-4 py-8 lg:px-8 lg:py-20"
    >
      <div
        data-aura
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-blue-300/30 via-sky-200/40 to-cyan-200/30 blur-3xl lg:h-[620px] lg:w-[620px]"
      />
      <div className="flex flex-col items-center justify-center text-center mb-8">
        {" "}
        <h1 className="text-3xl font-bold font-heading mb-2 tracking-tight text-secondary-blue md:text-4xl">
          Meet{" "}
          <span className="font-deep">
            {" "}
            <Image
              src={rixicon}
              alt="Rix Logo"
              width={100}
              height={100}
              className="inline-block"
            />
          </span>{" "}
          <br />
        </h1>
        <h6 className="font-heading text-lg text-gray-800">
          Your personal progress buddy.
        </h6>
      </div>

      <div className="relative mx-auto max-w-md lg:grid lg:max-w-7xl lg:grid-cols-[1fr_minmax(260px,360px)_1fr] lg:items-center lg:gap-10">
        {/* Rix behind the cards on mobile, centered column on desktop */}
        <div
          data-rix
          className="flex h-[min(86svh,640px)] justify-center lg:order-2 lg:h-auto"
        >
          <div data-rix-float className="relative h-full lg:h-[520px]">
            <Image
              src={rix}
              alt="Rix, your goal assistant"
              width={4000}
              height={7315}
              sizes="(min-width: 1024px) 360px, 85vw"
              loading="eager"
              className="h-full w-auto max-w-full object-contain drop-shadow-[0_24px_40px_rgba(30,64,175,0.18)] lg:w-full"
            />
          </div>
        </div>

        {column("left")}
        {column("right")}

        {/* Mobile only: detail card overlapping the bottom of Rix */}
        <div
          data-detail
          aria-live="polite"
          className={`absolute inset-x-0 bottom-0 z-10 rounded-2xl p-4 lg:hidden ${glassBase} bg-white/85`}
        >
          <div ref={detailRef}>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 items-center rounded-full bg-blue-600 px-2 text-[10px] font-bold text-white">
                {String(active + 1).padStart(2, "0")}
              </span>
              <p className="text-sm font-semibold text-slate-900">
                {features[active].title}
              </p>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {features[active].text}
            </p>
          </div>
        </div>
      </div>
      <p className="w-11/12 md:w-9/12 lg:w-8/12 mx-auto text-center mt-8 font-heading font-bold text-md text-gray-800">
        Rix helps you do the work.
        <br /> It doesn’t do the work for you. You still have to show up.
      </p>
      <div className="flex justify-center mt-8">{roomButton}</div>
    </section>
  );
}

"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Image from "next/image";
import gsap from "gsap";

type Slide = {
  title: string;
  tag: string;
  icon: string; // SVG path
  headline: string;
  body: string[];
  points?: string[];
  pointsLabel?: string;
  footer?: string[];
  logo?: string;
};

const slides: Slide[] = [
  {
    title: "Leaderboard",
    tag: "Ranking",
    icon: "M4 20V11h4v9M10 20V4h4v16M16 20v-6h4v6",
    headline: "See where you stand. Climb.",
    body: [
      "Everyone in the room is on one board. The more consistent you are, the higher you go. You always know where you stand, and so does everyone else. Nobody wants to be last, and when someone is just above you, you push harder.",
    ],
    points: [
      "Show up and keep your streak to climb the ranks.",
      "Earn extra points from the 5AM Club.",
      "Top performers unlock exclusive rewards.",
    ],
  },
  {
    title: "The 5AM Club",
    tag: "Optional",
    icon: "M12 3v5M5 11l2 2M19 11l-2 2M2 18h20M7 18a5 5 0 0 1 10 0",
    headline: "Win the morning. Win the day.",
    body: [
      "People who wake up early tend to do their tasks early, and the rest of their day goes better. The 5AM Club helps you build that habit. It is your choice. You don’t have to join to be in Result Room.",
    ],
    pointsLabel: "How it works:",
    points: [
      "Join when Rix builds your plan, or on any day during the 90 days. If you say yes, Rix creates a wake-up routine for you.",
      "Waking up early is a habit, and habits take time. So the club runs on streaks. You show up day after day until it sticks.",
      "Every time you show up, you earn extra points on the leaderboard.",
      "You can join any time, but you can’t leave any time. Once you’re in, you stay until the next exit window (days 15, 30, 45, 60 and 75). You get a notification before each window, so you can choose to stay or leave.",
      "There is no extra payment and no extra fine. If you join and don’t show up, you lose leaderboard points instead.",
    ],
    footer: [
      "So the choice is yours. Join and show up, and you finish with more points than people who didn’t join. Join and don’t show up, and you finish with fewer.",
    ],
  },
  {
    title: "Accountability partner",
    tag: "Pairing",
    icon: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 14a6 6 0 0 1 3 6",
    headline: "You’re not doing this alone.",
    body: [
      "You get paired with another participant. They check on you, and you check on them. It’s much harder to quit when someone is counting on you.",
    ],
  },
  {
    title: "Personal dashboard",
    tag: "Overview",
    icon: "M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z",
    headline: "Always know what to do next.",
    body: [
      "Open Result Room and see everything in one place: your goal, today’s tasks, milestones, deadlines and overall progress. No guessing. No confusion.",
    ],
  },
  {
    title: "Google Calendar and Tasks",
    tag: "Sync",
    icon: "M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4",
    headline: "Your tasks, where you already look.",
    body: [
      "Connect your Google Calendar and Google Tasks. Plan your day and manage your tasks inside Result Room, without jumping between apps.",
    ],
  },
  {
    title: "Opportunities",
    tag: "ROUTE",
    logo: "/images/landing/tag-route.png",
    icon: "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4M8 17h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8",
    headline: "Your next opportunity is closer than you think.",
    body: [
      "Discover jobs and grants, understand what they require, and prepare for opportunities that align with your goals.",
    ],
    footer: [
      "Result Room brings accountability to your daily progress. ROUTE helps connect that progress to real-world opportunities.",
    ],
  },
];

// Frosted surface: see-through fill, bright rim, inner highlight and blur
const surface =
  "border border-white/90 bg-gradient-to-br from-white/55 via-white/20 to-white/35 backdrop-blur-lg backdrop-saturate-200 shadow-[inset_0_1px_1px_white,inset_0_-10px_24px_rgba(255,255,255,0.35),0_18px_36px_-14px_rgba(2,80,180,0.45)]";

// Blue colour that sits under the glass and shows through it
function Glow({ round }: { round: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div
        className={`absolute inset-1 bg-gradient-to-br from-sky-300 via-blue-200 to-cyan-100 ${round}`}
      />
      <div className="absolute -right-3 -top-4 h-20 w-20 rounded-full bg-blue-500/80 blur-sm" />
      <div className="absolute -bottom-4 -left-3 h-16 w-16 rounded-full bg-cyan-300 blur-sm" />
    </div>
  );
}

function Header({ slide }: { slide: Slide }) {
  return (
    <span className="flex items-center justify-between gap-3">
      <span className="flex min-w-0 items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky-100 text-blue-900">
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d={slide.icon} />
          </svg>
        </span>
        <span className="text-base font-medium leading-tight text-slate-900 sm:text-lg">
          {slide.title}
        </span>
      </span>
      {slide.logo ? (
        <span className="relative h-7 w-20 shrink-0">
          <Image
            src={slide.logo}
            alt="ROUTE"
            fill
            sizes="80px"
            className="object-contain object-right"
          />
        </span>
      ) : (
        <span className="shrink-0 text-xs text-slate-500">{slide.tag}</span>
      )}
    </span>
  );
}

export default function ResultRoomSlider({
  roomButton,
}: {
  roomButton: ReactNode;
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const timer = useRef<gsap.core.Tween | null>(null);
  const lastHeight = useRef(0);
  const touchX = useRef(0);

  const count = slides.length;
  const prev = (active - 1 + count) % count;
  const next = (active + 1) % count;
  const slide = slides[active];

  const go = (index: number) => {
    lastHeight.current = card.current?.offsetHeight ?? 0;
    setActive(index);
  };

  // Expand the new card and start its reading timer
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const el = card.current!;
      if (lastHeight.current) {
        gsap.fromTo(
          el,
          { height: lastHeight.current },
          {
            height: el.offsetHeight,
            duration: 0.55,
            ease: "power3.inOut",
            clearProps: "height",
          },
        );
        gsap.from("[data-reveal]", {
          y: 14,
          autoAlpha: 0,
          duration: 0.45,
          stagger: 0.06,
          delay: 0.2,
        });
      }
      // Longer slides stay on screen longer
      const s = slides[active];
      const words = [...s.body, ...(s.points ?? []), ...(s.footer ?? [])]
        .join(" ")
        .split(" ").length;
      timer.current = gsap.fromTo(
        bar.current,
        { width: "0%" },
        {
          width: "100%",
          ease: "none",
          duration: Math.max(7, words / 3.5),
          onComplete: () => go((active + 1) % count),
        },
      );
    }, card);

    return () => {
      timer.current = null;
      ctx.revert();
    };
  }, [active, count]);

  useEffect(() => {
    timer.current?.paused(paused || hover);
  }, [paused, hover, active]);

  const pill = (index: number) => (
    <div className="relative isolate mx-auto w-[88%]">
      <Glow round="rounded-full" />
      <button
        type="button"
        onClick={() => go(index)}
        className={`block w-full rounded-full py-2 pl-2 pr-5 text-left transition hover:-translate-y-0.5 ${surface}`}
      >
        <Header slide={slides[index]} />
      </button>
    </div>
  );

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Result Room features"
      className="px-4 py-16"
    >
      <div className="mx-auto max-w-xl space-y-4">
        {pill(prev)}

        <div className="relative isolate">
          <Glow round="rounded-3xl" />
          <div
            ref={card}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
            onPointerLeave={() => setHover(false)}
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - touchX.current;
              if (Math.abs(dx) > 50) go(dx < 0 ? next : prev);
            }}
            className={`overflow-hidden rounded-3xl ${surface}`}
          >
            <div className="p-5 sm:p-6">
              <Header slide={slide} />

              <h3
                data-reveal
                className="mt-5 text-2xl font-semibold leading-snug text-blue-950"
              >
                {slide.headline}
              </h3>
              {slide.body.map((t) => (
                <p
                  data-reveal
                  key={t}
                  className="mt-3 text-sm leading-relaxed text-slate-700 sm:text-base"
                >
                  {t}
                </p>
              ))}

              {slide.pointsLabel && (
                <p
                  data-reveal
                  className="mt-4 text-sm font-semibold text-slate-900"
                >
                  {slide.pointsLabel}
                </p>
              )}
              {slide.points && (
                <ul className="mt-3 space-y-2">
                  {slide.points.map((t) => (
                    <li
                      data-reveal
                      key={t}
                      className="flex gap-3 text-sm leading-relaxed text-slate-700"
                    >
                      <span
                        aria-hidden
                        className="mt-2 h-1.5 w-4 shrink-0 rounded-full bg-blue-500"
                      />
                      {t}
                    </li>
                  ))}
                </ul>
              )}

              {slide.footer?.map((t) => (
                <p
                  data-reveal
                  key={t}
                  className="mt-4 rounded-2xl bg-sky-100/80 p-3 text-sm font-medium leading-relaxed text-blue-950"
                >
                  {t}
                </p>
              ))}

              {/* 3D tube: sunken track with a raised, glossy fill */}
              <div
                aria-hidden
                className="mt-6 h-5 rounded-full border-b border-white bg-gradient-to-b from-slate-400/60 via-slate-200 to-white p-[3px] shadow-[inset_0_3px_6px_rgba(15,40,90,0.35)]"
              >
                <div
                  ref={bar}
                  className="relative h-full w-0 rounded-full bg-gradient-to-b from-sky-300 via-blue-500 to-blue-800 shadow-[0_4px_8px_rgba(37,99,235,0.55),inset_0_-2px_3px_rgba(0,20,80,0.45)]"
                >
                  <span className="absolute inset-x-1 top-[2px] h-[35%] rounded-full bg-gradient-to-b from-white/90 to-white/10" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {pill(next)}

        <div className="flex items-center justify-center gap-4 pt-2 text-sm font-medium text-blue-950">
          <button
            type="button"
            onClick={() => go(prev)}
            aria-label="Previous slide"
            className={`h-10 w-10 rounded-full ${surface}`}
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            className={`h-10 w-20 rounded-full ${surface}`}
          >
            {paused ? "Play" : "Pause"}
          </button>
          <span className="tabular-nums">
            {active + 1} / {count}
          </span>
          <button
            type="button"
            onClick={() => go(next)}
            aria-label="Next slide"
            className={`h-10 w-10 rounded-full ${surface}`}
          >
            →
          </button>
        </div>
      </div>
      <div className="flex justify-center pt-6">{roomButton}</div>
    </section>
  );
}

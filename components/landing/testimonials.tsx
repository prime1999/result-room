"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";

/**
 * Testimonials: a depth carousel. The centre card is large and flat, the cards on
 * either side tilt back and fade. It moves on by itself, slowly, and loops forever:
 * after the last card the first one comes round again. Autoplay pauses while the
 * pointer is over it, while it has focus, while dragging, while a chat is open, when
 * the tab is hidden or the section is off screen, and there is a pause button.
 * Drag, swipe, use the arrows or the keyboard; click the centre card to read the chat.
 *
 * Order is the order of ITEMS. Images live in /public/images/testimonials:
 *   t{n}-s.webp (card, 640px) and t{n}-l.webp (reading view, 1200px).
 * Everything is inline-styled, so it doesn't depend on your Tailwind setup.
 */

const ITEMS: { n: number; w: number; h: number; caption: string }[] = [
  {
    n: 1,
    w: 592,
    h: 1080,
    caption: "I've started seeing changes in the way I sew clothes",
  },
  { n: 2, w: 1184, h: 1600, caption: "A new industrial sewing machine" },
  {
    n: 3,
    w: 1439,
    h: 1412,
    caption: "I see a reason to keep pushing and keep showing up",
  },
  {
    n: 4,
    w: 1366,
    h: 2576,
    caption: "Now that I can see how much I can do, I can't back down again",
  },
  { n: 5, w: 1439, h: 2045, caption: "A lot has changed about me" },
  { n: 6, w: 1439, h: 1647, caption: "I am 85% close to achieving my goals" },
  {
    n: 7,
    w: 1274,
    h: 2576,
    caption: "They decided to buy an industrial sewing machine for me",
  },
  {
    n: 8,
    w: 1201,
    h: 2576,
    caption: "The system has made quitting not an option",
  },
];

const NAVY = "#0b1a4a";
const SLATE = "#5b6785";
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** how long each testimonial stays in the centre before the carousel moves on */
const AUTOPLAY_MS = 5500;
/** how long one slide takes: slow and soft */
const SLIDE_MS = 1500;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function Arrow({
  dir,
  onClick,
  disabled,
}: {
  dir: "l" | "r";
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "l" ? "Previous testimonial" : "Next testimonial"}
      style={{
        width: 44,
        height: 44,
        borderRadius: 999,
        border: "1px solid rgba(255,255,255,.9)",
        background: "rgba(255,255,255,.65)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        boxShadow: "0 8px 20px -10px rgba(20,40,110,.35)",
        color: NAVY,
        display: "grid",
        placeItems: "center",
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.35 : 1,
        transition: "opacity .2s, transform .2s",
      }}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={dir === "l" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
      </svg>
    </button>
  );
}

function Lightbox({ index, onClose }: { index: number; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const item = ITEMS[index];
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Testimonial"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(8,12,32,.78)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        overflowY: "auto",
        display: "flex",
        justifyContent: "center",
        padding: "56px 16px 40px",
      }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        style={{
          position: "fixed",
          top: 14,
          right: 14,
          width: 42,
          height: 42,
          borderRadius: 999,
          border: "1px solid rgba(255,255,255,.35)",
          background: "rgba(255,255,255,.16)",
          color: "#fff",
          display: "grid",
          placeItems: "center",
          cursor: "pointer",
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        >
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/images/testimonials/t${item.n}-l.webp`}
        alt={item.caption}
        width={item.w}
        height={item.h}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(92vw, 560px)",
          height: "auto",
          alignSelf: "flex-start",
          borderRadius: 22,
          boxShadow: "0 30px 80px -20px rgba(0,0,0,.6)",
        }}
      />
    </div>,
    document.body,
  );
}

export function Testimonials() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [stageW, setStageW] = useState(1000);
  const [shown, setShown] = useState(false); // entrance played
  const [settled, setSettled] = useState(false); // entrance finished: drop the stagger
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [reduced, setReduced] = useState(false);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const prevBase = useRef<number[]>([]);
  const down = useRef<{
    x: number;
    id: number;
    hit: number | null;
    moved: boolean;
  } | null>(null);
  const n = ITEMS.length;

  const cardW = clamp(Math.round(stageW * 0.62), 200, 280);
  const cardH = Math.round(cardW * 1.8);
  const step = Math.round(cardW * (stageW < 560 ? 0.78 : 1.02));

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStageW(el.clientWidth));
    ro.observe(el);
    setStageW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // play the entrance once, when the section comes into view
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setInView(e.isIntersecting);
        if (e.isIntersecting) setShown(true);
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setSettled(true), 1400);
    return () => clearTimeout(t);
  }, [shown]);

  // the carousel loops: going past the last card brings the first one back round
  const go = useCallback((i: number) => setActive(((i % n) + n) % n), [n]);
  /** signed distance of card i from the centre, taking the shortest way round */
  const rel = (i: number) => {
    let d = (((i - active) % n) + n) % n;
    if (d > n / 2) d -= n;
    return d;
  };

  // slow auto-advance. Paused while the person is hovering, focused, dragging or
  // reading, while the tab is hidden or the section is off screen. Any manual move
  // restarts the wait, because the timer is keyed on `active`.
  useEffect(() => {
    if (
      reduced ||
      userPaused ||
      !shown ||
      !inView ||
      hovered ||
      focused ||
      dragging ||
      open !== null
    )
      return;
    const t = setTimeout(() => {
      if (!document.hidden) setActive((a) => (a + 1) % n);
    }, AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [
    active,
    reduced,
    userPaused,
    shown,
    inView,
    hovered,
    focused,
    dragging,
    open,
    n,
  ]);

  const onDown = (e: React.PointerEvent) => {
    const hit = (e.target as HTMLElement).closest("[data-i]");
    down.current = {
      x: e.clientX,
      id: e.pointerId,
      hit: hit ? Number(hit.getAttribute("data-i")) : null,
      moved: false,
    };
    setDragging(true);
    stage.current?.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = down.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 6) d.moved = true;
    setDrag(dx);
  };
  const onUp = () => {
    const d = down.current;
    down.current = null;
    setDragging(false);
    if (!d) return;
    const dx = drag;
    setDrag(0);
    if (d.moved) {
      if (dx < -step * 0.22) go(active + 1);
      else if (dx > step * 0.22) go(active - 1);
    } else if (d.hit != null) {
      if (d.hit === active) setOpen(active);
      else go(d.hit);
    }
  };

  useEffect(() => {
    prevBase.current = ITEMS.map((_, i) => rel(i));
  });

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") go(active + 1);
    else if (e.key === "ArrowLeft") go(active - 1);
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen(active);
    }
  };

  const card = (i: number): CSSProperties => {
    const base = rel(i);
    const f = base + drag / step; // position relative to the centre, in card steps
    // a card wrapping from one end to the other jumps without sliding across the stage
    const wrapped = Math.abs(base - (prevBase.current[i] ?? base)) > n / 2;
    const a = Math.abs(f);
    const opacity =
      a <= 1
        ? 1 - 0.2 * a
        : a <= 2
          ? 0.8 - 0.4 * (a - 1)
          : Math.max(0, 0.4 - 0.4 * (a - 2));
    const hidden = !shown;
    const transform = hidden
      ? "translate3d(0,36px,-240px) scale(.82)"
      : `translate3d(${f * step}px,0,${-Math.min(a, 3) * 90}px) rotateY(${clamp(f * 26, -42, 42)}deg) scale(${1 - 0.06 * Math.min(a, 3)})`;
    const animate = !reduced && !dragging && !wrapped;
    return {
      position: "absolute",
      left: "50%",
      top: 24,
      marginLeft: -cardW / 2,
      width: cardW,
      height: cardH + 96,
      transform,
      opacity: hidden ? 0 : opacity,
      zIndex: 100 - Math.round(a * 10),
      transitionProperty: animate ? "transform, opacity" : "none",
      transitionDuration: `${SLIDE_MS}ms, ${Math.round(SLIDE_MS * 0.7)}ms`,
      transitionTimingFunction: `${EASE}, ease`,
      transitionDelay: animate && !settled ? `${Math.abs(base) * 90}ms` : "0ms",
      pointerEvents: a > 2.4 ? "none" : "auto",
      cursor: dragging ? "grabbing" : "pointer",
      willChange: "transform, opacity",
    };
  };

  return (
    <section
      ref={root}
      aria-label="Testimonials"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      style={{
        position: "relative",
        overflow: "hidden",
        padding: "72px 0 64px",
      }}
    >
      <div style={{ textAlign: "center", padding: "0 20px" }}>
        <p
          style={{
            margin: 0,
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: "#3b5bdb",
          }}
        >
          Testimonials
        </p>
        <h2
          className="font-heading tracking-tighter"
          style={{
            margin: "10px 0 0",
            fontSize: "clamp(30px,5vw,48px)",
            lineHeight: 1.08,
            letterSpacing: "-.03em",
            fontWeight: 600,
            color: NAVY,
          }}
        >
          Straight from the room.
        </h2>
        <p
          style={{
            margin: "12px auto 0",
            maxWidth: 440,
            fontSize: 16,
            color: SLATE,
          }}
        >
          Real messages from people in the Result Room.
        </p>
      </div>

      <div
        ref={stage}
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label="Testimonial screenshots"
        onKeyDown={onKey}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        style={{
          position: "relative",
          height: cardH + 140,
          marginTop: 12,
          perspective: 1500,
          perspectiveOrigin: "50% 40%",
          touchAction: "pan-y",
          userSelect: "none",
          WebkitUserSelect: "none",
          outline: "none",
        }}
      >
        {ITEMS.map((it, i) => {
          const near = Math.abs(rel(i)) <= 2;
          const isActive = i === active;
          return (
            <div key={it.n} data-i={i} style={card(i)} aria-hidden={!isActive}>
              <div
                style={{
                  position: "relative",
                  width: cardW,
                  height: cardH,
                  borderRadius: 26,
                  overflow: "hidden",
                  background: "#1d2024",
                  boxShadow:
                    "0 0 0 1px rgba(255,255,255,.75), 0 34px 60px -26px rgba(25,45,110,.5), 0 8px 18px -10px rgba(25,45,110,.25)",
                }}
              >
                {near && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/images/testimonials/t${it.n}-s.webp`}
                    alt=""
                    aria-hidden
                    draggable={false}
                    style={{
                      position: "absolute",
                      inset: -24,
                      width: "calc(100% + 48px)",
                      height: "calc(100% + 48px)",
                      objectFit: "cover",
                      filter: "blur(22px) brightness(.5) saturate(1.2)",
                    }}
                  />
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/images/testimonials/t${it.n}-s.webp`}
                  alt={isActive ? it.caption : ""}
                  width={it.w}
                  height={it.h}
                  draggable={false}
                  loading={near ? "eager" : "lazy"}
                  decoding="async"
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                  }}
                />
                {/* glass edge */}
                <span
                  aria-hidden
                  style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: 26,
                    boxShadow: "inset 0 0 0 1px rgba(255,255,255,.18)",
                    background:
                      "linear-gradient(115deg, rgba(255,255,255,.16) 0%, rgba(255,255,255,0) 32%)",
                    pointerEvents: "none",
                  }}
                />
                <span
                  aria-hidden
                  style={{
                    position: "absolute",
                    left: "50%",
                    bottom: 14,
                    transform: "translateX(-50%)",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "7px 13px",
                    borderRadius: 999,
                    background: "rgba(255,255,255,.82)",
                    backdropFilter: "blur(8px)",
                    WebkitBackdropFilter: "blur(8px)",
                    color: NAVY,
                    fontSize: 12,
                    fontWeight: 600,
                    opacity: isActive && !dragging ? 1 : 0,
                    transition: "opacity .4s",
                    whiteSpace: "nowrap",
                  }}
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m21 21-4.3-4.3M11 8v6M8 11h6" />
                  </svg>
                  Tap to read
                </span>
              </div>
              <p
                style={{
                  margin: "18px auto 0",
                  width: "92%",
                  textAlign: "center",
                  fontSize: 15,
                  lineHeight: 1.35,
                  fontWeight: 600,
                  color: NAVY,
                  opacity: isActive ? 1 : 0.55,
                  transition: "opacity .5s",
                }}
              >
                {it.caption}
              </p>
            </div>
          );
        })}
      </div>

      <p
        aria-live="off"
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          overflow: "hidden",
          clip: "rect(0 0 0 0)",
        }}
      >
        {`Testimonial ${active + 1} of ${n}: ${ITEMS[active].caption}`}
      </p>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
          marginTop: 4,
        }}
      >
        <Arrow dir="l" onClick={() => go(active - 1)} disabled={false} />
        <div
          style={{ display: "flex", alignItems: "center", gap: 8 }}
          role="tablist"
          aria-label="Choose a testimonial"
        >
          {ITEMS.map((it, i) => (
            <button
              key={it.n}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Testimonial ${i + 1}`}
              onClick={() => go(i)}
              style={{
                width: i === active ? 26 : 8,
                height: 8,
                borderRadius: 999,
                border: 0,
                padding: 0,
                cursor: "pointer",
                background: i === active ? NAVY : "rgba(11,26,74,.22)",
                transition: "width .45s " + EASE + ", background .3s",
              }}
            />
          ))}
        </div>
        <Arrow dir="r" onClick={() => go(active + 1)} disabled={false} />
        {!reduced && (
          <button
            type="button"
            onClick={() => setUserPaused((v) => !v)}
            aria-label={
              userPaused
                ? "Play automatic scrolling"
                : "Pause automatic scrolling"
            }
            aria-pressed={userPaused}
            style={{
              width: 44,
              height: 44,
              marginLeft: 4,
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,.9)",
              background: "rgba(255,255,255,.65)",
              backdropFilter: "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
              boxShadow: "0 8px 20px -10px rgba(20,40,110,.35)",
              color: NAVY,
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              {userPaused ? (
                <path d="M8 5v14l11-7z" />
              ) : (
                <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
              )}
            </svg>
          </button>
        )}
      </div>

      {open !== null && <Lightbox index={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

export default Testimonials;

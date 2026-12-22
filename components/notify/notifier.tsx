"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import {
  ChevronDown,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleX,
  Info,
  Loader2,
  X,
} from "lucide-react";
import { notifyStore, type NotifyItem, type NotifyVariant } from "@/lib/notify";
import { cn } from "@/lib/utils";

/** Pill = the resting "island"; the card grows out of it and shrinks back into it. */
const PILL = { width: 120, height: 34, radius: 999, bg: "#0a0a0a" };
const CARD = { radius: 26, bg: "#0e0f12" };
/** Dark theme: the card is frosted glass (translucent + backdrop blur); light theme keeps the solid card. */
const cardBg = () =>
  typeof document !== "undefined" && document.documentElement.classList.contains("dark")
    ? "rgba(16, 18, 26, 0.58)"
    : CARD.bg;

const VARIANTS: Record<NotifyVariant, { color: string; Icon: typeof Info; live: "polite" | "assertive" }> = {
  success: { color: "#3ddc97", Icon: CircleCheck, live: "polite" },
  error: { color: "#ff6369", Icon: CircleX, live: "assertive" },
  warning: { color: "#ffb224", Icon: CircleAlert, live: "assertive" },
  info: { color: "#6b95ff", Icon: Info, live: "polite" },
  loading: { color: "#6b95ff", Icon: Loader2, live: "polite" },
};

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Toast({
  item,
  onGone,
  handles,
}: {
  item: NotifyItem;
  onGone: (id: string) => void;
  /** lets notify.dismiss() and Escape reach this alert's animated close */
  handles: Map<string, () => void>;
}) {
  const { color, Icon, live } = VARIANTS[item.variant];
  const timed = item.duration > 0;
  const collapsible = !!item.description || !!item.action;

  const outer = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const timer = useRef<gsap.core.Tween | null>(null);
  const phase = useRef<"enter" | "idle" | "exit">("enter");

  const [entered, setEntered] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [stopped, setStopped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [left, setLeft] = useState(Math.ceil(item.duration / 1000));

  // phones get a smaller, tighter card so it doesn't cover the screen
  const compact = typeof window !== "undefined" && window.innerWidth < 640;
  const radius = compact ? 20 : CARD.radius;
  const width =
    typeof window === "undefined"
      ? 380
      : compact
        ? Math.min(320, window.innerWidth - 24)
        : Math.min(380, window.innerWidth - 24);

  /* ---- exit: content fades, card melts back into the pill, then the slot closes ---- */
  const close = useCallback(() => {
    const o = outer.current, c = card.current, i = inner.current;
    if (!o || !c || !i || phase.current === "exit") return;
    phase.current = "exit";
    timer.current?.kill();
    gsap.killTweensOf([c, i]);

    if (reducedMotion()) {
      gsap.to(o, { opacity: 0, duration: 0.15, onComplete: () => onGone(item.id) });
      return;
    }
    gsap
      .timeline({ onComplete: () => onGone(item.id) })
      .to(i, { opacity: 0, duration: 0.16, ease: "power1.in" })
      .to(c, {
        width: PILL.width,
        height: PILL.height,
        borderRadius: PILL.radius,
        backgroundColor: PILL.bg,
        duration: 0.5,
        ease: "power3.inOut",
      })
      .to(o, { y: -24, scale: 0.6, opacity: 0, duration: 0.28, ease: "power2.in" }, "-=0.05")
      .set(o, { height: o.offsetHeight })
      .to(o, { height: 0, marginBottom: 0, duration: 0.22, ease: "power2.out" });
  }, [item.id, onGone]);

  useEffect(() => {
    handles.set(item.id, close);
    return () => {
      handles.delete(item.id);
    };
  }, [handles, item.id, close]);

  /* ---- enter: a black pill drops in, then stretches open into the card ---- */
  useLayoutEffect(() => {
    const o = outer.current, c = card.current, i = inner.current;
    if (!o || !c || !i) return;
    const h = i.offsetHeight;

    if (reducedMotion()) {
      gsap.set(c, { width, height: h, borderRadius: radius, backgroundColor: cardBg() });
      gsap.set(i, { opacity: 1 });
      gsap.fromTo(o, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      phase.current = "idle";
      setEntered(true);
      return;
    }

    gsap.set(c, {
      width: PILL.width,
      height: PILL.height,
      borderRadius: PILL.radius,
      backgroundColor: PILL.bg,
    });
    gsap.set(i, { opacity: 0 });
    const tl = gsap
      .timeline({
        onComplete: () => {
          phase.current = "idle";
          setEntered(true);
        },
      })
      .fromTo(
        o,
        { y: -28, scale: 0.55, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.4, ease: "back.out(1.8)" },
      )
      .to(
        c,
        {
          width,
          height: h,
          borderRadius: radius,
          backgroundColor: cardBg(),
          duration: 0.7,
          ease: "back.out(1.25)",
        },
        "+=0.04",
      )
      .to(i, { opacity: 1, duration: 0.28, ease: "power1.out" }, "-=0.35");
    return () => {
      tl.kill();
    };
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---- keep the card height in step with its content (expand, collapse, update) ---- */
  useEffect(() => {
    const c = card.current, i = inner.current;
    if (!c || !i || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (phase.current !== "idle") return;
      gsap.to(c, {
        height: i.offsetHeight,
        duration: reducedMotion() ? 0 : 0.45,
        ease: "power3.inOut",
        overwrite: "auto",
      });
    });
    ro.observe(i);
    return () => ro.disconnect();
  }, []);

  /* ---- auto-close countdown (progress bar fills, seconds count down) ---- */
  useEffect(() => {
    if (!entered || !timed) return;
    const state = { p: 0 };
    const total = item.duration / 1000;
    setLeft(Math.ceil(total));
    const tween = gsap.to(state, {
      p: 1,
      duration: total,
      ease: "none",
      onUpdate: () => {
        if (bar.current) bar.current.style.transform = `scaleX(${state.p})`;
        setLeft(Math.max(0, Math.ceil(total * (1 - state.p))));
      },
      onComplete: close,
    });
    timer.current = tween;
    return () => {
      tween.kill();
    };
  }, [entered, timed, item.duration, item.variant, close]);

  // pause while hovered (mouse) or when the user clicked "stop"
  useEffect(() => {
    timer.current?.paused(stopped || hovered);
  }, [stopped, hovered]);

  return (
    <div ref={outer} className={cn("pointer-events-auto", compact ? "mb-2" : "mb-3")} style={{ opacity: 0 }}>
      <div
        ref={card}
        role={live === "assertive" ? "alert" : "status"}
        aria-live={live}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        className="relative overflow-hidden ring-1 ring-white/10 dark:ring-white/20 dark:backdrop-blur-2xl dark:backdrop-saturate-150 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.55),0_2px_10px_rgba(0,0,0,0.3)]"
        style={{
          width: PILL.width,
          height: PILL.height,
          borderRadius: PILL.radius,
          backgroundColor: PILL.bg,
        }}
      >
        {/* fixed-width content so its height can be measured before the card has grown */}
        <div ref={inner} style={{ width, opacity: 0 }} className="text-white">
          <div
            className={cn(
              compact ? "px-3.5 pt-3.5" : "px-5 pt-5",
              timed ? (compact ? "pb-3" : "pb-4") : compact ? "pb-3.5" : "pb-5",
            )}
          >
            <div className={cn("flex items-center", compact ? "gap-2.5" : "gap-3")}>
              <Icon
                aria-hidden="true"
                className={cn(
                  "shrink-0",
                  compact ? "h-5 w-5" : "h-7 w-7",
                  item.variant === "loading" && "animate-spin",
                )}
                style={{ color }}
                strokeWidth={2}
              />
              <p
                className={cn(
                  "min-w-0 flex-1 font-semibold leading-snug",
                  compact ? "text-[14px]" : "text-[16px]",
                )}
              >
                {item.title}
              </p>
              {collapsible && (
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  aria-expanded={expanded}
                  aria-label={expanded ? "Collapse" : "Expand"}
                  className="rounded-full p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
                >
                  {expanded ? <ChevronUp size={compact ? 16 : 20} /> : <ChevronDown size={compact ? 16 : 20} />}
                </button>
              )}
              {item.dismissible && (
                <button
                  type="button"
                  onClick={close}
                  aria-label="Dismiss"
                  className="rounded-full p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
                >
                  <X size={compact ? 16 : 20} />
                </button>
              )}
            </div>

            {collapsible && expanded && (
              <div className={compact ? "pl-[30px]" : "pl-10"}>
                {item.description && (
                  <div
                    className={cn(
                      "text-slate-400",
                      compact
                        ? "mt-1 line-clamp-3 text-[12.5px] leading-snug"
                        : "mt-2 text-[14px] leading-relaxed",
                    )}
                  >
                    {item.description}
                  </div>
                )}
                {item.action && (
                  <button
                    type="button"
                    onClick={() => {
                      item.action?.onClick?.();
                      close();
                    }}
                    className={cn(
                      "border border-white/15 bg-white/[0.06] font-medium text-white transition hover:bg-white/10 active:scale-[0.98]",
                      compact
                        ? "mt-2.5 rounded-lg px-3 py-1.5 text-[12.5px]"
                        : "mt-4 rounded-xl px-4 py-2 text-[14px]",
                    )}
                  >
                    {item.action.label}
                  </button>
                )}
              </div>
            )}
          </div>

          {timed && (
            <button
              type="button"
              onClick={() => setStopped((s) => !s)}
              className={cn(
                "relative block w-full bg-white/[0.05] text-left text-slate-400",
                compact ? "px-3.5 pb-2 pt-1.5 text-[11px]" : "px-5 pb-4 pt-3 text-[13px]",
              )}
            >
              {stopped ? (
                <>
                  Auto-close stopped.{" "}
                  <b className="font-semibold text-white">{compact ? "Tap" : "Click"} to resume.</b>
                </>
              ) : compact ? (
                <>
                  Closing in <b className="font-bold tabular-nums text-slate-200">{left}s</b>.{" "}
                  <b className="font-semibold text-white">Tap to stop.</b>
                </>
              ) : (
                <>
                  This message will close in{" "}
                  <b className="font-bold tabular-nums text-slate-200">{left}</b>{" "}
                  {left === 1 ? "second" : "seconds"}.{" "}
                  <b className="font-semibold text-white">Click to stop.</b>
                </>
              )}
              <span
                ref={bar}
                aria-hidden="true"
                className={cn("absolute bottom-0 left-0 w-full origin-left", compact ? "h-[3px]" : "h-1")}
                style={{ backgroundColor: color, transform: "scaleX(0)" }}
              />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Mount once (app/providers.tsx). Renders alerts at the top centre, in a
 * portal so no transformed ancestor can displace them.
 */
export function Notifier() {
  const items = useSyncExternalStore(
    notifyStore.subscribe,
    notifyStore.getSnapshot,
    notifyStore.getServerSnapshot,
  );
  const [mounted, setMounted] = useState(false);
  const handles = useRef(new Map<string, () => void>());

  useEffect(() => setMounted(true), []);

  // notify.dismiss(id?) and the Escape key both close alerts through their own exit animation
  useEffect(() => {
    const onDismiss = (e: Event) => {
      const id = (e as CustomEvent<string | null>).detail;
      if (id) handles.current.get(id)?.();
      else handles.current.forEach((fn) => fn());
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const last = items[items.length - 1];
      if (last?.dismissible) handles.current.get(last.id)?.();
    };
    window.addEventListener("rr:notify-dismiss", onDismiss);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("rr:notify-dismiss", onDismiss);
      window.removeEventListener("keydown", onKey);
    };
  }, [items]);

  if (!mounted) return null;

  return createPortal(
    <div
      role="region"
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex flex-col items-center px-3"
      style={{ paddingTop: "max(8px, env(safe-area-inset-top))" }}
    >
      {items.map((item) => (
        <Toast
          key={item.id}
          item={item}
          handles={handles.current}
          onGone={notifyStore.remove}
        />
      ))}
    </div>,
    document.body,
  );
}

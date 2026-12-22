"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { LOGO } from "@/components/brand/logo-data";

// ---- the scene: a fixed 2000 x 2100 canvas, scaled to whatever width the component is given
const SW = 2000;
const SH = 2100;

type Pt = [number, number];
// corners of the tilted screens, in canvas pixels: top-left, top-right, bottom-right, bottom-left
const SCREEN_QUAD: Pt[] = [
  [111.7, 282.5],
  [863.5, 170.8],
  [1442.2, 1847.1],
  [676.4, 1960.3],
];
// the floating screen: the phone screen's plane, a little bigger and moved toward the viewer
const CARD_QUAD: Pt[] = [
  [498.6, 233.4],
  [1288, 116.1],
  [1895.7, 1876.2],
  [1091.6, 1995.1],
];

// design size of a phone screen, in CSS px. Both screens are laid out inside it.
const BW = 396;
const BH = 860;
const STATUS = 46; // status bar height

/** Solves the 8 numbers that map the BW x BH design box onto any four-cornered shape (perspective included). */
function boxTransform(quad: Pt[], grow = 0): CSSProperties {
  const cx = quad.reduce((a, p) => a + p[0], 0) / 4;
  const cy = quad.reduce((a, p) => a + p[1], 0) / 4;
  const dst = quad.map(([x, y]) => {
    const d = Math.hypot(x - cx, y - cy) || 1;
    return [x + ((x - cx) / d) * grow, y + ((y - cy) / d) * grow] as Pt; // push the corners out a little
  });
  const src: Pt[] = [
    [0, 0],
    [BW, 0],
    [BW, BH],
    [0, BH],
  ];
  const A: number[][] = [];
  src.forEach(([x, y], i) => {
    const [X, Y] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -X * x, -X * y, X]);
    A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y, Y]);
  });
  // Gaussian elimination
  for (let c = 0; c < 8; c++) {
    let m = c;
    for (let r = c + 1; r < 8; r++)
      if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r;
    [A[c], A[m]] = [A[m], A[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k];
    }
  }
  const h = A.map((row, i) => row[8] / row[i]); // h11 h12 h13 h21 h22 h23 h31 h32
  return {
    width: BW,
    height: BH,
    transformOrigin: "0 0",
    transform: `matrix3d(${h[0]},${h[3]},0,${h[6]},${h[1]},${h[4]},0,${h[7]},0,0,1,0,${h[2]},${h[5]},0,1)`,
  };
}

/** One screenshot placed in a phone-shaped box: status bar on top, the picture, then the picture's own edge colour continued. */
function Screen({
  src,
  w,
  h,
  splitAt,
  island,
  radius,
  edge,
}: {
  src: string;
  /** natural size of the screenshot */
  w: number;
  h: number;
  /** row to cut the picture at, so the lower part sits at the bottom of the phone (the middle is stretched) */
  splitAt?: number;
  island?: boolean;
  radius: number;
  /**
   * colours (left, middle, right) of the picture's row at the cut (or of its last row when there is no cut),
   * used to fill the empty space so it joins the picture without a seam
   */
  edge: [string, string, string];
}) {
  const k = BW / w;
  const ph = h * k;
  const room = BH - STATUS;
  // empty space between/below the pictures: the picture's own edge colours (left, middle, right) blended smoothly
  const fillWith = (c: [string, string, string], height: number): ReactNode => (
    <div
      style={{
        height: height + 1,
        marginTop: -1,
        background: `linear-gradient(90deg, ${c[0]} 0%, ${c[1]} 50%, ${c[2]} 100%)`,
      }}
    />
  );
  const slice = (from: number, to: number): ReactNode => (
    <div
      style={{
        height: (to - from) * k,
        backgroundImage: `url(${src})`,
        backgroundSize: `${BW}px ${ph}px`,
        backgroundPosition: `0 ${-from * k}px`,
      }}
    />
  );

  let body: ReactNode;
  if (splitAt && ph < room) {
    body = (
      <>
        {slice(0, splitAt)}
        {fillWith(edge, room - ph)}
        {slice(splitAt, h)}
      </>
    );
  } else {
    body = (
      <>
        {slice(0, h)}
        {ph < room && fillWith(edge, room - ph)}
      </>
    );
  }

  return (
    <div
      style={{
        position: "relative",
        width: BW,
        height: BH,
        overflow: "hidden",
        borderRadius: radius,
        background: "#fff",
        fontFamily:
          "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <div style={{ height: STATUS, background: "#fff", position: "relative" }}>
        <span
          style={{
            position: "absolute",
            left: 30,
            top: 14,
            fontSize: 16,
            fontWeight: 600,
            color: "#0b1220",
          }}
        >
          12:45
        </span>
        {island && (
          <span
            style={{
              position: "absolute",
              left: BW / 2 - 56,
              top: 9,
              width: 112,
              height: 31,
              borderRadius: 16,
              background: "#05060a",
            }}
          />
        )}
        <svg
          style={{ position: "absolute", right: 24, top: 16 }}
          width="66"
          height="14"
          viewBox="0 0 66 14"
          fill="#0b1220"
        >
          <rect x="0" y="9" width="3" height="5" rx="1" />
          <rect x="5" y="6" width="3" height="8" rx="1" />
          <rect x="10" y="3" width="3" height="11" rx="1" />
          <rect x="15" y="0" width="3" height="14" rx="1" />
          <path
            d="M30 3.2c2.6 0 5 1 6.800 2.700l-1.400 1.400A7.500 7.500 0 0 0 30 5.200c-2 0-3.900.8-5.400 2.100l-1.400-1.400A10.400 10.400 0 0 1 30 3.200Zm0 4a6.300 6.300 0 0 1 4.200 1.600l-1.500 1.500a4.200 4.200 0 0 0-5.400 0l-1.500-1.500A6.300 6.300 0 0 1 30 7.200Zm0 4a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400Z"
            transform="translate(0 -2) scale(1 .9)"
          />
          <rect
            x="42"
            y="1"
            width="21"
            height="12"
            rx="3.500"
            fill="none"
            stroke="#0b1220"
            strokeOpacity=".5"
          />
          <rect x="44" y="3" width="17" height="8" rx="2" />
          <rect x="64" y="5" width="2" height="4" rx="1" fillOpacity=".5" />
        </svg>
      </div>
      {body}
    </div>
  );
}

/* ---------- the iPhone home screen shown before the app opens ---------- */

function Tile({
  bg,
  children,
  size = 62,
}: {
  bg: string;
  children?: ReactNode;
  size?: number;
}) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.225,
        background: bg,
        display: "grid",
        placeItems: "center",
        overflow: "hidden",
        boxShadow: "0 2px 6px rgba(0,20,80,.28)",
      }}
    >
      {children}
    </div>
  );
}

const g = {
  width: 34,
  height: 34,
  viewBox: "0 0 34 34",
  fill: "none",
  stroke: "#fff",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const ICONS: Record<string, ReactNode> = {
  Messages: (
    <Tile bg="linear-gradient(#5be36f,#16b43a)">
      <svg {...g} fill="#fff" stroke="none">
        <path d="M17 5C9.800 5 4 9.700 4 15.500c0 3 1.500 5.700 4 7.600-.3 2-1.200 3.600-2.400 4.800 2.800-.3 5-1.300 6.600-2.600 1.500.4 3 .6 4.800.6 7.200 0 13-4.700 13-10.400S24.200 5 17 5Z" />
      </svg>
    </Tile>
  ),
  Calendar: (
    <Tile bg="#fff">
      <div style={{ textAlign: "center", lineHeight: 1 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: "#ef3a3a" }}>
          MON
        </div>
        <div style={{ fontSize: 30, fontWeight: 300, color: "#111" }}>21</div>
      </div>
    </Tile>
  ),
  Photos: (
    <Tile bg="#fff">
      <svg width="40" height="40" viewBox="0 0 40 40">
        {[
          ["#ffb300", 20, 11],
          ["#ff5a5f", 29, 20],
          ["#7c4dff", 20, 29],
          ["#00c2ff", 11, 20],
        ].map(([c, x, y]) => (
          <circle
            key={String(c)}
            cx={x as number}
            cy={y as number}
            r="8.500"
            fill={c as string}
            fillOpacity=".85"
          />
        ))}
      </svg>
    </Tile>
  ),
  Camera: (
    <Tile bg="linear-gradient(#d4d8de,#8f959f)">
      <svg {...g} stroke="#222">
        <rect x="4" y="9" width="26" height="18" rx="4" />
        <circle cx="17" cy="18" r="5" />
      </svg>
    </Tile>
  ),
  Maps: (
    <Tile bg="linear-gradient(#7de39a,#33a4f0)">
      <svg {...g}>
        <path d="M6 27 14 9l8 14 6-12" />
        <circle cx="14" cy="9" r="2.500" fill="#fff" />
      </svg>
    </Tile>
  ),
  Clock: (
    <Tile bg="#0d0d10">
      <svg {...g}>
        <circle cx="17" cy="17" r="12" />
        <path d="M17 9v8l5 3" />
      </svg>
    </Tile>
  ),
  Notes: (
    <Tile bg="linear-gradient(#ffe45c 0 26%,#fffdf0 26%)">
      <svg {...g} stroke="#d9c25a" strokeWidth="1.800">
        <path d="M8 17h18M8 22h18M8 27h12" />
      </svg>
    </Tile>
  ),
  Music: (
    <Tile bg="linear-gradient(#ff6a7d,#e8143c)">
      <svg {...g} fill="#fff">
        <path d="M13 24V9l12-3v15" />
        <circle cx="10.500" cy="24.500" r="3.500" />
        <circle cx="22.500" cy="21.500" r="3.500" />
      </svg>
    </Tile>
  ),
  Wallet: (
    <Tile bg="#111">
      <svg width="38" height="30" viewBox="0 0 38 30">
        <rect y="2" width="38" height="8" rx="3" fill="#ff7a45" />
        <rect y="8" width="38" height="8" rx="3" fill="#ffc933" />
        <rect y="14" width="38" height="8" rx="3" fill="#3ec96a" />
        <rect y="18" width="38" height="10" rx="4" fill="#4aa8ff" />
      </svg>
    </Tile>
  ),
  Settings: (
    <Tile bg="linear-gradient(#b9bec7,#7b818c)">
      <svg {...g}>
        <circle cx="17" cy="17" r="5" />
        <circle cx="17" cy="17" r="11" strokeDasharray="4 3.400" />
      </svg>
    </Tile>
  ),
  Files: (
    <Tile bg="linear-gradient(#58b8ff,#1c6ff0)">
      <svg {...g} fill="#fff" stroke="none">
        <path d="M5 11a3 3 0 0 1 3-3h6l3 3h9a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V11Z" />
      </svg>
    </Tile>
  ),
  Weather: (
    <Tile bg="linear-gradient(#4fb4ff,#2a6fe0)">
      <svg {...g} fill="#ffd54a" stroke="#ffd54a">
        <circle cx="17" cy="17" r="6" />
        <path d="M17 3v3M17 28v3M3 17h3M28 17h3M7 7l2 2M25 25l2 2M27 7l-2 2M9 25l-2 2" />
      </svg>
    </Tile>
  ),
  Phone: (
    <Tile bg="linear-gradient(#5be36f,#16b43a)">
      <svg {...g} fill="#fff" stroke="none">
        <path d="M9 5c-2 1-4 3-3 7 2 8 9 15 17 17 4 1 6-1 7-3l-6-4-3 2c-3-1-7-5-8-8l2-3-4-6Z" />
      </svg>
    </Tile>
  ),
  Browser: (
    <Tile bg="linear-gradient(#58b8ff,#1c6ff0)">
      <svg {...g}>
        <circle cx="17" cy="17" r="12" />
        <path d="m12 22 3-7 7-3-3 7-7 3Z" fill="#fff" />
      </svg>
    </Tile>
  ),
  Mail: (
    <Tile bg="linear-gradient(#58b8ff,#1c6ff0)">
      <svg {...g}>
        <rect x="4" y="8" width="26" height="18" rx="3" />
        <path d="m5 10 12 9 12-9" />
      </svg>
    </Tile>
  ),
};

const GRID = [
  ["Messages", "Calendar", "Photos", "Camera"],
  ["Result Room", "Maps", "Clock", "Notes"],
  ["Music", "Wallet", "Files", "Settings"],
];
const DOCK = ["Phone", "Browser", "Mail", "Weather"];

function HomeScreen({ iconRef }: { iconRef: React.Ref<HTMLDivElement> }) {
  const label: CSSProperties = {
    marginTop: 5,
    fontSize: 11,
    color: "#0b2a5b",
    textAlign: "center",
    textShadow: "0 1px 2px rgba(255,255,255,.6)",
    whiteSpace: "nowrap",
  };
  const icon = (name: string) =>
    name === "Result Room" ? (
      <div ref={iconRef}>
        <Tile bg="#fff">
          <svg width="42" height="38" viewBox={`0 0 ${LOGO.W} ${LOGO.H}`}>
            <path d={LOGO.E} fill="#07017b" />
          </svg>
        </Tile>
      </div>
    ) : (
      ICONS[name]
    );
  return (
    <div
      style={{
        position: "relative",
        width: BW,
        height: BH,
        overflow: "hidden",
        borderRadius: 50,
        // no background of its own: the wallpaper in the phone picture shows through
        fontFamily:
          "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 30,
          top: 14,
          fontSize: 16,
          fontWeight: 600,
          color: "#0b2a5b",
        }}
      >
        12:45
      </div>
      <span
        style={{
          position: "absolute",
          left: BW / 2 - 56,
          top: 9,
          width: 112,
          height: 31,
          borderRadius: 16,
          background: "#05060a",
        }}
      />
      <svg
        style={{ position: "absolute", right: 24, top: 16 }}
        width="66"
        height="14"
        viewBox="0 0 66 14"
        fill="#0b2a5b"
      >
        <rect x="0" y="9" width="3" height="5" rx="1" />
        <rect x="5" y="6" width="3" height="8" rx="1" />
        <rect x="10" y="3" width="3" height="11" rx="1" />
        <rect x="15" y="0" width="3" height="14" rx="1" />
        <rect
          x="42"
          y="1"
          width="21"
          height="12"
          rx="3.500"
          fill="none"
          stroke="#0b2a5b"
          strokeOpacity=".6"
        />
        <rect x="44" y="3" width="17" height="8" rx="2" />
        <rect x="64" y="5" width="2" height="4" rx="1" fillOpacity=".6" />
      </svg>

      {/* two widgets */}
      <div
        style={{
          position: "absolute",
          left: 24,
          right: 24,
          top: 62,
          display: "flex",
          gap: 12,
        }}
      >
        <div
          style={{
            flex: 1,
            height: 146,
            borderRadius: 26,
            padding: 16,
            color: "#fff",
            background: "linear-gradient(160deg,#4fb4ff,#2a6fe0)",
            boxShadow: "0 4px 12px rgba(0,20,90,.25)",
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 600 }}>Sunny</div>
          <div
            style={{
              fontSize: 46,
              fontWeight: 300,
              lineHeight: 1.1,
              marginTop: 6,
            }}
          >
            27°
          </div>
          <div style={{ fontSize: 12, opacity: 0.85, marginTop: 28 }}>
            H:31° L:24°
          </div>
        </div>
        <div
          style={{
            flex: 1,
            height: 146,
            borderRadius: 26,
            padding: 16,
            background: "rgba(255,255,255,.92)",
            boxShadow: "0 4px 12px rgba(0,20,90,.25)",
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: "#ef3a3a" }}>
            MONDAY
          </div>
          <div
            style={{
              fontSize: 46,
              fontWeight: 300,
              lineHeight: 1.1,
              color: "#111",
            }}
          >
            21
          </div>
          <div style={{ fontSize: 12, color: "#444", marginTop: 14 }}>
            No more events today
          </div>
        </div>
      </div>

      {/* app grid */}
      <div style={{ position: "absolute", left: 24, right: 24, top: 262 }}>
        {GRID.map((row, r) => (
          <div
            key={r}
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 22,
            }}
          >
            {row.map((name) => (
              <div key={name} style={{ width: 62 }}>
                {icon(name)}
                <div style={label}>{name}</div>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* search pill + page dots */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 640,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            padding: "7px 22px",
            borderRadius: 18,
            background: "rgba(255,255,255,.55)",
            color: "#0b2a5b",
            fontSize: 12,
            fontWeight: 500,
          }}
        >
          Search
        </div>
      </div>

      {/* dock */}
      <div
        style={{
          position: "absolute",
          left: 14,
          right: 14,
          bottom: 14,
          height: 92,
          borderRadius: 34,
          background: "rgba(255,255,255,.5)",
          display: "flex",
          justifyContent: "space-around",
          alignItems: "center",
          padding: "0 12px",
        }}
      >
        {DOCK.map((name) => (
          <div key={name}>{ICONS[name]}</div>
        ))}
      </div>
    </div>
  );
}

const OUT = "cubic-bezier(0.22, 1, 0.36, 1)"; // fast start, long soft landing
const SETTLE = "cubic-bezier(0.34, 1.35, 0.64, 1)"; // lands with a small bounce

export function PhoneHero({
  className,
  delay = 0,
  float = true,
}: {
  className?: string;
  /** ms to wait before the animation starts */
  delay?: number;
  /** keep a gentle floating motion after landing */
  float?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null); // the phone: body + home screen
  const appIcon = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);

  // keep the scene scaled to the width it is given
  useEffect(() => {
    const el = root.current;
    const sc = scene.current;
    if (!el || !sc) return;
    const fit = () => {
      sc.style.transform = `scale(${el.clientWidth / SW})`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = root.current;
    const layers = [frame.current, screen.current, card.current];
    if (!el || layers.some((l) => !l)) return;
    const [f, s, c] = layers as HTMLElement[];

    const show = () => layers.forEach((l) => l && (l.style.opacity = "1"));
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !el.animate
    ) {
      show();
      return;
    }

    let cancelled = false;
    let token = 0; // bumped on every play and every reset, so an old run can tell it is out of date
    let active = false; // true from the moment the hero comes into view until it leaves again
    const anims: Animation[] = [];

    // back to the starting pose: phone and screens hidden, ready to play again
    const reset = () => {
      token++;
      anims.splice(0).forEach((a) => a.cancel());
      layers.forEach((l) => {
        if (!l) return;
        l.style.opacity = "0";
        l.style.transform = "";
        l.style.filter = "";
      });
    };

    const play = () => {
      if (cancelled) return;
      const mine = ++token;
      const run = (
        target: HTMLElement,
        from: Keyframe,
        to: Keyframe,
        duration: number,
        start: number,
        easing: string,
      ) => {
        const a = target.animate([from, to], {
          duration,
          delay: delay + start,
          easing,
          fill: "both",
        });
        anims.push(a);
        return a;
      };
      show(); // the animations start from opacity 0, so nothing flashes

      // 1. the phone
      run(
        f,
        { opacity: 0, transform: "translateY(70px) scale(0.94) rotate(-2deg)" },
        { opacity: 1, transform: "translateY(0) scale(1) rotate(0)" },
        1000,
        0,
        OUT,
      );
      // 2. the Result Room app is tapped...
      const icon = appIcon.current;
      if (icon) {
        run(
          icon,
          { transform: "scale(1)", filter: "brightness(1)" },
          { transform: "scale(0.86)", filter: "brightness(0.85)" },
          260,
          1150,
          "ease-in-out",
        );
      }
      // ...and its screen lands on the phone, coming out from the side the phone faces
      run(
        s,
        {
          opacity: 0,
          transform: "translate(13%, -3%) scale(1.14)",
          filter: "blur(10px) brightness(1.15)",
        },
        {
          opacity: 1,
          transform: "translateY(0) scale(1)",
          filter: "blur(0) brightness(1)",
        },
        1000,
        1400,
        OUT,
      );
      // 3. the floating screen comes from the same side, closer to the viewer, and lands on top
      const landed = run(
        c,
        {
          opacity: 0,
          transform: "translate(22%, -4%) scale(1.22)",
          filter: "blur(12px)",
        },
        {
          opacity: 1,
          transform: "translate(0, 0) scale(1) rotate(0)",
          filter: "blur(0)",
        },
        1100,
        1850,
        SETTLE,
      );

      landed.finished
        .then(() => {
          if (cancelled || mine !== token) return;
          // freeze the end state as plain styles, then let the float take over
          anims.splice(0).forEach((a) => {
            if (
              (a.effect as KeyframeEffect | null)?.target !== appIcon.current
            ) {
              try {
                a.commitStyles();
              } catch {}
            }
            a.cancel();
          });
          s.style.filter = c.style.filter = ""; // no leftover blur(0) effects
          if (!float) return;
          const bob = (target: HTMLElement, px: number, ms: number) =>
            anims.push(
              target.animate(
                [
                  { transform: "translateY(0)" },
                  { transform: `translateY(${px}px)` },
                ],
                {
                  duration: ms,
                  direction: "alternate",
                  iterations: Infinity,
                  easing: "ease-in-out",
                },
              ),
            );
          bob(c, -10, 3200);
          bob(f, 6, 3800);
          bob(s, 6, 3800); // the screen moves with the phone
        })
        .catch(() => {});
    };

    // Plays every time the hero scrolls into view, and resets when it has fully left,
    // so scrolling back to it plays the animation again.
    let io: IntersectionObserver | null = null;
    (frame.current!.querySelector("img") as HTMLImageElement)
      .decode()
      .catch(() => null)
      .then(() => {
        if (cancelled) return;
        io = new IntersectionObserver(
          (entries) => {
            const e = entries[entries.length - 1];
            if (!active && e.isIntersecting && e.intersectionRatio >= 0.25) {
              active = true;
              play();
            } else if (active && !e.isIntersecting) {
              active = false;
              reset();
            }
          },
          { threshold: [0, 0.25] },
        );
        io.observe(el);
      });

    return () => {
      cancelled = true;
      io?.disconnect();
      anims.forEach((a) => a.cancel());
    };
  }, [delay, float]);

  const fill: CSSProperties = {
    position: "absolute",
    left: 0,
    top: 0,
    width: SW,
    height: SH,
    opacity: 0,
    willChange: "transform",
  };
  return (
    <div
      ref={root}
      className={cn("relative", className)}
      style={{ aspectRatio: `${SW} / ${SH}` }}
      role="img"
      aria-label="The Result Room app on a phone, with the landing and sign-up screens"
    >
      <div
        ref={scene}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: SW,
          height: SH,
          transformOrigin: "0 0",
        }}
      >
        {/* the phone, showing its home screen */}
        <div ref={frame} style={fill}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/landing/phone-frame.webp"
            alt=""
            width={SW}
            height={SH}
            draggable={false}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: SW,
              height: SH,
              userSelect: "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              ...boxTransform(SCREEN_QUAD),
            }}
          >
            <HomeScreen iconRef={appIcon} />
          </div>
        </div>

        {/* the sign-up screen, on the phone */}
        <div ref={screen} style={fill}>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              ...boxTransform(SCREEN_QUAD, 5),
            }}
          >
            <Screen
              src="/images/landing/screen-signup.webp"
              w={648}
              h={798}
              island
              radius={50}
              edge={[
                "rgb(168,212,255)",
                "rgb(160,208,255)",
                "rgb(169,212,255)",
              ]}
            />
          </div>
        </div>

        {/* the landing screen, floating in front */}
        <div ref={card} style={fill}>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              ...boxTransform(CARD_QUAD),
            }}
          >
            <div
              style={{
                width: BW,
                height: BH,
                borderRadius: 28,
                boxShadow:
                  "-3px 4px 0 -1px #a9c8ff, 0 0 0 1px rgba(147,185,255,.7), -18px 40px 60px -18px rgba(40,90,200,.45)",
              }}
            >
              <Screen
                src="/images/landing/screen-landing.webp"
                w={792}
                h={934}
                splitAt={552}
                radius={28}
                edge={[
                  "rgb(217,236,255)",
                  "rgb(227,241,255)",
                  "rgb(217,237,255)",
                ]}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

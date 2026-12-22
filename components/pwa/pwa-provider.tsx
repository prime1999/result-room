"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { Download, MoreVertical, Share, Smartphone, X } from "lucide-react";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type PwaState = {
  canInstall: boolean;
  isIos: boolean;
  installed: boolean;
  knownInstalled: boolean;
  install: () => Promise<void>;
};

const PwaContext = createContext<PwaState>({
  canInstall: false,
  isIos: false,
  installed: false,
  knownInstalled: false,
  install: async () => {},
});

const INSTALLED_KEY = "rr-app-installed";
const SESSION_KEY = "rr-install-dismissed";

const setInstalledFlag = (on: boolean) => {
  try {
    if (on) localStorage.setItem(INSTALLED_KEY, "1");
    else localStorage.removeItem(INSTALLED_KEY);
  } catch {}
};

const readInstalledFlag = () => {
  try {
    return localStorage.getItem(INSTALLED_KEY) === "1";
  } catch {
    return false;
  }
};

const readDismissed = () => {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
};

export const usePwa = () => useContext(PwaContext);

function PwaRouteAwareBanner({
  children,
}: {
  children: (isLandingPage: boolean) => ReactNode;
}) {
  const pathname = usePathname();
  return children(pathname === "/");
}

function isRunningAsInstalledApp() {
  if (typeof window === "undefined") return false;

  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  return standalone;
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(true);
  const [knownInstalled, setKnownInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [visible, setVisible] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    const standalone = isRunningAsInstalledApp();

    // Installed PWA: never show the install modal.
    if (standalone) {
      setInstalled(true);
      setInstalledFlag(true);
      setKnownInstalled(true);
      setDismissed(true);
      setVisible(false);
      return;
    }

    setInstalled(false);
    setKnownInstalled(readInstalledFlag());
    setDismissed(readDismissed());

    const ua = navigator.userAgent;

    setIsIos(
      /iphone|ipad|ipod/i.test(ua) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
    );

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();

      setDeferred(e as InstallEvent);

      // Browser is offering installation again.
      setInstalledFlag(false);
      setKnownInstalled(false);
    };

    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
      setInstalledFlag(true);
      setKnownInstalled(true);
      setVisible(false);
      setDismissed(true);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Only show in a normal browser, never inside the installed PWA.
  const show = !installed && !dismissed;

  useEffect(() => {
    if (!show) {
      setVisible(false);
      return;
    }

    const timer = setTimeout(() => setVisible(true), 900);

    return () => clearTimeout(timer);
  }, [show]);

  const install = useCallback(async () => {
    if (!deferred) return;

    await deferred.prompt();
    await deferred.userChoice.catch(() => null);

    setDeferred(null);
  }, [deferred]);

  const onInstallClick = useCallback(async () => {
    if (deferred) {
      await install();
    } else {
      setShowSteps(true);
    }
  }, [deferred, install]);

  const dismiss = useCallback(() => {
    setVisible(false);

    setTimeout(() => {
      setDismissed(true);
    }, 350);

    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {}
  }, []);

  const value = useMemo<PwaState>(
    () => ({
      canInstall: !!deferred,
      isIos,
      installed,
      knownInstalled,
      install,
    }),
    [deferred, isIos, installed, knownInstalled, install],
  );

  return (
    <PwaContext.Provider value={value}>
      {children}

      <Suspense fallback={null}>
        <PwaRouteAwareBanner>
          {(isLandingPage) => {
            const landingText = isLandingPage ? "!text-slate-900" : "";
            const landingMutedText = isLandingPage ? "!text-slate-600" : "";

            return (
              <>
      {show && !installed && (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-3"
          style={{
            paddingTop: "max(0.75rem, env(safe-area-inset-top))",
          }}
        >
          <div
            role="dialog"
            aria-label="Install Result Room"
            className={[
              "pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-3xl p-4",
              "border border-white/50 bg-white/65 text-slate-900 shadow-[0_20px_50px_-12px_rgba(30,64,175,0.35)]",
              "backdrop-blur-2xl backdrop-saturate-150",
              "dark:border-white/15 dark:bg-white/[0.08] dark:text-white dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.7)]",
              isLandingPage
                ? "!text-slate-900 [&_p]:!text-slate-900 [&_span]:!text-slate-900 [&_b]:!text-slate-900"
                : "",
              "transition-all duration-500 ease-out",
              visible
                ? "translate-y-0 opacity-100"
                : "-translate-y-6 opacity-0",
            ].join(" ")}
          >
            {/* Soft glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#2f6bff]/30 blur-3xl"
            />

            <button
              type="button"
              onClick={dismiss}
              aria-label="Close"
              className={[
                "absolute right-3 top-3 rounded-full p-1 text-slate-500 hover:text-slate-900",
                "dark:text-white/60 dark:hover:text-white",
                landingText,
              ].join(" ")}
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative flex items-start gap-3 pr-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/icon-192.png"
                alt=""
                width={48}
                height={48}
                className="h-12 w-12 shrink-0 rounded-2xl shadow-md ring-1 ring-white/30"
              />

              <div className="min-w-0">
                <p className="text-[15px] font-semibold leading-tight">
                  Get the Result Room app
                </p>

                <p
                  className={[
                    "mt-1 text-[12.5px] leading-snug text-slate-600 dark:text-white/70",
                    landingMutedText,
                  ].join(" ")}
                >
                  Install it for one-tap access, a full-screen experience and
                  faster loading.
                </p>
              </div>
            </div>

            <div className="relative mt-3.5">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onInstallClick}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[#6f9cff] to-[#1a3fc2] text-sm font-semibold text-white shadow-lg shadow-blue-700/25 hover:brightness-110 active:scale-[0.99]"
                >
                  <Download className="h-4 w-4 text-white" />
                  <span className="text-white">Install app</span>
                </button>

                <button
                  type="button"
                  onClick={dismiss}
                  className={[
                    "h-10 rounded-full border border-slate-900/10 bg-white/50 px-4 text-sm font-medium",
                    "dark:border-white/15 dark:bg-white/10",
                    landingText,
                  ].join(" ")}
                >
                  Not now
                </button>
              </div>

              {showSteps && !deferred && (
                <p
                  className={[
                    "mt-2.5 flex items-center gap-2 rounded-2xl border border-slate-900/10 bg-white/50 px-3 py-2.5 text-[12.5px]",
                    "dark:border-white/15 dark:bg-white/10",
                    landingText,
                  ].join(" ")}
                >
                  <Smartphone className="h-4 w-4 shrink-0" />

                  {isIos ? (
                    <span>
                      Tap{" "}
                      <Share className="mx-0.5 inline h-3.5 w-3.5 align-[-2px]" />{" "}
                      <b>Share</b>, then <b>Add to Home Screen</b>.
                    </span>
                  ) : (
                    <span>
                      Open your browser menu{" "}
                      <MoreVertical className="mx-0.5 inline h-3.5 w-3.5 align-[-2px]" />{" "}
                      and choose <b>Install app</b> or <b>Add to Home screen</b>
                      .
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
              </>
            );
          }}
        </PwaRouteAwareBanner>
      </Suspense>
    </PwaContext.Provider>
  );
}

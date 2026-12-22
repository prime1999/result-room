/**
 * notify: fire an alert from anywhere (components, hooks, React Query
 * callbacks, plain functions). The <Notifier /> mounted in app/providers.tsx
 * renders them.
 *
 *   notify.success({ title: "Changes saved" });
 *   notify.error({ title: "Upload failed", description: "File is too large." });
 *   notify.warning({ title: "Heads up", action: { label: "Okay" } });
 *   notify.info("Your session ends in 5 minutes");        // string = title only
 *
 *   const id = notify.loading("Saving...");
 *   notify.update(id, { variant: "success", title: "Saved" });
 *
 * Only `title` is required.
 */
import type { ReactNode } from "react";

export type NotifyVariant = "success" | "error" | "info" | "warning" | "loading";

export interface NotifyAction {
  label: string;
  /** runs before the alert closes */
  onClick?: () => void;
}

export interface NotifyOptions {
  title: string;
  description?: ReactNode;
  variant?: NotifyVariant;
  /** ms before it closes itself. 0 = stays until dismissed. Defaults depend on the variant. */
  duration?: number;
  /** a button shown under the description (e.g. "Okay") */
  action?: NotifyAction;
  /** show the close (x) button. Default true. */
  dismissible?: boolean;
  /** reuse an id to update an existing alert instead of adding another */
  id?: string;
}

export interface NotifyItem {
  id: string;
  title: string;
  description?: ReactNode;
  variant: NotifyVariant;
  duration: number;
  action?: NotifyAction;
  dismissible: boolean;
}

export const DEFAULT_DURATION: Record<NotifyVariant, number> = {
  success: 8000,
  info: 8000,
  warning: 12000,
  error: 12000,
  loading: 0,
};

/** At most this many alerts are visible; the oldest is dropped first. */
const MAX_VISIBLE = 3;

/* ---------------- tiny external store ---------------- */

const EMPTY: NotifyItem[] = [];
let items: NotifyItem[] = EMPTY;
const listeners = new Set<() => void>();
let counter = 0;

const emit = () => listeners.forEach((l) => l());
const commit = (next: NotifyItem[]) => {
  items = next;
  emit();
};

export const notifyStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: () => items,
  getServerSnapshot: () => EMPTY,
  /** called by the host once an alert has finished its exit animation */
  remove(id: string) {
    commit(items.filter((i) => i.id !== id));
  },
};

function show(input: NotifyOptions | string, variant?: NotifyVariant): string {
  const o: NotifyOptions = typeof input === "string" ? { title: input } : input;
  const v = variant ?? o.variant ?? "info";
  const item: NotifyItem = {
    id: o.id ?? `n${++counter}`,
    title: o.title,
    description: o.description,
    variant: v,
    duration: o.duration ?? DEFAULT_DURATION[v],
    action: o.action,
    dismissible: o.dismissible ?? true,
  };

  const same = items.find((i) => i.id === item.id);
  if (same) {
    commit(items.map((i) => (i.id === item.id ? item : i)));
    return item.id;
  }
  // identical alert already on screen (e.g. React StrictMode double effects): don't stack it
  const dup = items.find(
    (i) =>
      i.variant === item.variant &&
      i.title === item.title &&
      typeof i.description === "string" &&
      i.description === item.description,
  );
  if (dup) return dup.id;

  commit([...items, item].slice(-MAX_VISIBLE));
  return item.id;
}

/* ---------------- public api ---------------- */

type Input = NotifyOptions | string;

export const notify = Object.assign(
  (input: NotifyOptions) => show(input),
  {
    success: (input: Input) => show(input, "success"),
    error: (input: Input) => show(input, "error"),
    info: (input: Input) => show(input, "info"),
    warning: (input: Input) => show(input, "warning"),
    loading: (input: Input) => show(input, "loading"),
    /** change an existing alert, e.g. turn a "loading" alert into "success" */
    update(id: string, patch: Partial<NotifyOptions>) {
      const cur = items.find((i) => i.id === id);
      if (!cur) return;
      const variant = patch.variant ?? cur.variant;
      commit(
        items.map((i) =>
          i.id === id
            ? {
                ...i,
                ...patch,
                variant,
                duration:
                  patch.duration ??
                  (patch.variant ? DEFAULT_DURATION[variant] : i.duration),
                dismissible: patch.dismissible ?? i.dismissible,
              }
            : i,
        ),
      );
    },
    /** ask the host to close an alert (it animates out). */
    dismiss(id?: string) {
      window.dispatchEvent(new CustomEvent("rr:notify-dismiss", { detail: id ?? null }));
    },
  },
);

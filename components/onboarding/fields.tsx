"use client";

/**
 * Form controls for onboarding, styled to match components/auth/ui.tsx
 * (same radius, border, focus ring and tokens).
 */
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Camera, ChevronDown, Loader2, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { AVATAR, LIMITS } from "@/lib/onboarding/config";
import { cleanTags } from "@/lib/onboarding/validate";

const control =
  "w-full rounded-xl border bg-auth-sf/90 dark:bg-white/[0.06] text-[14px] text-auth-tx outline-none transition placeholder:text-auth-mu focus:border-auth-pr focus:ring-4 focus:ring-auth-pr/20";

function FieldShell({
  id,
  label,
  error,
  hint,
  right,
  children,
}: {
  id?: string;
  label: string;
  error?: string | null;
  hint?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mb-4">
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-medium text-auth-mu">
          {label}
        </label>
        {right}
      </div>
      {children}
      {error && <p className="mt-1.5 text-xs text-auth-er">{error}</p>}
      {hint && !error && <div className="mt-1.5 text-xs text-auth-mu">{hint}</div>}
    </div>
  );
}

/* ---------- select ---------- */
export function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  icon,
  error,
  hint,
  right,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly { value: string; label: string }[];
  placeholder?: string;
  icon?: ReactNode;
  error?: string | null;
  hint?: ReactNode;
  right?: ReactNode;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} right={right}>
      <div className="relative">
        {icon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-auth-mu"
          >
            {icon}
          </span>
        )}
        <select
          id={id}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          className={cn(
            control,
            "h-10 appearance-none pr-10",
            icon ? "pl-11" : "pl-4",
            error ? "border-auth-er" : "border-auth-bd/15",
            !value && "text-auth-mu",
          )}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value} className="text-auth-tx">
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-auth-mu"
        />
      </div>
    </FieldShell>
  );
}

/* ---------- textarea ---------- */
export function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  rows = 3,
  error,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength: number;
  rows?: number;
  error?: string | null;
  hint?: ReactNode;
}) {
  const id = useId();
  return (
    <FieldShell
      id={id}
      label={label}
      error={error}
      hint={hint}
      right={
        <span className={cn("text-[11px]", value.length > maxLength ? "text-auth-er" : "text-auth-mu")}>
          {value.length}/{maxLength}
        </span>
      }
    >
      <textarea
        id={id}
        value={value}
        rows={rows}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        className={cn(
          control,
          "resize-none px-4 py-2.5 leading-relaxed",
          error ? "border-auth-er" : "border-auth-bd/15",
        )}
      />
    </FieldShell>
  );
}

/* ---------- chips (skills / interests) ---------- */
export function ChipField({
  label,
  values,
  onChange,
  suggestions = [],
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const full = values.length >= LIMITS.tagsMax;

  const add = (raw: string) => {
    const next = cleanTags([...values, raw]);
    if (next.length !== values.length) onChange(next);
    setDraft("");
  };
  const remove = (v: string) => onChange(values.filter((x) => x !== v));

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      if (draft.trim()) add(draft);
    } else if (e.key === "Backspace" && !draft && values.length) {
      remove(values[values.length - 1]);
    }
  };

  const open = suggestions.filter(
    (s) => !values.some((v) => v.toLowerCase() === s.toLowerCase()),
  );

  return (
    <FieldShell
      id={id}
      label={label}
      right={
        <span className="text-[11px] text-auth-mu">
          {values.length}/{LIMITS.tagsMax}
        </span>
      }
    >
      <div
        className={cn(
          control,
          "flex flex-wrap items-center gap-1.5 border-auth-bd/15 p-2 focus-within:border-auth-pr focus-within:ring-4 focus-within:ring-auth-pr/20",
        )}
      >
        {values.map((v) => (
          <span
            key={v}
            className="inline-flex items-center gap-1 rounded-full bg-auth-pr/10 py-1 pl-2.5 pr-1.5 text-[12px] font-medium text-auth-pr"
          >
            {v}
            <button
              type="button"
              onClick={() => remove(v)}
              aria-label={`Remove ${v}`}
              className="rounded-full p-0.5 transition hover:bg-auth-pr/20"
            >
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          disabled={full}
          maxLength={LIMITS.tag.max}
          onChange={(e) => setDraft(e.target.value.replace(",", ""))}
          onKeyDown={onKey}
          onBlur={() => draft.trim() && add(draft)}
          placeholder={full ? "Limit reached" : values.length ? "Add another" : placeholder}
          className="min-w-[90px] flex-1 bg-transparent px-1.5 py-1 text-[14px] outline-none placeholder:text-auth-mu"
        />
      </div>
      {!full && open.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {open.slice(0, 6).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              className="inline-flex items-center gap-1 rounded-full border border-auth-bd/15 bg-auth-sf px-2.5 py-1 text-[12px] text-auth-mu transition hover:border-auth-pr hover:text-auth-pr"
            >
              <Plus size={11} />
              {s}
            </button>
          ))}
        </div>
      )}
    </FieldShell>
  );
}

/* ---------- toggle row ---------- */
export function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div className="min-w-0">
        <p className="text-[14px] font-medium text-auth-tx">{label}</p>
        {hint && <p className="text-xs text-auth-mu">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-auth-pr/20",
          checked ? "bg-auth-pr" : "bg-auth-bd/20",
        )}
      >
        <span
          className={cn(
            "absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
            checked && "translate-x-5",
          )}
        />
      </button>
    </div>
  );
}

/* ---------- segmented choice ---------- */
export function ChoiceGroup({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly { value: string; label: string }[];
}) {
  const id = useId();
  return (
    <div className="mb-4">
      <p id={id} className="mb-1.5 text-sm font-medium text-auth-mu">
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={id} className="grid grid-flow-col auto-cols-fr gap-2">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.value)}
              className={cn(
                "h-10 rounded-xl border text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-auth-pr/20",
                on
                  ? "border-auth-pr bg-auth-pr/10 text-auth-pr"
                  : "border-auth-bd/15 bg-auth-sf/90 dark:bg-white/[0.06] text-auth-mu hover:border-auth-bd/30 hover:text-auth-tx",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- avatar picker ---------- */
export function AvatarPicker({
  currentUrl,
  file,
  removed,
  onPick,
  onRemove,
  busy,
  name,
}: {
  currentUrl: string | null;
  file: File | null;
  removed: boolean;
  onPick: (f: File) => void;
  onRemove: () => void;
  /** true while the photo is uploading */
  busy?: boolean;
  name?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const src = preview ?? (removed ? null : currentUrl);
  const initial = (name?.trim()[0] ?? "").toUpperCase();

  const choose = (f: File | undefined) => {
    if (!f) return;
    if (!(AVATAR.types as readonly string[]).includes(f.type)) {
      setProblem("Use a PNG, JPG or WebP image.");
      return;
    }
    if (f.size > AVATAR.maxBytes) {
      setProblem("Your photo must be smaller than 2 MB.");
      return;
    }
    setProblem(null);
    onPick(f);
  };

  return (
    <div className="mb-5 flex items-center gap-4">
      <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-full border border-auth-bd/10 bg-auth-pr/10 shadow-sm">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="Your profile photo" className="h-full w-full object-cover" />
        ) : (
          <span className="grid h-full w-full place-items-center text-xl font-semibold text-auth-pr">
            {initial || <Camera size={22} />}
          </span>
        )}
        {busy && (
          <span className="absolute inset-0 grid place-items-center bg-auth-sf/70" role="status" aria-label="Uploading photo">
            <Loader2 className="h-5 w-5 animate-spin text-auth-pr" />
          </span>
        )}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-3 text-[13px]">
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className="font-semibold text-auth-pr underline-offset-4 hover:underline disabled:opacity-50"
          >
            {src ? "Change photo" : "Upload photo"}
          </button>
          {src && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setProblem(null);
                onRemove();
              }}
              className="font-medium text-auth-mu underline-offset-4 hover:text-auth-tx hover:underline disabled:opacity-50"
            >
              Remove
            </button>
          )}
        </div>
        <p className={cn("mt-1 text-xs", problem ? "text-auth-er" : "text-auth-mu")}>
          {problem ?? "PNG, JPG or WebP, up to 2 MB. Optional."}
        </p>
        <input
          ref={input}
          type="file"
          accept={AVATAR.accept}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            choose(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

/* ---------- loading skeleton ---------- */
function Bar({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-auth-bd/10", className)} />;
}

/** Placeholder shown while the onboarding data loads. */
export function StepSkeleton({ fields = 3 }: { fields?: number }) {
  return (
    <div role="status" aria-label="Loading your onboarding" className="flex flex-col">
      <Bar className="mx-auto mb-5 h-1.5 w-full rounded-full" />
      <Bar className="mx-auto mb-2 h-7 w-3/4" />
      <Bar className="mx-auto mb-7 h-4 w-2/3" />
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="mb-4">
          <Bar className="mb-2 h-4 w-24" />
          <Bar className="h-10 w-full" />
        </div>
      ))}
      <Bar className="mt-2 h-12 w-full rounded-full" />
      <span className="sr-only">Loading...</span>
    </div>
  );
}

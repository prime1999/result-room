"use client";

import { useMemo, useState } from "react";
import { Clock, Languages } from "lucide-react";
import { ChoiceGroup, SelectField, ToggleRow } from "@/components/onboarding/fields";
import { StepFooter, type StepProps } from "@/components/onboarding/step-footer";
import { useSavePreferencesStep } from "@/Queries/reactQueries/onboarding.queries";
import {
  DEFAULT_LANGUAGE,
  DEFAULT_TIMEZONE,
  LANGUAGES,
  NOTIFICATION_OPTIONS,
  THEMES,
  detectTimeZone,
  getTimeZones,
} from "@/lib/onboarding/config";
import type { NotificationPreferences } from "@/lib/onboarding/types";

export function PreferencesStep({ state, next, onDone, onBack }: StepProps) {
  const prefs = state.preferences;
  const save = useSavePreferencesStep();

  const [timezone, setTimezone] = useState(prefs?.timezone ?? DEFAULT_TIMEZONE);
  const [language, setLanguage] = useState(prefs?.preferred_language ?? DEFAULT_LANGUAGE);
  const [theme, setTheme] = useState(prefs?.theme ?? "system");
  const [notifications, setNotifications] = useState<NotificationPreferences>(() => {
    const saved = prefs?.notification_preferences ?? {};
    const base: NotificationPreferences = { ...saved };
    for (const o of NOTIFICATION_OPTIONS) {
      if (typeof base[o.key] !== "boolean") base[o.key] = o.default;
    }
    return base;
  });

  const detected = useMemo(() => detectTimeZone(), []);
  const zones = useMemo(() => {
    const all = getTimeZones();
    return all.includes(timezone) ? all : [timezone, ...all];
  }, [timezone]);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    save.mutate(
      {
        values: {
          timezone,
          preferred_language: language,
          notification_preferences: notifications,
          theme,
        },
        next,
      },
      { onSuccess: onDone },
    );
  };

  return (
    <form onSubmit={submit}>
      <SelectField
        label="Time zone"
        value={timezone}
        onChange={setTimezone}
        options={zones.map((z) => ({ value: z, label: z.replace(/_/g, " ") }))}
        icon={<Clock size={18} />}
        right={
          detected && detected !== timezone ? (
            <button
              type="button"
              onClick={() => setTimezone(detected)}
              className="text-[12px] font-semibold text-auth-pr underline-offset-4 hover:underline"
            >
              Use {detected.replace(/_/g, " ")}
            </button>
          ) : undefined
        }
      />
      <SelectField
        label="Language"
        value={language}
        onChange={setLanguage}
        options={LANGUAGES}
        icon={<Languages size={18} />}
      />
      <ChoiceGroup label="Theme" value={theme} onChange={setTheme} options={THEMES} />

      <div className="mb-5">
        <p className="text-sm font-medium text-auth-mu">Notifications</p>
        <div className="divide-y divide-auth-bd/10">
          {NOTIFICATION_OPTIONS.map((o) => (
            <ToggleRow
              key={o.key}
              label={o.label}
              hint={o.hint}
              checked={notifications[o.key] === true}
              onChange={(v) => setNotifications((n) => ({ ...n, [o.key]: v }))}
            />
          ))}
        </div>
      </div>

      <StepFooter
        error={save.error?.message}
        pending={save.isPending}
        label="Continue"
        pendingLabel="Saving..."
        onBack={onBack}
      />
    </form>
  );
}

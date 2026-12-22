"use client";

import { useMemo, useState } from "react";
import { AtSign, Briefcase, Globe, User } from "lucide-react";
import { AuthField } from "@/components/auth/ui";
import { SelectField } from "@/components/onboarding/fields";
import { StepFooter, type StepProps } from "@/components/onboarding/step-footer";
import { useSaveBasicsStep } from "@/Queries/reactQueries/onboarding.queries";
import { LIMITS, getCountries } from "@/lib/onboarding/config";
import {
  normalizeUsername,
  validateCountry,
  validateFullName,
  validateOccupation,
  validateUsername,
} from "@/lib/onboarding/validate";

export function BasicsStep({ state, next, onDone }: StepProps) {
  const { profile } = state;
  const save = useSaveBasicsStep();

  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [username, setUsername] = useState(profile.username ?? "");
  const [country, setCountry] = useState(profile.country ?? "");
  const [occupation, setOccupation] = useState(profile.current_occupation ?? "");
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const countries = useMemo(
    () => getCountries().map((c) => ({ value: c, label: c })),
    [],
  );
  // keep a previously saved value selectable even if it is not in the list
  const countryOptions =
    country && !countries.some((c) => c.value === country)
      ? [{ value: country, label: country }, ...countries]
      : countries;

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const next_errors = {
      fullName: validateFullName(fullName),
      username: validateUsername(username),
      country: validateCountry(country),
      occupation: validateOccupation(occupation),
    };
    setErrors(next_errors);
    if (Object.values(next_errors).some(Boolean)) return;

    save.mutate(
      {
        values: {
          full_name: fullName,
          username,
          country,
          current_occupation: occupation,
        },
        next,
      },
      { onSuccess: onDone },
    );
  };

  return (
    <form onSubmit={submit} noValidate>
      <AuthField
        id="full-name"
        label="Full name"
        autoComplete="name"
        placeholder="Amara Okafor"
        value={fullName}
        onChange={setFullName}
        error={errors.fullName}
        autoFocus
        icon={<User size={18} />}
      />
      <AuthField
        id="username"
        label="Username"
        autoComplete="username"
        placeholder="amara_okafor"
        value={username}
        onChange={(v) => setUsername(normalizeUsername(v))}
        error={errors.username}
        hint={`${LIMITS.username.min}-${LIMITS.username.max} characters: letters, numbers, underscores.`}
        icon={<AtSign size={18} />}
      />
      <SelectField
        label="Country"
        value={country}
        onChange={setCountry}
        options={countryOptions}
        placeholder="Select your country"
        icon={<Globe size={18} />}
        error={errors.country}
      />
      <AuthField
        id="occupation"
        label="What do you do?"
        placeholder="Designer, student, founder..."
        value={occupation}
        onChange={setOccupation}
        required={false}
        error={errors.occupation}
        icon={<Briefcase size={18} />}
      />
      <StepFooter
        error={save.error?.message}
        pending={save.isPending}
        label="Continue"
        pendingLabel="Saving..."
      />
    </form>
  );
}

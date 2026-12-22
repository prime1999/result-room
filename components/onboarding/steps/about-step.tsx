"use client";

import { useState } from "react";
import {
  AvatarPicker,
  ChipField,
  TextAreaField,
} from "@/components/onboarding/fields";
import { StepFooter, type StepProps } from "@/components/onboarding/step-footer";
import { useSaveAboutStep } from "@/Queries/reactQueries/onboarding.queries";
import {
  LIMITS,
  SUGGESTED_INTERESTS,
  SUGGESTED_SKILLS,
} from "@/lib/onboarding/config";
import { validateBio } from "@/lib/onboarding/validate";

export function AboutStep({ state, next, onDone, onBack }: StepProps) {
  const { profile } = state;
  const save = useSaveAboutStep();

  const [bio, setBio] = useState(profile.bio ?? "");
  const [skills, setSkills] = useState<string[]>(profile.skills ?? []);
  const [interests, setInterests] = useState<string[]>(profile.interests ?? []);
  const [file, setFile] = useState<File | null>(null);
  const [removed, setRemoved] = useState(false);
  const [bioError, setBioError] = useState<string | null>(null);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const err = validateBio(bio);
    setBioError(err);
    if (err) return;
    save.mutate(
      {
        values: { bio, skills, interests, avatarFile: file, removeAvatar: removed && !file },
        next,
      },
      { onSuccess: onDone },
    );
  };

  return (
    <form onSubmit={submit} noValidate>
      <AvatarPicker
        currentUrl={profile.avatar_url}
        file={file}
        removed={removed}
        name={profile.full_name ?? ""}
        busy={save.isPending && !!file}
        onPick={(f) => {
          setFile(f);
          setRemoved(false);
        }}
        onRemove={() => {
          setFile(null);
          setRemoved(true);
        }}
      />
      <TextAreaField
        label="Short bio"
        value={bio}
        onChange={setBio}
        maxLength={LIMITS.bio.max}
        placeholder="A line or two about you and your goals."
        error={bioError}
      />
      <ChipField
        label="Skills"
        values={skills}
        onChange={setSkills}
        suggestions={SUGGESTED_SKILLS}
        placeholder="Type a skill, press Enter"
      />
      <ChipField
        label="Interests"
        values={interests}
        onChange={setInterests}
        suggestions={SUGGESTED_INTERESTS}
        placeholder="Type an interest, press Enter"
      />
      <StepFooter
        error={save.error?.message}
        pending={save.isPending}
        label="Continue"
        pendingLabel={file ? "Uploading photo..." : "Saving..."}
        onBack={onBack}
      />
    </form>
  );
}

import { AuthShell } from "@/components/auth/auth-shell";

/** Onboarding reuses the auth frame (mesh background, mobile bottom sheet). */
export default function OnboardingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AuthShell>{children}</AuthShell>;
}

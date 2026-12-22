import { AuthShell } from "@/components/auth/auth-shell";
import { OnboardingGate } from "@/components/onboarding/onboarding-gate";

/** Payment comes after onboarding: anyone who hasn't finished it is sent back there. */
export default function PaymentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <AuthShell wide>
      <OnboardingGate>{children}</OnboardingGate>
    </AuthShell>
  );
}

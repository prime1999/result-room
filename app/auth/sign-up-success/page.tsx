import { Suspense } from "react";
import { VerifyEmailView } from "@/components/auth/verify-email-view";

export default function Page() {
  return (
    <Suspense>
      <VerifyEmailView />
    </Suspense>
  );
}

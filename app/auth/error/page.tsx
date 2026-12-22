import { Suspense } from "react";
import { AuthErrorView } from "@/components/auth/auth-error-view";

export default function Page() {
  return (
    <Suspense>
      <AuthErrorView />
    </Suspense>
  );
}

import { WifiOff } from "lucide-react";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="auth-scope auth-bg grid min-h-svh place-items-center px-6 text-center">
      <div className="max-w-xs">
        <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-[26px] border border-auth-bd/10 bg-auth-sf text-auth-pr shadow-sm">
          <WifiOff className="h-9 w-9" />
        </div>
        <h1 className="font-heading text-2xl font-bold">You&apos;re offline</h1>
        <p className="mt-2 text-sm text-auth-mu">
          Result Room needs a connection to load your programme. Check your
          internet and try again.
        </p>
      </div>
    </main>
  );
}

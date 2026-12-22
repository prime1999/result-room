import type { Metadata } from "next";
import { CountdownScreen } from "@/components/countdown/countdown-screen";

export const metadata: Metadata = {
  title: "Countdown | Result Room",
  description: "Result Room opens soon. Save your spot.",
};

export default function CountdownPage() {
  return <CountdownScreen />;
}

import { Suspense } from "react";
import { WelcomeScreen } from "@/components/welcome/welcome-screen";
import Navbar from "@/components/landing/navbar";
import Hero from "@/components/landing/hero";
import Tags from "@/components/landing/tags";
import Rix from "@/components/landing/rix";
import { RoomButton, RoomButtonFallback } from "@/components/brand/room-button";
import { PhoneStory } from "@/components/landing/phone-story";
import { NinetyDays } from "@/components/landing/ninety-days";
import ResultRoomSlider from "@/components/landing/result-room-slider";
import ResultRoomPricing from "@/components/landing/pricing";
import ResultRoomComparison from "@/components/landing/room-comparison";
import ResultRoomFaq from "@/components/landing/faq";
import Footer from "@/components/landing/footer";
import Testimonials from "@/components/landing/testimonials";

export default function Home() {
  return (
    <>
      <div className="pwa-mobile-welcome">
        <WelcomeScreen />
      </div>

      <div className="pwa-landing force-light landing-bg min-h-screen w-full">
        <main className="min-h-screen flex flex-col items-center">
          <div className="flex-1 w-full flex flex-col gap-20 items-center">
            <Navbar />

            <main className="flex-1 flex flex-col gap-6 px-0 sm:px-4">
              <Hero />
              <Tags />
              <PhoneStory />
              <Rix
                roomButton={
                  <Suspense fallback={<RoomButtonFallback />}>
                    <RoomButton />
                  </Suspense>
                }
              />
              <NinetyDays />
              <ResultRoomSlider
                roomButton={
                  <Suspense fallback={<RoomButtonFallback />}>
                    <RoomButton />
                  </Suspense>
                }
              />
              <ResultRoomPricing />
              <ResultRoomComparison
                roomButton={
                  <Suspense fallback={<RoomButtonFallback />}>
                    <RoomButton />
                  </Suspense>
                }
              />
              <Testimonials />
              <ResultRoomFaq />
            </main>
            <Footer />
          </div>
        </main>
      </div>
    </>
  );
}

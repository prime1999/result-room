import { Suspense } from "react";
import Image from "next/image";
import rixHead from "@/public/images/RixHeadshot.png";
import rix from "@/public/icons/rix.png";
import { RoomButton, RoomButtonFallback } from "@/components/brand/room-button";
import { InstallAppButton } from "../pwa/install-app-button";
import { PhoneHero } from "./phone-hero";
import RixBubble from "../brand/rix-bubble";
import { HeroMotionStyles, PhoneGlow, Reveal } from "./hero-motion";

/**
 * Timeline (ms): label 0 -> line 1 160 -> Rix + line 2 340 -> paragraph 640
 * -> buttons 820 -> tagline 1000 -> phone glow 1000 -> phone 1400.
 */
const PHONE_DELAY = 1400;

const Hero = () => {
  return (
    <main className="overflow-x-clip">
      <HeroMotionStyles />
      <div className="flex flex-col lg:flex-row items-center justify-between mx-auto w-11/12">
        <div className="w-full flex flex-col items-center justify-center text-center lg:items-start lg:text-left">
          <Reveal
            variant="down"
            className="flex items-center justify-center gap-2 lg:justify-start"
          >
            <Image src={rixHead} alt="Rix Headshot" width={40} height={40} />
            <h3 className="pr-4 text-sm text-gray-500">
              AI Powered Growth Companion
            </h3>
          </Reveal>

          <Reveal
            as="h1"
            delay={160}
            className="md:hidden text-4xl md:text-5xl lg:text-6xl leading-tighter tracking-tighter mt-4 font-semibold font-heading"
          >
            You Bring The Goal,
          </Reveal>
          <Reveal
            as="h1"
            delay={160}
            className="hidden md:block text-4xl md:text-5xl lg:text-6xl leading-tighter tracking-tighter mt-4 font-semibold font-heading"
          >
            You Bring The Goal,
            <br />
          </Reveal>

          <h1 className="hidden md:flex items-center text-4xl md:text-5xl lg:text-6xl leading-tighter tracking-tighter mt-2 font-semibold font-heading">
            <span className="mr-2">
              <Image
                src={rix}
                alt="Rix Logo"
                width={60}
                height={60}
                className="inline-block lg:hidden"
              />
              <Reveal
                as="span"
                variant="pop"
                delay={340}
                className="inline-block"
              >
                <RixBubble className="inline-block lg:hidden w-24" />
              </Reveal>
              <Reveal
                as="span"
                variant="pop"
                delay={340}
                className="hidden lg:inline-block"
              >
                <RixBubble className="inline-block w-24" />
              </Reveal>
            </span>
            <Reveal as="span" delay={440} className="inline-block">
              Brings The Structure.
            </Reveal>
          </h1>

          <Reveal
            as="h1"
            delay={340}
            className="md:hidden text-5xl md:text-5xl lg:text-6xl leading-tighter tracking-tighter mt-2 font-semibold font-heading"
          >
            <span className="mr-2">
              <Image
                src={rix}
                alt="Rix Logo"
                width={90}
                height={90}
                className="inline-block lg:hidden"
              />
              <Image
                src={rix}
                alt="Rix Logo"
                width={120}
                height={120}
                className="hidden lg:inline-block"
              />
            </span>
            Brings <br />
            The Structure.
          </Reveal>

          <Reveal
            as="p"
            delay={640}
            className="w-full md:w-10/12 lg:w-7/12 my-8 lg:my-12 font-body text-md"
          >
            Result Room 3.0 is a strict 90-day room. You pick one goal. Rix,
            your AI buddy, helps you plan it. Then you do the work every single
            day, and you’re held to it until you get the result.
          </Reveal>

          <Reveal
            delay={820}
            className="flex flex-wrap items-center justify-center gap-4 lg:justify-start"
          >
            <InstallAppButton />
            <Suspense fallback={<RoomButtonFallback />}>
              <RoomButton />
            </Suspense>
          </Reveal>

          <Reveal
            as="p"
            delay={1000}
            className="font-heading font-bold text-sm text-gray-800 mt-8 flex items-center gap-2"
          >
            You + <RixBubble className="inline-block w-10" />= Remarkable
            Result.
          </Reveal>
        </div>

        {/* the phone waits for the text, with a soft light arriving just before it */}
        <div className="relative mx-auto w-full max-w-[420px]">
          <PhoneGlow delay={1000} />
          <PhoneHero className="w-full" delay={PHONE_DELAY} />
        </div>
      </div>
    </main>
  );
};

export default Hero;

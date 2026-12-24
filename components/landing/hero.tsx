import { Suspense } from "react";
import Image from "next/image";
import rixHead from "@/public/images/RixHeadshot.png";
import rix from "@/public/icons/rix.png";
import { RoomButton, RoomButtonFallback } from "@/components/brand/room-button";
import { InstallAppButton } from "../pwa/install-app-button";
import { PhoneHero } from "./phone-hero";
import RixBubble from "../brand/rix-bubble";

const Hero = () => {
  return (
    <main>
      <div className="flex flex-col lg:flex-row items-center justify-between mx-auto w-11/12">
        <div className="w-full flex flex-col items-center justify-center text-center lg:items-start lg:text-left">
          <div className="flex items-center justify-center gap-2 lg:justify-start">
            <Image src={rixHead} alt="Rix Headshot" width={40} height={40} />
            <h3 className="pr-4 text-sm text-gray-500">
              AI Powered Growth Companion
            </h3>
          </div>

          <h1 className="md:hidden text-4xl md:text-5xl lg:text-6xl leading-tighter tracking-tighter mt-4 font-semibold font-heading">
            You Bring The Goal,
          </h1>
          <h1 className="hidden md:block text-4xl md:text-5xl lg:text-6xl leading-tighter tracking-tighter mt-4 font-semibold font-heading">
            You Bring The Goal,
            <br />
          </h1>

          <h1 className="hidden md:flex items-center text-4xl md:text-5xl lg:text-6xl leading-tighter tracking-tighter mt-2 font-semibold font-heading">
            <span className="mr-2">
              <Image
                src={rix}
                alt="Rix Logo"
                width={60}
                height={60}
                className="inline-block lg:hidden"
              />
              <RixBubble className="inline-block lg:hidden w-24" />
              {/* <Image
                src={rix}
                alt="Rix Logo"
                width={120}
                height={120}
                className="hidden lg:inline-block"
              /> */}
              <RixBubble className="hidden lg:inline-block w-24" />
            </span>
            Brings The Structure.
          </h1>

          <h1 className="md:hidden text-5xl md:text-5xl lg:text-6xl leading-tighter tracking-tighter mt-2 font-semibold font-heading">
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
          </h1>

          <p className="w-full md:w-10/12 lg:w-7/12 my-8 lg:my-12 font-body text-md">
            Result Room 3.0 is a strict 90-day room. You pick one goal. Rix,
            your AI buddy, helps you plan it. Then you do the work every single
            day, and you’re held to it until you get the result.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 lg:justify-start">
            <InstallAppButton />
            <Suspense fallback={<RoomButtonFallback />}>
              <RoomButton />
            </Suspense>
          </div>

          <p className="font-heading font-bold text-sm text-gray-800 mt-8 flex items-center gap-2">
            You + <RixBubble className="inline-block w-10" />= Remarkable
            Result.
          </p>
        </div>

        <PhoneHero className="mx-auto w-full max-w-[420px]" />
      </div>
    </main>
  );
};

export default Hero;

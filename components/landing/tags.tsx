import type { CSSProperties, ReactNode } from "react";
import { CalendarDays, CircleCheck, MessageCircle } from "lucide-react";

/** A logo that takes the text colour (for single-colour marks like Route). */
function MaskLogo({ src }: { src: string }) {
  const mask: CSSProperties = {
    WebkitMaskImage: `url(${src})`,
    maskImage: `url(${src})`,
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
    maskPosition: "center",
    WebkitMaskSize: "contain",
    maskSize: "contain",
  };
  return (
    <span
      aria-hidden="true"
      className="inline-block h-5 w-6 bg-current md:h-6 md:w-7"
      style={mask}
    />
  );
}

/** A picture logo. */
function ImgLogo({ src, round }: { src: string; round?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={28}
      height={28}
      draggable={false}
      className={`h-5 w-5 object-cover md:h-7 md:w-7 ${round ? "rounded-full" : ""}`}
    />
  );
}

const ICON = "h-5 w-5 md:h-6 md:w-6";

const TAGS: { label: string; logo: ReactNode }[] = [
  {
    label: "Google task",
    logo: <CircleCheck className={`${ICON} text-[#2a6df4]`} />,
  },
  {
    label: "Google Calendar",
    logo: <CalendarDays className={`${ICON} text-[#2a6df4]`} />,
  },
  { label: "Route", logo: <MaskLogo src="/images/landing/tag-route.png" /> },
  {
    label: "Personalized AI",
    logo: <ImgLogo src="/images/landing/tag-personal-ai.webp" round />,
  },
  {
    label: "AI chat",
    logo: <MessageCircle className={`${ICON} text-[#7c4dff]`} />,
  },
];

const Tags = () => {
  return (
    <main className="mt-16">
      <div className="mx-auto flex w-11/12 flex-wrap items-center justify-center gap-x-8 gap-y-4 font-heading text-sm text-gray-600 md:w-10/12 md:text-md lg:w-9/12">
        {TAGS.map(({ label, logo }) => (
          <p key={label} className="flex items-center gap-2.5">
            {logo}
            <span>{label}</span>
          </p>
        ))}
      </div>
    </main>
  );
};

export default Tags;

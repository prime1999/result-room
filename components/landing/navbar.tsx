import Link from "next/link";
import { Suspense } from "react";
import { InstallAppButton } from "../pwa/install-app-button";
import Logo from "../brand/logo";

const Navbar = () => {
  return (
    <nav className="sticky top-4 z-50 w-11/12 mx-auto rounded-full backdrop-blur-md font-body flex items-center justify-between gap-4 px-4 py-2 sm:px-4 sm:py-4">
      <Logo size={36} />
      <div className="hidden md:flex items-center justify-center gap-8 text-sm">
        <Link
          href="/about"
          className="duration-500 transition text-gray-500 hover:text-black"
        >
          About
        </Link>
        <Link
          href="#rix"
          className="duration-500 transition text-gray-500 hover:text-black"
        >
          Meet Rix
        </Link>
        <Link
          href="#about"
          className="duration-500 transition text-gray-500 hover:text-black"
        >
          New features
        </Link>
        <Link
          href="#pricing"
          className="duration-500 transition text-gray-500 hover:text-black"
        >
          Pricing
        </Link>
        <Link
          href="#changes"
          className="duration-500 transition text-gray-500 hover:text-black"
        >
          Changes
        </Link>
      </div>
      <Suspense>
        <InstallAppButton />
      </Suspense>
    </nav>
  );
};

export default Navbar;

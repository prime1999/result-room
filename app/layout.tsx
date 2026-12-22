import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Lato } from "next/font/google";
import localFont from "next/font/local";
// import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";
import Providers from "./providers";

const defaultUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(defaultUrl),
  title: "Result-room",
  description: "Evolve Upward",
  applicationName: "Result Room",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Result Room",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

// Browser / status-bar colour follows the theme (dark is the default).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f9fb" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
};

const bricolage = Bricolage_Grotesque({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const lato = Lato({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["300", "400", "700"],
});

// Configure custom local font
const myCustomFont = localFont({
  src: [
    {
      path: "./fonts/font-embrace.ttf",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-custom",
});
const myDeepFont = localFont({
  src: [
    {
      path: "./fonts/font-adelia.ttf",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-deep",
});
const myBricolageFont = localFont({
  src: [
    {
      path: "./fonts/font-bricolage.otf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-bricolage",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <body
        className={`${bricolage.variable} ${lato.variable} ${myCustomFont.variable} ${myDeepFont.variable} ${myBricolageFont.variable} antialiased`}
      >
        {/* <ToastProvider> */}
        <Providers>{children}</Providers>
        {/* </ToastProvider> */}
      </body>
    </html>
  );
}

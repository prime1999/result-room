import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        "primary-blue": "var(--primary-blue)",
        "secondary-blue": "var(--secondary-blue)",
        "primary-yellow": "var(--primary-yellow)",
        "hero-dark": "var(--hero-bg-dark)",
        "hero-mid": "var(--hero-bg-mid)",
        "hero-accent": "var(--hero-accent)",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        sidebar: {
          DEFAULT: "hsl(var(--sidebar))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        brand: {
          blue: "var(--primary-blue)",
          "blue-dark": "var(--secondary-blue)",
          yellow: "var(--primary-yellow)",
          "hero-dark": "var(--hero-bg-dark)",
          "hero-mid": "var(--hero-bg-mid)",
          "hero-accent": "var(--hero-accent)",
        },
        landing: {
          ink: "var(--landing-ink)",
          muted: "var(--landing-muted)",
          line: "var(--landing-line)",
          sky: "var(--landing-sky)",
          white: "var(--landing-white)",
        },
        auth: {
          bg: "rgb(var(--a-bg) / <alpha-value>)",
          sf: "rgb(var(--a-sf) / <alpha-value>)",
          fd: "rgb(var(--a-fd) / <alpha-value>)",
          tx: "rgb(var(--a-tx) / <alpha-value>)",
          mu: "rgb(var(--a-mu) / <alpha-value>)",
          bd: "rgb(var(--a-bd) / <alpha-value>)",
          pr: "rgb(var(--a-pr) / <alpha-value>)",
          pr2: "rgb(var(--a-pr2) / <alpha-value>)",
          er: "rgb(var(--a-er) / <alpha-value>)",
          eb: "rgb(var(--a-eb) / <alpha-value>)",
          ok: "rgb(var(--a-ok) / <alpha-value>)",
        },
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
      },
      fontFamily: {
        heading: ["var(--font-heading)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
        bricolage: ["var(--font-heading)", "Bricolage Grotesque", "system-ui", "sans-serif"],
        "bricolage-display": ["var(--font-bricolage)", "var(--font-heading)", "system-ui", "sans-serif"],
        custom: ["var(--font-custom)", "system-ui", "sans-serif"],
        deep: ["var(--font-deep)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;

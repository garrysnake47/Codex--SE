import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-manrope)", "sans-serif"],
        display: ["var(--font-newsreader)", "serif"],
      },
      colors: {
        ink: "#18181B",
        paper: "#F7F8FA",
        mint: "#4B5563",
        forest: "#30343B",
        saffron: "#4B5563",
      },
      boxShadow: {
        card: "0 18px 50px rgba(38, 37, 39, 0.09)",
      },
    },
  },
  plugins: [],
} satisfies Config;

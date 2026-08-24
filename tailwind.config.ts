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
        ink: "#17211c",
        paper: "#f5f5ed",
        mint: "#d8f3df",
        forest: "#166534",
        saffron: "#e9943a",
      },
      boxShadow: {
        card: "0 18px 50px rgba(23, 33, 28, 0.07)",
      },
    },
  },
  plugins: [],
} satisfies Config;

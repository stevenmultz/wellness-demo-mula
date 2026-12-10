import path from "path";
import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    path.join(__dirname, "./src/pages/**/*.{js,ts,jsx,tsx,mdx}"),
    path.join(__dirname, "./src/components/**/*.{js,ts,jsx,tsx,mdx}"),
    path.join(__dirname, "./src/app/**/*.{js,ts,jsx,tsx,mdx}"),
    path.join(__dirname, "./src/wellness/**/*.{js,ts,jsx,tsx,mdx}"),
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        display: ["var(--font-display)", "var(--font-sans)", "system-ui", "sans-serif"],
        geometric: ["var(--font-display)", "var(--font-sans)", "system-ui", "sans-serif"],
        mono: [
          "var(--font-display)",
          "var(--font-sans)",
          "system-ui",
          "sans-serif",
        ],
        serif: [
          "var(--font-sans)",
          "system-ui",
          "sans-serif",
        ],
      },
      colors: {
        chrome: {
          50: "#fafafa",
          100: "#f4f4f5",
          200: "#e4e4e7",
          300: "#d4d4d8",
          400: "#a1a1aa",
          500: "#71717a",
          600: "#52525b",
          700: "#3f3f46",
          800: "#27272a",
          900: "#18181b",
          950: "#09090b",
        },
        steel: {
          light: "#f6f6f4",
          surface: "#e6e6e4",
          border: "#d4d4d2",
          deep: "#52525b",
        },
        obsidian: {
          base: "#0e0e0e",
          card: "#171717",
          surface: "#1f1f1f",
        },
      },
    },
  },
  plugins: [],
};
export default config;

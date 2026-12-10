import { Inter, Space_Grotesk } from "next/font/google";

/**
 * Single Source of Truth for ZERA typography (2-font Sport Luxury system):
 * - Inter (--font-sans): Primary UI, body copy, forms, and controls
 * - Space Grotesk (--font-display): Headings, Wellness Score, metrics, and uppercase labels
 */
export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const FONT_VARIABLES_CLASS = `${inter.variable} ${spaceGrotesk.variable}`;

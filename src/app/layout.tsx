import type { Metadata, Viewport } from "next";
import { Urbanist, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { AuraBackground } from "@/components/ui/AuraBackground";
import { ServiceWorkerRegister } from "@/components/providers/ServiceWorkerRegister";
import { BRAND } from "@/wellness/brand";
import { APPLE_SPLASH_LINKS } from "@/wellness/pwa/appleSplash";
import { LocaleProvider } from "@/wellness/i18n/LocaleContext";
import { getServerLocale } from "@/wellness/i18n/server";

const urbanist = Urbanist({
  subsets: ["latin"],
  variable: "--font-geometric",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: BRAND.title,
  description:
    "Curated daily physical vitality protocols, anti-inflammatory nutrition, and mindful habit tracking.",
};

export const viewport: Viewport = {
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getServerLocale();

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        {/* Static first-byte PWA & Apple splash tags (Light Solar Monochrome) */}
        <meta name="theme-color" content="#FDE7B2" />
        <meta name="color-scheme" content="only light" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content={BRAND.name} />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="manifest" href="/manifest.json?v=7" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="alternate icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon-v2.png?v=5" />
        {APPLE_SPLASH_LINKS.map((item) => (
          <link
            key={item.key}
            rel="apple-touch-startup-image"
            href={item.href}
            {...(item.media ? { media: item.media } : {})}
          />
        ))}
        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body {
                margin: 0;
                padding: 0;
                background-color: #FAFAFA;
                background-image: radial-gradient(96% 42% at 50% 0%, rgba(245, 158, 11, 0.34) 0%, rgba(251, 191, 36, 0.16) 45%, transparent 78%);
                background-repeat: no-repeat;
                color: #171717;
                color-scheme: only light;
              }
              *, *::before, *::after {
                box-sizing: border-box;
              }
              @keyframes skeleton-pulse {
                0%, 100% { opacity: 0.75; }
                50% { opacity: 1; }
              }
              .skeleton-block {
                background-color: #E4E4E1;
                border-radius: 12px;
                animation: skeleton-pulse 1.6s cubic-bezier(0.4, 0, 0.6, 1) infinite;
              }
            `,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{document.documentElement.classList.remove("dark");localStorage.setItem("wellness-theme","light");document.documentElement.removeAttribute("data-style-preset");document.documentElement.setAttribute("data-style-tone","light");}catch(e){}`,
          }}
        />
      </head>
      <body
        className={`${urbanist.variable} ${jetbrainsMono.variable} font-sans min-h-screen text-zinc-900 relative overflow-x-clip antialiased`}
      >
        <ThemeProvider>
          <LocaleProvider initialLocale={locale}>
            <ServiceWorkerRegister />
            <SmoothScroll>
              <AuraBackground />
              <div className="relative z-10">{children}</div>
            </SmoothScroll>
            <div id="zera-modal-root" />
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

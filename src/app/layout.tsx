import type { Metadata, Viewport } from "next";
import { FONT_VARIABLES_CLASS } from "./fonts";
import "./globals.css";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ServiceWorkerRegister } from "@/components/providers/ServiceWorkerRegister";
import { BRAND } from "@/wellness/brand";
import { APPLE_SPLASH_LINKS } from "@/wellness/pwa/appleSplash";
import { LocaleProvider } from "@/wellness/i18n/LocaleContext";
import { getServerLocale } from "@/wellness/i18n/server";

export const metadata: Metadata = {
  title: BRAND.title,
  description:
    "Curated daily physical vitality protocols, anti-inflammatory nutrition, and mindful habit tracking.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getServerLocale();

  return (
    <html lang={locale} className={`${FONT_VARIABLES_CLASS} dark`} suppressHydrationWarning>
      <head>
        {/* Static first-byte PWA & Apple splash tags */}
        <meta name="theme-color" content="#08090b" />
        <meta name="color-scheme" content="dark light" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content={BRAND.name} />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="manifest" href="/manifest.json?v=8" />
        <link rel="icon" href="/brand/icon-v2-192.png?v=6" type="image/png" sizes="192x192" />
        <link rel="alternate icon" href="/favicon.ico?v=6" sizes="any" />
        <link rel="apple-touch-icon" sizes="180x180" href="/brand/apple-touch-icon-v2.png?v=6" />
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
              :root {
                --app-bg: #fafafa;
                --foreground: #171717;
                --skeleton-bg: #e4e4e1;
              }
              html.dark {
                --app-bg: #08090b;
                --foreground: #f4f4f5;
                --skeleton-bg: #1c1c21;
              }
              html, body {
                margin: 0;
                padding: 0;
                background-color: var(--app-bg);
                color: var(--foreground);
                overflow-x: clip;
                overscroll-behavior-x: none;
                touch-action: pan-y;
              }
              *, *::before, *::after {
                box-sizing: border-box;
              }
              @keyframes skeleton-pulse {
                0%, 100% { opacity: 0.75; }
                50% { opacity: 1; }
              }
              .skeleton-block {
                background-color: var(--skeleton-bg);
                border-radius: 0px;
                animation: skeleton-pulse 1.6s cubic-bezier(0.4, 0, 0.6, 1) infinite;
              }
            `,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var s=localStorage.getItem("wellness-theme");var isLight=s==="light";document.documentElement.classList.toggle("dark",!isLight);document.documentElement.style.backgroundColor=isLight?"#FAFAFA":"#08090b";if(isLight){document.documentElement.style.color="#171717";var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content","#FAFAFA");}}catch(e){}`,
          }}
        />
      </head>
      <body
        className="font-sans min-h-screen text-zinc-900 dark:text-zinc-100 relative overflow-x-clip antialiased"
      >
        <ThemeProvider>
          <LocaleProvider initialLocale={locale}>
            <ServiceWorkerRegister />
            <SmoothScroll>
              <div className="relative z-10">{children}</div>
            </SmoothScroll>
            <div id="zera-modal-root" />
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

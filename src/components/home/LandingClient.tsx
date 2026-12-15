"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useSearchParams, useRouter } from "next/navigation";
import Image from "next/image";
import type { AuthTabMode } from "@/components/auth/AuthModal";

const AuthGatewayCard = dynamic(
  () => import("@/components/auth/AuthModal").then((m) => m.AuthGatewayCard)
);
const AuthModal = dynamic(
  () => import("@/components/auth/AuthModal").then((m) => m.AuthModal),
  { ssr: false }
);
import {
  PublicTopBrand,
  PublicMobileBackdrop,
} from "@/components/home/PublicNavbar";
import { useTheme } from "@/components/theme/ThemeProvider";
import { wellnessSignOut } from "@/wellness/actions/auth";
import { isAdminRole } from "@/wellness/security/roles";
import { BRAND } from "@/wellness/brand";
import { useLocale } from "@/wellness/i18n/LocaleContext";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  LogOut,
} from "lucide-react";

interface LandingClientProps {
  sessionUser: {
    userId: string;
    email: string;
    fullName: string;
    role: string;
  } | null;
}

export function LandingClient({ sessionUser }: LandingClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { t } = useLocale();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [authTab, setAuthTab] = useState<AuthTabMode>("signin");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [selectedProgramTitle, setSelectedProgramTitle] = useState<
    string | null
  >(null);
  const [deletedNotice, setDeletedNotice] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const authQuery = searchParams.get("auth");
    const programQuery = searchParams.get("program");
    const isDeleted = searchParams.get("deleted");

    if (
      authQuery === "signin" ||
      authQuery === "signup" ||
      authQuery === "forgot"
    ) {
      setAuthTab(authQuery);
    }
    if (programQuery) {
      setSelectedProgramTitle(programQuery);
      if (!authQuery) {
        setAuthTab("signup");
      }
    }
    if (isDeleted === "true") {
      setDeletedNotice(true);
    }
  }, [searchParams]);

  useEffect(() => {
    if (sessionUser && typeof window !== "undefined") {
      window.location.replace("/dashboard");
    }
  }, [sessionUser]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await wellnessSignOut();
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div
      className={`relative min-h-[100dvh] flex flex-col lg:flex-row bg-[#FAFAFA] dark:bg-[#08090b] text-zinc-950 dark:text-zinc-100 selection:bg-zinc-900 selection:text-white font-sans overflow-x-clip ${
        isDark ? "dark dashboard-dark-canvas" : ""
      }`}
    >
      {/* MOBILE FULL-SCREEN BACKDROP (< lg) */}
      <PublicMobileBackdrop />

      {/* GLOBAL HEADER (FULL-WIDTH ALIGNED WITH LOGIN SPLIT LAYOUT) */}
      <PublicTopBrand fullWidth />

      {/* Account Deletion Notice */}
      {deletedNotice && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-sm rounded-full bg-zinc-900 text-white py-2.5 px-5 text-xs flex items-center justify-between shadow-xl font-mono">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{t.public.accountDeleted}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss notice"
            onClick={() => setDeletedNotice(false)}
            className="opacity-70 hover:opacity-100 text-xs ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* =================================================================== */}
      {/* LEFT COLUMN: LOGO AT TOP, FORM IN CENTER, STACKED FOOTER AT BOTTOM  */}
      {/* =================================================================== */}
      <div
        style={{
          paddingTop: "calc(4.5rem + env(safe-area-inset-top))",
          paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
        }}
        className="relative z-10 w-full lg:w-[48%] xl:w-[44%] min-h-[100dvh] flex flex-col px-5 sm:px-8 lg:px-14 xl:px-16"
      >
        {/* CENTERED AUTH FLOW WITH PINNED BOTTOM LEGAL NOTICE */}
        <main className="flex-1 flex flex-col w-full max-w-sm sm:max-w-md mx-auto lg:mx-0 py-4">
          <div className="flex-1 flex flex-col animate-in fade-in duration-150">
            {!sessionUser ? (
              <AuthGatewayCard
                initialTab={authTab}
                activeTabOverride={authTab}
                onTabChange={(next) => setAuthTab(next)}
                contextProgramTitle={selectedProgramTitle}
              />
            ) : (
              <div className="space-y-5">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-600 dark:text-zinc-400 block">
                    Active Session • {sessionUser.role}
                  </span>
                  <h1 className="text-xl sm:text-3xl font-geometric font-light tracking-tight text-zinc-950 dark:text-white">
                    {sessionUser.fullName.trim()
                      ? `${t.public.welcomeBack}, ${sessionUser.fullName}`
                      : t.public.welcomeBack}
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 font-mono">
                    {sessionUser.email}
                  </p>
                </div>

                <div className="space-y-2.5 pt-1">
                  <a
                    href="/dashboard"
                    className="w-full h-10 sm:h-12 rounded-full bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-[11px] sm:text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition"
                  >
                    <span>{t.public.enterDashboard}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>

                  {isAdminRole(sessionUser.role) && (
                    /* eslint-disable-next-line @next/next/no-html-link-for-pages -- Intentional full-document transition into /admin workspace */
                    <a
                      href="/admin"
                      className="w-full h-10 sm:h-11 rounded-full bg-zinc-900/10 hover:bg-zinc-900/15 dark:bg-white/10 dark:hover:bg-white/15 text-zinc-950 dark:text-white text-[11px] sm:text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition"
                    >
                      <span>{t.public.openAdmin}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}

                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={handleLogout}
                    className="w-full py-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white flex items-center justify-center gap-1.5 transition"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{signingOut ? t.common.signingOut : t.common.signOut}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>

        <footer className="w-full max-w-sm sm:max-w-md mx-auto lg:mx-0 pt-3 text-center shrink-0">
          <span className="text-[10px] font-geometric tabular-nums text-zinc-400 dark:text-zinc-500">
            {BRAND.copyright}
          </span>
        </footer>
      </div>

      {/* =================================================================== */}
      {/* RIGHT COLUMN: PURE BANNER IMAGE ON DESKTOP                          */}
      {/* =================================================================== */}
      <div className="hidden lg:block lg:w-[52%] xl:w-[56%] relative min-h-screen overflow-hidden bg-zinc-950 border-l border-zinc-200/80 dark:border-white/10">
        <Image
          src="/banner.webp"
          alt={BRAND.fullName}
          fill
          priority
          sizes="(min-width: 1024px) 56vw, 100vw"
          className="object-cover object-center"
        />
      </div>

      {/* Fallback AuthModal */}
      {authModalOpen && (
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          initialTab={authTab}
          contextProgramTitle={selectedProgramTitle}
        />
      )}
    </div>
  );
}

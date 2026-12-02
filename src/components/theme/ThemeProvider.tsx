"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type Theme = "dark" | "light";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (t: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLightOnlyRoute =
    (pathname?.startsWith("/dashboard") ?? false) ||
    (pathname?.startsWith("/onboarding") ?? false);
  const [theme, setThemeState] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  const syncThemeMeta = (next: Theme) => {
    const activePreset = document.documentElement.dataset.stylePreset;
    if (next === "light" && activePreset && activePreset !== "monochrome") {
      const presetColors: Record<string, string> = {
        "blue-orange": "#fafcff",
        "green-orange": "#fbfbf8",
        "green-blue": "#f8fcfa",
        "orange-silver": "#fafafc",
        "red-platinum": "#fcfaf8",
        "teal-silver": "#f8fbfb",
        "navy-gold": "#fcfbf7",
        "garnet-blue": "#fbf9fc",
        "olive-amber": "#faf9f5",
        "coral-ocean": "#fcf9f8",
      };
      const presetColor = presetColors[activePreset];
      if (presetColor) {
        document.documentElement.style.backgroundColor = presetColor;
        document.querySelectorAll('meta[name="theme-color"]').forEach((el) => {
          el.setAttribute("content", presetColor);
        });
        return;
      }
    }
    const color = next === "dark" ? "#0e0e0e" : "#f6f6f4";
    document.querySelectorAll('meta[name="theme-color"]').forEach((el) => {
      el.setAttribute("content", color);
    });
  };

  useEffect(() => {
    if (isLightOnlyRoute) {
      document.documentElement.classList.remove("dark");
      syncThemeMeta("light");
      setMounted(true);
      return;
    }

    const saved = localStorage.getItem("wellness-theme") as Theme | null;
    const isDark = saved === "dark";

    if (isDark) {
      setThemeState("dark");
      document.documentElement.classList.add("dark");
      syncThemeMeta("dark");
    } else {
      setThemeState("light");
      document.documentElement.classList.remove("dark");
      syncThemeMeta("light");
    }
    setMounted(true);
  }, [isLightOnlyRoute]);

  const effectiveTheme: Theme = isLightOnlyRoute ? "light" : theme;

  const setTheme = (newTheme: Theme) => {
    if (isLightOnlyRoute) {
      document.documentElement.classList.remove("dark");
      syncThemeMeta("light");
      return;
    }
    setThemeState(newTheme);
    localStorage.setItem("wellness-theme", newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
    syncThemeMeta(newTheme);
  };

  const toggleTheme = () => {
    setTheme(effectiveTheme === "dark" ? "light" : "dark");
  };

  return (
    <ThemeContext.Provider value={{ theme: effectiveTheme, toggleTheme, setTheme }}>
      <div data-theme-mounted={mounted ? "true" : "false"}>{children}</div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

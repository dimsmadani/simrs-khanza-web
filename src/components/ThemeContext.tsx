"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type SimrsTheme = "khanza" | "modern";

interface ThemeContextValue {
  theme: SimrsTheme;
  setTheme: (theme: SimrsTheme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "khanza",
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<SimrsTheme>("khanza");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("simrs_khanza_theme");
      if (saved === "modern" || saved === "khanza") {
        setThemeState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setTheme = (next: SimrsTheme) => {
    setThemeState(next);
    try {
      window.localStorage.setItem("simrs_khanza_theme", next);
    } catch {
      // ignore
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "khanza" ? "modern" : "khanza");
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useSimrsTheme() {
  return useContext(ThemeContext);
}

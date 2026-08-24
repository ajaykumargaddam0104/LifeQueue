import { useEffect, useState } from "react";

export function useSystemTheme() {
  const getTheme = () => {
    if (
      typeof window === "undefined" ||
      !window.matchMedia
    ) {
      return "light";
    }

    return window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches
      ? "dark"
      : "light";
  };

  const [theme, setTheme] = useState(getTheme);

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    const handleChange = (event) => {
      setTheme(
        event.matches ? "dark" : "light"
      );
    };

    mediaQuery.addEventListener(
      "change",
      handleChange
    );

    return () => {
      mediaQuery.removeEventListener(
        "change",
        handleChange
      );
    };
  }, []);

  return theme;
}

export function getThemeColors(theme) {
  const dark = theme === "dark";

  return {
    background: dark
      ? "#0f1117"
      : "#f7f9fc",

    surface: dark
      ? "#171a22"
      : "#ffffff",

    surfaceSecondary: dark
      ? "#202532"
      : "#f8fafc",

    surfaceBlue: dark
      ? "#172554"
      : "#eff6ff",

    text: dark
      ? "#f8fafc"
      : "#172033",

    heading: dark
      ? "#ffffff"
      : "#172033",

    secondaryText: dark
      ? "#a7b0c0"
      : "#64748b",

    mutedText: dark
      ? "#7f8ba3"
      : "#94a3b8",

    border: dark
      ? "#2c3444"
      : "#e2e8f0",

    borderStrong: dark
      ? "#3b4659"
      : "#cbd5e1",

    blue: "#2563eb",

    blueHover: "#1d4ed8",

    blueLight: dark
      ? "#172554"
      : "#eff6ff",

    green: "#22c55e",

    greenText: dark
      ? "#86efac"
      : "#166534",

    greenBackground: dark
      ? "#052e16"
      : "#dcfce7",

    yellowBackground: dark
      ? "#422006"
      : "#fef3c7",

    yellowText: dark
      ? "#fde68a"
      : "#92400e",

    redBackground: dark
      ? "#450a0a"
      : "#fee2e2",

    redText: dark
      ? "#fca5a5"
      : "#991b1b",

    input: dark
      ? "#10141c"
      : "#ffffff",

    inputText: dark
      ? "#f8fafc"
      : "#172033",

    placeholder: dark
      ? "#6f7b91"
      : "#94a3b8",

    shadow: dark
      ? "0 12px 35px rgba(0,0,0,0.25)"
      : "0 12px 35px rgba(15,23,42,0.08)",
  };
}
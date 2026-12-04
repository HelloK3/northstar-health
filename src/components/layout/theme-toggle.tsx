"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { applyTheme, currentTheme, getStoredTheme, saveTheme, systemTheme } from "@/lib/theme";

/*
 * A button that switches between light and dark themes.
 *
 * The theme lives on <html data-theme="..."> rather than in React state, because
 * the inline script in layout.tsx sets it before React loads. React "subscribes"
 * to that attribute with useSyncExternalStore, so the button always shows the
 * real current theme.
 */

function subscribe(onChange: () => void) {
  // Re-render when the attribute changes (from this button or another tab's script).
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // Follow the operating system's setting live, unless the visitor picked a theme.
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystemChange = () => {
    if (!getStoredTheme()) applyTheme(systemTheme());
  };
  media.addEventListener("change", onSystemChange);

  return () => {
    observer.disconnect();
    media.removeEventListener("change", onSystemChange);
  };
}

export function ThemeToggle({ className }: { className?: string }) {
  // The server can't know the theme, so it renders "light"; React then
  // re-renders with the real value right after hydration, without an error.
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "light" as const);
  const isDark = theme === "dark";

  // In development, React's Strict Mode can reset <html> attributes on remount.
  // Re-apply the theme before paint. (A no-op in production.)
  useLayoutEffect(() => {
    applyTheme(getStoredTheme() ?? systemTheme());
  }, []);

  return (
    <button
      type="button"
      aria-pressed={isDark}
      onClick={() => saveTheme(isDark ? "light" : "dark")}
      className={
        "grid size-11 shrink-0 place-items-center rounded-md text-ink-700 hover:bg-ink-50 hover:text-ink-900 " +
        (className ?? "")
      }
    >
      {isDark ? <Moon className="size-5" aria-hidden="true" /> : <Sun className="size-5" aria-hidden="true" />}
      <span className="sr-only">Dark mode</span>
    </button>
  );
}

/*
 * Light and dark theme.
 *
 * The theme is an attribute on <html>: data-theme="light" or "dark". CSS in
 * globals.css swaps the color tokens based on it.
 *
 * If the visitor has picked a theme, we remember it in localStorage. If not,
 * we follow their operating system's setting (prefers-color-scheme).
 */

export type Theme = "light" | "dark";

export const THEME_KEY = "northstar:theme";

/**
 * Runs inline in <head>, before the page paints, so there's no flash of the
 * wrong theme. It must be plain, self-contained JavaScript (no imports), because
 * it runs before React loads.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export function getStoredTheme(): Theme | null {
  try {
    const t = window.localStorage.getItem(THEME_KEY);
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null;
  }
}

export function systemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** The theme currently on the page. */
export function currentTheme(): Theme {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
}

/** Apply a theme the visitor chose, and remember it. */
export function saveTheme(theme: Theme) {
  applyTheme(theme);
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* storage unavailable: the theme still applies for this page view */
  }
}

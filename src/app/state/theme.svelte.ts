import { MediaQuery } from "svelte/reactivity";
import { variables } from "@/data/variables";

export type ThemePreference = "system" | "light" | "dark";
export type Theme = "light" | "dark";

/** Match --background-color-base in src/app.css */
const THEME_COLORS: Record<Theme, string> = {
  light: "#ffffff",
  dark: "#101010",
};

const prefersLight = new MediaQuery("(prefers-color-scheme: light)");

export const themeState = $state({
  preference: variables.theme.get(),
});

export function resolveTheme(): Theme {
  if (themeState.preference !== "system") return themeState.preference;
  return prefersLight.current ? "light" : "dark";
}

/**
 * Turns transitions off during the switch. Otherwise every control with a
 * color transition would fade from the old theme's colors while the rest
 * switch instantly
 */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (root.dataset.theme === theme) return;

  root.classList.add("theme-switching");
  root.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLORS[theme]);
  // Resolve the new colors now, while transitions are off. Turning them
  // back on afterwards doesn't animate values that have already changed
  void root.offsetHeight;
  root.classList.remove("theme-switching");
}

export function setThemePreference(value: ThemePreference) {
  themeState.preference = value;
  variables.theme.set(value);
}

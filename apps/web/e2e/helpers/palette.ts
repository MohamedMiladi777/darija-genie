import type { Theme } from "./theme"

/**
 * The approved colour palette, copied from the Figma file "Darija Genie colours"
 * (Color collection). Light mode is inspired by Marrakech, dark mode by
 * Chefchaouen. Each key is a CSS custom property defined in
 * `packages/ui/src/styles/globals.css`, without its leading `--`.
 *
 * The palette tests compare the running app with this table, so a colour
 * change has to be made in both places on purpose: first in Figma and here,
 * then in the CSS.
 */
export const palette: Record<Theme, Record<string, string>> = {
  // Marrakech by day: lime-plaster cream, date-brown text, red-ochre terracotta.
  light: {
    background: "#f7f1e8",
    foreground: "#2b1a14",
    card: "#fffbf5",
    "card-foreground": "#2b1a14",
    popover: "#fffbf5",
    "popover-foreground": "#2b1a14",
    primary: "#a13f26",
    "primary-foreground": "#fff8f1",
    secondary: "#f0e3d1",
    "secondary-foreground": "#3e261c",
    muted: "#efe6d8",
    "muted-foreground": "#6b5446",
    accent: "#eadcc6",
    "accent-foreground": "#2b1a14",
    destructive: "#b3261e",
    link: "#8e3320",
    info: "#f5e6c8",
    "info-foreground": "#74470c",
    success: "#e5efe1",
    "success-foreground": "#2e5428",
    danger: "#fbe5de",
    "danger-foreground": "#8c2a1a",
    border: "#e2d2be",
    input: "#9a8269",
    ring: "#a13f26",
    "chart-1": "#a13f26",
    "chart-2": "#b06f1e",
    "chart-3": "#4f7a45",
    "chart-4": "#2f4fa2",
    "chart-5": "#b5677a",
    sidebar: "#3a2219",
    "sidebar-foreground": "#f7f1e8",
    "sidebar-primary": "#d9734d",
    "sidebar-primary-foreground": "#2a140d",
    "sidebar-accent": "#4a2e23",
    "sidebar-accent-foreground": "#f7f1e8",
    "sidebar-border": "#55372b",
    "sidebar-ring": "#e0a458",
    // The flag in the logo, the same in both themes.
    "flag-red": "#c1272d",
    "flag-green": "#006233",
    // The calligraphy artwork (Figma: art/…). The panel and mandala are a
    // shade darker than the page; the letters keep the original picture's
    // date-brown and reds.
    "art-calligraphy-panel": "#e9dcc9",
    "art-mandala": "#e6d9c7",
    "art-calligraphy": "#5f4835",
    "art-letter-highlight": "#a8140c",
    "art-letter": "#6e0605",
    "art-letter-shadow": "#3a0102",
  },
  // Chefchaouen at night: deep indigo, whitewash text, pale door blue.
  dark: {
    background: "#0e1a2e",
    foreground: "#eaf1fb",
    card: "#15243d",
    "card-foreground": "#eaf1fb",
    popover: "#15243d",
    "popover-foreground": "#eaf1fb",
    primary: "#8db8f2",
    "primary-foreground": "#0b1a33",
    secondary: "#1f3354",
    "secondary-foreground": "#eaf1fb",
    muted: "#1a2b47",
    "muted-foreground": "#a9bcd8",
    accent: "#22395e",
    "accent-foreground": "#eaf1fb",
    destructive: "#e57c86",
    link: "#a9cbff",
    info: "#1b2f52",
    "info-foreground": "#cfe0fa",
    success: "#12352a",
    "success-foreground": "#a7e3c4",
    danger: "#3b1a22",
    "danger-foreground": "#f6b4be",
    border: "#2a4066",
    input: "#5876a6",
    ring: "#8db8f2",
    "chart-1": "#8db8f2",
    "chart-2": "#e0b864",
    "chart-3": "#7fc8b5",
    "chart-4": "#c9a6e8",
    "chart-5": "#f09a7a",
    sidebar: "#0a1424",
    "sidebar-foreground": "#eaf1fb",
    "sidebar-primary": "#8db8f2",
    "sidebar-primary-foreground": "#0b1a33",
    "sidebar-accent": "#16253f",
    "sidebar-accent-foreground": "#eaf1fb",
    "sidebar-border": "#1f3152",
    "sidebar-ring": "#8db8f2",
    // The flag in the logo, the same in both themes.
    "flag-red": "#c1272d",
    "flag-green": "#006233",
    // The calligraphy artwork. The panel and mandala are a shade lighter than
    // the page; the letters become sand and coral, which stay readable on
    // indigo where the original deep reds would vanish.
    "art-calligraphy-panel": "#16253f",
    "art-mandala": "#1c2c48",
    "art-calligraphy": "#d9c7ae",
    "art-letter-highlight": "#f47a69",
    "art-letter": "#e65a48",
    "art-letter-shadow": "#d2483a",
  },
}

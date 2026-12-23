/** localStorage key holding the saved theme ("light" | "dark"); read before paint in app/layout.tsx.
 *  Kept in its own module so client code (lib/theme.ts, on /r) doesn't pull in the whole palette. */
export const THEME_KEY = "theme";

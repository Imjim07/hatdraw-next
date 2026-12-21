// Tailwind CSS v4, used only by the organiser dashboard (app/dashboard/dashboard.css).
// The plugin leaves any stylesheet without Tailwind at-rules untouched, so app/globals.css
// and the rest of the site's plain CSS pass straight through (Turbopack's Lightning CSS
// still handles prefixing and minifying everywhere).
const config = { plugins: { "@tailwindcss/postcss": {} } };
export default config;

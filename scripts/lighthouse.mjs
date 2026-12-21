// Lighthouse scores for the main pages, phone and desktop: `npm run lighthouse`
// (after `npm run build`). Starts its own server on :3211 with every external service
// blanked (no real database, email or payments), audits each page, prints a table and
// writes the HTML reports to lighthouse/ (gitignored), then stops the server.
//   npm run lighthouse -- / /pricing      only these pages
//   LH_PORT=3000 npm run lighthouse       audit a server that's already running instead
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";

const PAGES = process.argv.slice(2).length ? process.argv.slice(2) : ["/", "/pricing", "/offers", "/gifts", "/draw", "/ajo"];
const OWN = !process.env.LH_PORT;
const PORT = process.env.LH_PORT || "3211";
const BASE = `http://localhost:${PORT}`;
const MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

let server;
if (OWN) {
  if (!existsSync(".next/BUILD_ID")) { console.error("No build: run `npm run build` first."); process.exit(1); }
  server = spawn("npx", ["next", "start", "-p", PORT], {
    env: { ...process.env, DRAW_SECRET: "lighthouse-only-draw-secret", SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "", SUPABASE_ANON_KEY: "", RESEND_API_KEY: "", PAYSTACK_SECRET_KEY: "", AJO_STORE: "memory" },
    stdio: "ignore", detached: true,
  });
}
const stop = () => { if (server) try { process.kill(-server.pid); } catch {} };
process.on("exit", stop);

for (let i = 0; ; i++) {
  try { if ((await fetch(BASE)).ok) break; } catch {}
  if (i > 60) { console.error(`Server at ${BASE} didn't start.`); process.exit(1); }
  await new Promise((r) => setTimeout(r, 500));
}

const chrome = await chromeLauncher.launch({
  chromePath: process.env.CHROME_PATH || (existsSync(MAC_CHROME) ? MAC_CHROME : undefined),
  chromeFlags: ["--headless=new", "--no-first-run"],
});
mkdirSync("lighthouse", { recursive: true });
const rows = [];
try {
  for (const path of PAGES) {
    for (const form of ["mobile", "desktop"]) {
      const config = form === "desktop" ? (await import("lighthouse/core/config/desktop-config.js")).default : undefined;
      const r = await lighthouse(BASE + path, { port: chrome.port, output: "html", logLevel: "error" }, config);
      const c = r.lhr.categories, a = r.lhr.audits, pct = (x) => Math.round((x?.score ?? 0) * 100);
      const name = `${path === "/" ? "home" : path.slice(1).replace(/\W+/g, "-")}-${form}`;
      writeFileSync(`lighthouse/${name}.html`, r.report);
      rows.push({
        page: path, form, perf: pct(c.performance), a11y: pct(c.accessibility), best: pct(c["best-practices"]), seo: pct(c.seo),
        LCP: a["largest-contentful-paint"].displayValue, TBT: a["total-blocking-time"].displayValue, CLS: a["cumulative-layout-shift"].displayValue,
      });
      console.log(`done ${path} ${form}`);
    }
  }
} finally {
  await chrome.kill();
  stop();
}
console.table(rows);
console.log("Reports: lighthouse/*.html");

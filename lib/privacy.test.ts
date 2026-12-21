import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });

describe("Secret Santa stays stateless", () => {
  // Every console call in the draw, reveal and dashboard code, with its arguments.
  const calls = ["app/api/draw", "app/api/reveal", "app/api/gift-ready", "app/api/dashboard", "lib/tracking"].flatMap(files).filter((f) => !f.endsWith(".test.ts")).flatMap((f) =>
    [...readFileSync(f, "utf8").matchAll(/console\.(log|info|warn|error|debug)\(([^;]*)\)/g)].map((m) => ({ f, args: m[2] })));

  it("never logs the body, names, tokens or the decrypted payload", () => {
    for (const c of calls) expect(c.args, c.f).not.toMatch(/\b(body|names?|people|tokens?|payload|data|givers?|pairs?|req)\b/i);
  });

  it("never writes Santa data to a database", () => {
    for (const f of ["app/api/draw", "app/api/reveal"].flatMap(files)) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(/supabase|\.insert\(|\.from\(/i);
    }
  });
});

describe("The organiser dashboard's tables", () => {
  // "We don't keep your list. Even you can't see who got who."
  const sql = readFileSync("supabase/migrations/20261221000000_draw_tracking.sql", "utf8").replace(/--.*$/gm, "");
  const columns = (t: string) => sql.match(new RegExp(`create table (?:public\\.)?${t} \\(([\\s\\S]*?)\\n\\);`))![1];

  it("hold positions and times only: no names, matches, tokens or links", () => {
    for (const t of ["draws", "draw_status"]) {
      expect(columns(t), t).not.toMatch(/name|email|phone|token|url|link_url|giver|receiver|recipient|pair|match|event|budget|place|where/i);
    }
    expect(columns("draws")).toMatch(/organiser_key_hash/);
    expect(columns("draw_status")).toMatch(/link_index/);
  });

  it("are closed to the browser (RLS on, no anon or signed-in access)", () => {
    for (const t of ["draws", "draw_status"]) {
      expect(sql, t).toMatch(new RegExp(`alter table (?:public\\.)?${t} enable row level security`, "i"));
      expect(sql, t).toMatch(new RegExp(`revoke all on (?:table )?(?:public\\.)?${t} from anon, authenticated`, "i"));
    }
  });
});

describe("Paystack records", () => {
  it("have no email, name or card column in the payment and pass tables", () => {
    const sql = readdirSync("supabase/migrations").filter((f) => f >= "20261121").map((f) => readFileSync(join("supabase/migrations", f), "utf8")).join("\n");
    for (const t of ["payments", "year_passes"]) {
      const body = sql.match(new RegExp(`create table ${t} \\(([\\s\\S]*?)\\n\\);`))![1];
      expect(body, t).not.toMatch(/email|name|card|phone/i);
    }
  });
  it("are written without any email", () => {
    for (const f of ["lib/payments.ts", "lib/paywall.ts", "app/api/pay/start/route.ts", "app/api/paystack/webhook/route.ts", "app/api/pass/issue/route.ts"]) {
      const src = readFileSync(f, "utf8").replace(/\/\/.*$/gm, "");
      expect(src, f).not.toMatch(/\bemail\b/i);
    }
  });
});

// The giveaway picker's entry list, worked out in the browser (the list never goes to the
// server). Pure functions, shared by the setup page (/giveaway), the result page's "Check this
// draw" (/g/[id]) and the tests.
//
// An entry is either an @handle (lowercased, as Instagram, TikTok and X treat them) or a name
// (trimmed, inner spaces collapsed, NFC). The final list is sorted by code unit (plain `<`, not
// localeCompare, so every browser sorts it the same way) and that sorted list is what gets
// fingerprinted and drawn from.

/** Letters, numbers, "." and "_" after an @. Instagram allows 30 characters; we allow a few more. */
const HANDLE = /@([\p{L}\p{N}._]{1,40})/gu;

/** "@Ada.Obi." → "@ada.obi" (a full stop after a handle ends the sentence, not the handle). */
export function normaliseHandle(raw: string): string {
  return "@" + raw.replace(/^@/, "").toLowerCase().replace(/\.+$/, "");
}

/** One entry as typed or as read from a file: a handle if it starts with @, else a name. */
export function normaliseEntry(raw: string): string {
  const s = raw.normalize("NFC").replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (/^@[\p{L}\p{N}._]+$/u.test(s)) return normaliseHandle(s);
  return s.slice(0, 80);
}

/** Every @handle in pasted comments. With a keyword, only lines that contain it (any case) count. */
export function extractHandles(text: string, keyword = ""): string[] {
  const k = keyword.trim().toLowerCase();
  const out: string[] = [];
  for (const line of text.normalize("NFC").split(/\r?\n/)) {
    if (k && !line.toLowerCase().includes(k)) continue;
    for (const m of line.matchAll(HANDLE)) {
      const h = normaliseHandle(m[1]);
      if (h.length > 1) out.push(h);
    }
  }
  return out;
}

/** Typed names, one per line (a leading "1." or "2)" numbering is dropped). */
export function parseLines(text: string): string[] {
  return text.split(/\r?\n/).map((l) => normaliseEntry(l.replace(/^\s*\d+[.)-]\s+/, ""))).filter(Boolean);
}

/** The key two entries are "the same person" by: any case, with or without the @. */
const sameKey = (e: string) => e.replace(/^@/, "").toLowerCase();

/** Handles and names to leave out, comma or newline separated ("@myshop, @staff1"). */
export function parseExclusions(text: string): Set<string> {
  return new Set(text.split(/[,\n]/).map((s) => normaliseEntry(s)).filter(Boolean).map(sameKey));
}

/** Code-unit order, the same in every browser and in Node. */
export const byCodeUnit = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export type Cleaned = {
  /** Entries found, before anything is removed. */
  found: number;
  /** After removing duplicates (equal to `found` when that rule is off). */
  afterDuplicates: number;
  /** How many the exclusions removed. */
  excluded: number;
  /** The final list, sorted: what is fingerprinted and drawn from. */
  list: string[];
};

/**
 * Applies the rules: duplicates (same entry in any case; the one kept is the first in sorted
 * order, so the result doesn't depend on the order they were pasted in), then exclusions.
 */
export function cleanEntries(entries: string[], opts: { dedupe: boolean; exclude?: Set<string> }): Cleaned {
  const all = entries.map(normaliseEntry).filter(Boolean).sort(byCodeUnit);
  let list = all;
  if (opts.dedupe) {
    const seen = new Set<string>();
    list = all.filter((e) => { const k = sameKey(e); if (seen.has(k)) return false; seen.add(k); return true; });
  }
  const afterDuplicates = list.length;
  if (opts.exclude?.size) list = list.filter((e) => !opts.exclude!.has(sameKey(e)));
  return { found: all.length, afterDuplicates, excluded: afterDuplicates - list.length, list };
}

/** A list as someone pastes it back to check a draw: one entry per line, any order. */
export function listFromText(text: string): string[] {
  return text.split(/\r?\n/).map((l) => l.normalize("NFC").trim()).filter(Boolean).sort(byCodeUnit);
}

/** The file a vendor shares so followers can check the draw (one entry per line). */
export const listFile = (list: string[]) => list.join("\n") + "\n";

// ---- CSV ----
/** Rows of a CSV (commas or semicolons, quoted fields with "" escapes, CRLF or LF). */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === sep) { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((f) => f.trim()));
}

/** One column of a table, skipping the first row when it holds the headings. */
export function columnValues(rows: string[][], col: number, hasHeader: boolean): string[] {
  return rows.slice(hasHeader ? 1 : 0).map((r) => r[col] ?? "").map(normaliseEntry).filter(Boolean);
}

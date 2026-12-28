// "Add from screenshots": turning the text read from screenshots into entries. Pure functions,
// shared by the import panel (components/ImportFromScreenshots.tsx) and the tests. The images
// and the text read from them stay in the browser; nothing here talks to the network.
//
// Two modes:
// - comments (giveaway): Instagram/TikTok comment threads. The entry is the commenter's
//   username (the first word of a comment's header line) or an @handle starting a line; the
//   comment's text is kept with it so the keyword rule still works.
// - names (Secret Santa, contribution turns, birthday buddy): one name per line, as in a
//   WhatsApp message, a notes app or a printed list. Optionally a date on the same line.

/** A line as the reader gave it: its text and how sure it was (0–100). */
export type OcrLine = { text: string; confidence: number; words?: { text: string; confidence: number }[] };
/** The lines read from one screenshot. */
export type OcrPage = { lines: OcrLine[] };

export type ExtractMode = "comments" | "names";
export type Entry = {
  /** "@tolu_k" in comments mode, "Tolu Bello" in names mode. */
  value: string;
  /** Comments mode: the comment's text (for the keyword rule). */
  text?: string;
  /** Names mode with dates: "14 March" as read, or "" when unsure. */
  date?: string;
  /** False when the reader was less sure: the review step highlights it. */
  sure: boolean;
  /** Which screenshot it came from (0-based). */
  shot: number;
};

/** Below this, a line is "less sure" (Tesseract's 0–100 confidence). */
export const SURE_AT = 75;

// ---- interface text ----

/** Time stamps the apps print next to a comment: 2h, 3d, 1w, 5m, 12s, 2y, 3 h, 4d ago, 1-12. */
const TIME = /^(?:\d{1,3}\s?(?:s|m|h|d|w|y|mo|min|mins|hr|hrs|wk|wks|sec|secs)(?:\s?ago)?|just now|now|yesterday|\d{1,2}-\d{1,2}(?:-\d{2,4})?)$/i;
/** A clock time, as WhatsApp prints it: 10:42, 10:42 PM, 22:05. */
const CLOCK = /^\d{1,2}[:.]\d{2}\s?(?:[ap]\.?m\.?)?$/i;
/** Whole lines that are app interface, not comments or names. */
const UI_LINE = [
  /^reply$/i, /^replies$/i, /^see translation$/i, /^see original$/i, /^translate$/i, /^hide replies$/i,
  /^view (?:all )?(?:\d+ )?(?:more )?(?:replies|reply|comments?)/i, /^[-—–_\s]*view \d+ more/i, /^(?:—|-)+\s*view/i,
  /^liked by\b/i, /^\d[\d,.]*\s?k?\s?likes?$/i, /^likes?$/i, /^hidden comments?\b/i, /^view hidden comments?\b/i,
  /^edited$/i, /^pinned\b/i, /^author$/i, /^creator$/i, /^follow$/i, /^following$/i, /^message$/i,
  /^comments?$/i, /^\d[\d,.]*\s?k?\s?comments?$/i, /^add a comment/i, /^add comment/i, /^type a message$/i,
  /^today$/i, /^yesterday$/i, /^forwarded$/i, /^this message was deleted$/i, /^you deleted this message$/i,
  /^read more$/i, /^more$/i, /^send$/i, /^share$/i, /^save$/i, /^original audio\b/i,
  /^\d+\s?(?:new )?messages?$/i, /^online$/i, /^last seen\b/i, /^typing/i,
];
/** Words the apps print on a comment's header line, after the username. */
const HEADER_TAIL = /^(?:author|creator|edited|pinned|verified|follow|·|•|-|—)$/i;
/** Interface words that look like usernames on their own. */
const NOT_A_USERNAME = new Set([
  "reply", "replies", "edited", "author", "creator", "pinned", "follow", "following", "message", "comments", "comment",
  "likes", "like", "today", "yesterday", "more", "send", "share", "save", "translate", "online", "forwarded", "view",
]);

/** True for a line that is interface text, a time stamp, or has no letters at all (emoji only). */
export function isInterfaceText(line: string): boolean {
  const s = line.replace(/\s+/g, " ").trim();
  if (!s) return true;
  if (!/[\p{L}]/u.test(s)) return true; // emoji only, hearts, counts, punctuation
  if (TIME.test(s) || CLOCK.test(s)) return true;
  // "Reply  See translation", "2h  Reply", "12 likes  Reply": every part is interface
  const parts = s.split(/\s{2,}|\s[·•]\s|\s(?=Reply\b)|(?<=\bReply)\s/i).map((x) => x.trim()).filter(Boolean);
  return parts.every((p) => TIME.test(p) || CLOCK.test(p) || UI_LINE.some((r) => r.test(p)) || !/[\p{L}]/u.test(p));
}

// ---- comments mode ----

/** Instagram usernames: letters, numbers, "." and "_", up to 30 characters. */
const USERNAME = /^@?([A-Za-z0-9._]{1,30})$/;
/** OCR noise around a username: a verified tick read as "©" or "@" at the end, a stray bullet. */
const tidyToken = (t: string) => t.replace(/^[•·*\-–—"'“‘(]+/, "").replace(/[,:;!?"'”’)©®]+$/, "").replace(/\.+$/, "");

/** "Tolu_K" → "@tolu_k". Null if it can't be a username. */
export function usernameFrom(token: string): string | null {
  const m = USERNAME.exec(tidyToken(token));
  if (!m) return null;
  const u = m[1].toLowerCase();
  if (!/[a-z]/.test(u) || NOT_A_USERNAME.has(u)) return null;
  return "@" + u;
}
/** A username that couldn't be an ordinary word: has a ".", "_" or a digit. */
const looksLikeHandle = (h: string) => /[._\d]/.test(h.slice(1));

/** Bits the reader makes of icons: the verified tick ("&", "#&", "%", "©"), the pin, the avatar ("Gs", "7", "A)"). */
const isJunk = (t: string) => t.length <= 2 || !/\p{L}{2}/u.test(t) || /^[^\p{L}\p{N}]+$/u.test(t);
/** A time stamp as the reader gives it, noise and all: "6w", "%6w", "(2h", and "6w" misread as "ow". */
const isTime = (t: string) => TIME.test(t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")) || /^[o0]w$/i.test(t);
/** The time stamp glued to a username ending in "_" or ".": "soltwins_6w" → ["soltwins_", "6w"]. */
const GLUED = /^(.*[A-Za-z0-9][._])(\d{1,3}[smhdwy])$/;

type Header = { handle: string; timed: boolean; glued: boolean; owner: boolean };
/**
 * A comment's header line: "[avatar junk] username [tick] 6w [labels]". The time stamp anchors
 * it: the username is the token before it (ticks and icons in between are skipped), and
 * everything before the username is avatar junk. Without a time stamp, only a line that is the
 * username alone (TikTok) or "@handle …" counts, and the caller decides.
 */
export function parseHeader(tokens: string[]): Header | null {
  const owner = tokens.some((w) => /^(?:author|creator)$/i.test(w));
  let ts = tokens.filter((t) => !HEADER_TAIL.test(t) || /^(?:author|creator)$/i.test(t));
  let glued = false;
  let ti = ts.findIndex(isTime);
  if (ti < 0) {
    const g = ts.findIndex((t) => GLUED.test(t));
    if (g >= 0) { const m = GLUED.exec(ts[g])!; ts = [...ts.slice(0, g), m[1], m[2], ...ts.slice(g + 1)]; ti = g + 1; glued = true; }
  }
  if (ti < 1) return null;
  // after the time: only icons and labels ("Author", the pin)
  if (!ts.slice(ti + 1).every((t) => isJunk(t) || /^(?:author|creator|edited|pinned)$/i.test(t))) return null;
  let ui = ti - 1;
  while (ui >= 0 && (isJunk(ts[ui]) || /^(?:author|creator)$/i.test(ts[ui])) && !usernameFrom(ts[ui])?.slice(2)) ui--;
  if (ui < 0) return null;
  const handle = usernameFrom(ts[ui]);
  if (!handle) return null;
  // before the username: avatar junk only (at most two bits), or it's a sentence that mentions a time
  const before = ts.slice(0, ui);
  if (before.length > 2 || !before.every(isJunk)) return null;
  return { handle, timed: true, glued, owner };
}

/**
 * The main part of a line as read from a screenshot: the reader keeps wide gaps, and what sits
 * far to the right of a comment is the like button and its count ("Q", "♡ 12"). A one- or
 * two-character token before a username is the round profile picture read as "O", "@" or "a".
 */
function mainPart(raw: string): string {
  const parts = raw.normalize("NFC").trim().split(/\s{3,}/);
  const junk = (p: string) => p.length <= 3 || !/\p{L}{2}/u.test(p);
  while (parts.length > 1 && junk(parts[parts.length - 1])) parts.pop();
  if (parts.length > 1 && junk(parts[0])) parts.shift();
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

/** Comment threads → one entry per comment (commenter) and per @handle that starts a line. */
export function extractComments(pages: OcrPage[]): Entry[] {
  const out: Entry[] = [];
  pages.forEach((page, shot) => {
    let current: Entry | null = null;
    // A comment cut off at the screenshot's edge has no text: marked to check, since the
    // keyword rule would otherwise leave that person out without anyone noticing.
    const close = () => { if (current) { current.text = (current.text ?? "").trim(); if (!current.text) current.sure = false; out.push(current); current = null; } };
    // True straight after "Reply", a time stamp or a "View replies" line: where a new comment starts.
    let afterUi = true;
    for (const { text: raw, confidence, words } of page.lines) {
      const line = mainPart(raw);
      if (isInterfaceText(line)) { afterUi = true; continue; }
      const startsComment = afterUi;
      afterUi = false;
      let tokens = line.split(" ");
      const parsed = parseHeader(tokens);
      // The profile picture read as a letter before a lone username: "O tolu_k"
      if (!parsed && tokens.length > 1 && /^(?:[^\p{L}\p{N}]{1,2}|\p{L})$/u.test(tokens[0]) && usernameFrom(tokens[1])) tokens = tokens.slice(1);
      const [first, ...rest] = tokens;
      const handle = parsed?.handle ?? usernameFrom(first);
      const hasTime = !!parsed;
      // Without a time stamp, a header is the username alone on its line (TikTok), and only
      // where a comment can start: at the top, or after "Reply" or a time stamp. Not in the
      // middle of a comment ("answer" wrapping onto its own line) or straight after a header
      // whose comment hasn't come yet (that line is the comment: "DONE").
      const cur = current as Entry | null;
      // (Three characters at least: a stray "g" or "of" near a photo isn't a username.)
      const lone = !parsed && !!handle && handle.length > 3 && rest.length === 0 && startsComment && (!cur || !!cur.text?.trim());
      const header = !!parsed || lone;
      const atStart = !parsed && first.startsWith("@") && first.length > 1 && !!handle;
      // The post's caption: the owner's header carries "Author"/"Creator". Leave it out.
      const owner = parsed?.owner ?? false;
      if (handle && (header || atStart)) {
        close();
        if (owner) continue;
        // How sure: the username's own word if the reader gave words, else the whole line.
        const word = words?.find((w) => usernameFrom(w.text) === handle);
        const conf = word?.confidence ?? confidence;
        const sure = conf >= SURE_AT && !parsed?.glued && (atStart || looksLikeHandle(handle) || hasTime);
        current = { value: handle, text: header ? "" : rest.join(" "), sure, shot };
      } else if (current) {
        const c: Entry = current;
        c.text = `${c.text ?? ""} ${line}`;
      }
    }
    close();
  });
  return out;
}

// ---- names mode ----

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTHS.map((m) => `${m}|${m.slice(0, 3)}`).join("|")})\\.?\\b|\\b(${MONTHS.map((m) => `${m}|${m.slice(0, 3)}`).join("|")})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, "i");
const NUMERIC_DATE = /\b(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?\b/;
const title = (m: string) => { const i = MONTHS.findIndex((x) => x.startsWith(m.toLowerCase().slice(0, 3))); return i < 0 ? "" : MONTHS[i][0].toUpperCase() + MONTHS[i].slice(1); };

/** "Tolu - 14 March" → { rest: "Tolu", date: "14 March" }; "Tolu 14/03" → "14 March" (day first). */
export function splitDate(line: string): { rest: string; date: string } {
  const m = MONTH.exec(line);
  if (m) {
    const day = Number(m[1] ?? m[4]), month = title(m[2] ?? m[3]);
    const date = day >= 1 && day <= 31 && month ? `${day} ${month}` : "";
    return { rest: (line.slice(0, m.index) + line.slice(m.index + m[0].length)), date };
  }
  const n = NUMERIC_DATE.exec(line);
  if (n) {
    const day = Number(n[1]), month = Number(n[2]);
    const date = day >= 1 && day <= 31 && month >= 1 && month <= 12 ? `${day} ${title(MONTHS[month - 1])}` : "";
    return { rest: line.slice(0, n.index) + line.slice(n.index + n[0].length), date };
  }
  return { rest: line, date: "" };
}

/** Numbering, bullets, extra spaces and trailing punctuation off a name: "1. Ada Obi," → "Ada Obi". */
export function tidyName(line: string): string {
  return line.normalize("NFC")
    .replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D]/gu, "") // emoji
    .replace(/^\s*(?:\(?\d{1,3}[.)\]:-]|\d{1,3}\s(?=\p{L})|[-–—•·*▪◦●○■□>+~]|\[\s?\]|☐|✅|✔️?)\s*/u, "")
    .replace(/\s+/g, " ")
    .replace(/[\s,.;:!?\-–—•·*|/\\]+$/u, "")
    .replace(/^[\s,.;:!?\-–—•·*|"'“”]+/u, "")
    .trim();
}

/** A list of names → one entry per name-like line. With `dates`, a date on the line is kept apart. */
/** "1. Ada", "2) Tolu", "- Kemi", "• Bola": a line of a numbered or bulleted list. */
const LISTED = /^\s*(?:\(?\d{1,3}[.)\]:-]\s*\S|[-–—•·*▪◦●○■□]\s+\S|\[\s?\]|☐)/u;

export function extractNames(pages: OcrPage[], opts: { dates?: boolean } = {}): Entry[] {
  const out: Entry[] = [];
  pages.forEach((page, shot) => {
    // A numbered or bulleted list (3 lines or more): only its lines count. The chat's title,
    // the sender's name and "add your name if you're in" around it are left out.
    const listed = page.lines.filter((l) => LISTED.test(l.text));
    const lines = listed.length >= 3 ? listed : page.lines;
    for (const { text: raw, confidence } of lines) {
      // A line can hold several names: "Ada, Tolu, Kemi"
      const pieces = raw.split(/[,;]|\s{3,}/);
      for (const piece of pieces) {
        let line = piece.normalize("NFC").replace(/\s+/g, " ").trim();
        if (isInterfaceText(line)) continue;
        let date = "";
        if (opts.dates) { const s = splitDate(line); line = s.rest; date = s.date; }
        // A WhatsApp time stamp and ticks at the end of a message: "Kemi 10:42 ✓✓"
        line = line.replace(/\s\d{1,2}[:.]\d{2}\s?(?:[ap]\.?m\.?)?\s*[✓✔√/]*\s*$/i, "");
        const name = tidyName(line);
        if (!name || !/\p{L}/u.test(name)) continue;
        const words = name.split(" ");
        // A sentence, not a name ("Please add your names below")
        if (words.length > 5 || name.length > 40) continue;
        if (words.length === 1 && (NOT_A_USERNAME.has(name.toLowerCase()) || name.length < 2)) continue;
        // Digits or odd symbols inside a name usually mean a misread letter.
        const odd = /[\d@#$%^&*=<>{}[\]|\\~]/.test(name);
        out.push({ value: name.slice(0, 40), sure: confidence >= SURE_AT && !odd, shot, ...(opts.dates ? { date } : {}) });
      }
    }
  });
  return out;
}

// ---- merging ----

/** The key two entries are "the same" by: any case, with or without the @, spaces collapsed. */
export const sameKey = (v: string) => v.normalize("NFC").replace(/^@/, "").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Everything from all the screenshots, duplicates removed (overlapping screenshots repeat the
 * same comments). The first one is kept; it is marked sure if any copy was read surely, and
 * keeps the longest comment text.
 */
export function mergeEntries(entries: Entry[]): { entries: Entry[]; duplicates: number } {
  const byKey = new Map<string, Entry>();
  for (const e of entries) {
    const k = sameKey(e.value);
    if (!k) continue;
    const had = byKey.get(k);
    if (!had) { byKey.set(k, { ...e }); continue; }
    had.sure ||= e.sure;
    if ((e.text?.length ?? 0) > (had.text?.length ?? 0)) had.text = e.text;
    if (!had.date && e.date) had.date = e.date;
  }
  const kept = [...byKey.values()];
  return { entries: kept, duplicates: entries.filter((e) => sameKey(e.value)).length - kept.length };
}

/** Runs the mode's extractor over every screenshot and merges the result. */
export function extract(pages: OcrPage[], mode: ExtractMode, opts: { dates?: boolean } = {}) {
  return mergeEntries(mode === "comments" ? extractComments(pages) : extractNames(pages, opts));
}

/** A screenshot that gave almost no text: under 2 lines with letters, or very unsure overall. */
export function readPoorly(page: OcrPage): boolean {
  const lines = page.lines.filter((l) => /\p{L}{2}/u.test(l.text));
  if (lines.length < 2) return true;
  const mean = lines.reduce((a, l) => a + l.confidence, 0) / lines.length;
  return mean < 45;
}

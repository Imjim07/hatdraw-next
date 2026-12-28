import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COLORS } from "./brand";
import { BRAND } from "@/lib/config";
import { contrast } from "@/lib/contrast";
import { HERO_CHAT, HERO_IMAGE, landing } from "@/lib/copy/landing";
import { BUBBLE_IN, CHAT_START, CLEAR, HOLD, PAUSE, REPLAY_START, chatTimeline } from "@/lib/heroChat";

describe("the hero's group chat", () => {
  const steps = chatTimeline(HERO_CHAT);

  it("shows 'typing…' for 0.9–1.3s before each message from someone else, and never before yours", () => {
    HERO_CHAT.forEach((m, i) => {
      const typing = steps.find((s) => "typing" in s && s.typing === i);
      const show = steps.find((s) => "show" in s && s.show === i)!;
      if (m.side === "right") expect(typing, m.id).toBeUndefined();
      else {
        expect(typing, m.id).toBeDefined();
        expect(show.at - typing!.at, m.id).toBeGreaterThanOrEqual(900);
        expect(show.at - typing!.at, m.id).toBeLessThanOrEqual(1300);
      }
    });
  });

  it("plays in order, after the words on the left, with time to read each message and the end", () => {
    const shows = steps.filter((s) => "show" in s).map((s) => ("show" in s ? s.show : -1));
    expect(shows).toEqual(HERO_CHAT.map((_, i) => i));
    expect(steps[0].at).toBe(CHAT_START);
    steps.slice(1).forEach((s, i) => expect(s.at).toBeGreaterThan(steps[i].at));
    // about 250 words a minute: a second for the shortest line before anything new arrives
    expect(PAUSE).toBeGreaterThanOrEqual(1000);
    const end = steps[steps.length - 1].at + BUBBLE_IN;
    expect(end).toBeGreaterThanOrEqual(7000);
    expect(end).toBeLessThanOrEqual(10_000);
    // the finished chat stays up long enough to read all of it, and a whole loop stays under 16s
    expect(HOLD).toBeGreaterThanOrEqual(4000);
    expect(end - BUBBLE_IN + HOLD + CLEAR + REPLAY_START).toBeLessThanOrEqual(16_000);
  });

  it("has what each bubble needs", () => {
    expect(new Set(HERO_CHAT.map((m) => m.id)).size).toBe(HERO_CHAT.length);
    for (const m of HERO_CHAT) {
      expect(m.initials, m.id).toMatch(/^\p{Lu}{1,2}$/u);
      if (m.kind === "link-card") expect([m.card.title, m.card.site].every(Boolean), m.id).toBe(true);
      else expect(m.text.trim(), m.id).not.toBe("");
    }
    // the organiser shares a link to this site
    expect(HERO_CHAT.some((m) => m.side === "right" && m.kind === "link-card" && m.card.site === BRAND.domain)).toBe(true);
  });

  it("has a caption for screen readers, and a photo that exists", () => {
    expect(landing.chat.caption).toContain(BRAND.name);
    expect(existsSync(`public${HERO_IMAGE.src}`)).toBe(true);
  });

  it("describes the photo once a real one replaces the placeholder", () => {
    if (/placeholder/.test(HERO_IMAGE.src)) expect(HERO_IMAGE.alt).toBe(""); // a gradient: nothing to describe
    else expect(HERO_IMAGE.alt.length).toBeGreaterThan(10);
  });
});

// Every text in the chat against what's right behind it: the bubbles are opaque, so the photo never
// matters. The colours are set in app/globals.css (.hchat-*), the same in both themes; the brand ones
// as their tokens (var(--kdr-*), lib/brand.ts).
const CHAT_TEXT: [string, string, string][] = [
  ["message on the group's bubble", "#141A33", "#F1F0EC"],
  ["message on your bubble", COLORS.ink, COLORS.waBubble],
  ["link title on the preview", "#141A33", "#FFFFFF"],
  ["site on the preview", "#5A6470", "#FFFFFF"],
  ["initial on persimmon", COLORS.ink, COLORS.persimmon],
  ["initial on palm gold", COLORS.ink, COLORS.gold],
  ["initial on indigo", COLORS.cloud, COLORS.indigo],
  ["initial on pine", COLORS.cloud, COLORS.pine],
];
// a brand colour appears in the stylesheet as its token, anything else as its hex
const TOKEN: Record<string, string> = {
  [COLORS.indigo]: "VAR(--KDR-INDIGO)", [COLORS.cloud]: "VAR(--KDR-CLOUD)", [COLORS.persimmon]: "VAR(--KDR-PERSIMMON)",
  [COLORS.gold]: "VAR(--KDR-GOLD)", [COLORS.ink]: "VAR(--KDR-INK)", [COLORS.mist]: "VAR(--KDR-MIST)", [COLORS.pine]: "VAR(--KDR-PINE)",
  [COLORS.waBubble]: "VAR(--KDR-WA-BUBBLE)",
};

describe("the hero's group chat colours", () => {
  const css = readFileSync("app/globals.css", "utf8").toUpperCase();
  it.each(CHAT_TEXT)("%s is at least 4.5:1", (_, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
    // still the colours the stylesheet uses (change both together)
    expect(css).toContain(TOKEN[fg] ?? fg);
    expect(css).toContain(TOKEN[bg] ?? bg);
  });
});

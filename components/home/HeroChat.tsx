"use client";
// The landing hero's picture, after Partiful's hero: a made-up WhatsApp group chat over a tall
// photo card. The story (HERO_CHAT in lib/copy/landing.ts) plays on a loop while the hero is on
// screen: "typing…" before each message from someone else, then their bubble; your own messages
// just land; the finished chat stays up long enough to read, fades, and starts again (timing:
// lib/heroChat.ts). Off screen it stops; coming back, it clears and starts from the top. With
// reduced motion every message is there from the start, with no dots, no movement and no loop
// (globals.css shows them before this script has even run).
// Nothing in it scrolls, so it can never catch the page's scroll, and every message is in its
// place from the first paint (only hidden), so nothing shifts as they come in.
// It is a picture of a conversation: screen readers get the caption, not the bubbles, and the
// link card is drawn only (no link, nothing to focus).
import Image from "next/image";
import { AnimatePresence, motion, useInView, type Transition } from "framer-motion";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HERO_CHAT, HERO_IMAGE, landing, type HeroChatMessage } from "@/lib/copy/landing";
import { BUBBLE_IN, CHAT_START, CLEAR, HOLD, REPLAY_START, chatTimeline } from "@/lib/heroChat";

// Each member's profile photo, by name: public/brand/avatars/<name>.webp (Unsplash portraits,
// scripts/fetch-chat-avatars.mjs; credited in public/brand/CREDITS.md). The initials stay under it.
const avatar = (from: string) => `/brand/avatars/${from.toLowerCase()}.webp`;

const REDUCE = "(prefers-reduced-motion: reduce)";
function onReduceChange(change: () => void) {
  const m = matchMedia(REDUCE);
  m.addEventListener("change", change);
  return () => m.removeEventListener("change", change);
}
const reducedNow = () => matchMedia(REDUCE).matches;

// Avatar colours, by person, in order of first appearance.
const TONES = ["persimmon", "gold", "indigo", "pine"] as const;
const tone = new Map<string, (typeof TONES)[number]>();
for (const m of HERO_CHAT) if (!tone.has(m.from)) tone.set(m.from, TONES[tone.size % TONES.length]);

const STEPS = chatTimeline(HERO_CHAT);
const HIDDEN = { opacity: 0, y: 8, scale: 0.9 };
const SHOWN = { opacity: 1, y: 0, scale: 1 };
const ENTER: Transition = { duration: BUBBLE_IN / 1000, ease: [0.22, 1, 0.36, 1] };
const NOW: Transition = { duration: 0 };

export default function HeroChat() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduce = useSyncExternalStore(onReduceChange, reducedNow, () => false);
  const [landed, setLanded] = useState(0);   // how many messages are showing
  const [typing, setTyping] = useState(-1);  // whose "typing…" is showing
  const [clearing, setClearing] = useState(false); // the finished chat fading out
  const [round, setRound] = useState(0);     // which play of the loop this is
  const started = useRef(false);             // anything shown in this round yet?

  useEffect(() => {
    if (reduce || !inView) return;
    const timers: number[] = [];
    const at = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
    // fade what's there, empty the card, then start the next round
    const clearThen = (from: number) => {
      at(from, () => { setTyping(-1); setClearing(true); });
      at(from + CLEAR, () => { started.current = false; setLanded(0); setClearing(false); setRound((r) => r + 1); });
    };
    if (started.current) clearThen(0); // back on screen part-way through: start again from the top
    else {
      const shift = round === 0 ? 0 : REPLAY_START - CHAT_START; // only the first play waits for the words
      for (const s of STEPS) at(s.at + shift, () => {
        started.current = true;
        if ("typing" in s) setTyping(s.typing);
        else { setTyping(-1); setLanded((n) => Math.max(n, s.show + 1)); }
      });
      clearThen(STEPS[STEPS.length - 1].at + shift + HOLD);
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [reduce, inView, round]);

  const shown = reduce ? HERO_CHAT.length : landed;
  const move = reduce ? NOW : ENTER;

  return (
    <figure className="hchat" ref={ref}>
      <div className="hchat-card">
        <div className="hchat-photo">
          <Image src={HERO_IMAGE.src} alt={HERO_IMAGE.alt} fill preload
            sizes="(min-width: 1024px) 420px, (min-width: 640px) 360px, calc(100vw - 44px)" />
        </div>
        <motion.div className="hchat-thread" aria-hidden="true" initial={false}
          animate={{ opacity: clearing ? 0 : 1 }} transition={clearing ? { duration: CLEAR / 1000, ease: "easeOut" } : NOW}>
          {HERO_CHAT.map((m, i) => {
            const first = i === 0 || HERO_CHAT[i - 1].from !== m.from;
            const isIn = m.side === "left";
            const on = i < shown;
            const dots = !reduce && !on && typing === i;
            return (
              <div key={m.id} className={`hchat-msg ${isIn ? "is-in" : "is-out"}${first ? " is-first" : ""}`}>
                {first
                  ? <motion.span className="hchat-av" data-tone={tone.get(m.from)} data-hchat-in=""
                      initial={HIDDEN} animate={on || dots ? SHOWN : HIDDEN} transition={on || dots ? move : NOW}>{m.initials}<Image src={avatar(m.from)} alt="" fill sizes="38px" /></motion.span>
                  : <span className="hchat-av is-blank" />}
                <div className="hchat-slot">
                  <AnimatePresence>
                    {dots && (
                      <motion.span key="dots" className="hchat-typing" initial={HIDDEN} animate={SHOWN}
                        exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={ENTER}>
                        <i /><i /><i />
                      </motion.span>
                    )}
                  </AnimatePresence>
                  <motion.div className="hchat-bubble" data-hchat-in="" initial={HIDDEN} animate={on ? SHOWN : HIDDEN} transition={on ? move : NOW}>
                    <Body m={m} />
                  </motion.div>
                </div>
              </div>
            );
          })}
        </motion.div>
      </div>
      <figcaption className="sr-only">{landing.chat.caption}</figcaption>
    </figure>
  );
}

function Body({ m }: { m: HeroChatMessage }) {
  if (m.kind !== "link-card") return <p className="hchat-text">{m.text}</p>;
  return (
    <span className="hchat-link">
        <span className="hchat-link-img">
        {/* eslint-disable-next-line @next/next/no-img-element -- the navbar's own wordmark file, already loaded */}
        <img src="/kadara-wordmark-dark.png" width={346} height={96} alt="" />
      </span>
      <span className="hchat-link-text">
        <strong>{m.card.title}</strong>
        <span>{m.card.site}</span>
      </span>
    </span>
  );
}

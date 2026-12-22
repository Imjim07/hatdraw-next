import type { HeroChatMessage } from "@/lib/copy/landing";

// The timing of the landing hero's group chat (components/home/HeroChat.tsx). The story plays on a
// loop while the hero is on screen: "typing…" before each message from someone else in the group,
// then their bubble; your own messages just land. Each message gets time to be read before the next
// one starts, the finished chat stays up for a while, then it fades and starts again. With the
// current five messages one play takes about eight and a half seconds, and a whole loop about 14.

/** The words on the left rise in first (globals.css, .hero-copy, about 0.75s); the chat waits for them. */
export const CHAT_START = 700;
/** How long "typing…" shows before each message from someone else, taken in turn. */
export const TYPING = [1100, 950, 1200] as const;
/** The pause after a message lands before the next one starts: time to read it. */
export const PAUSE = 1100;
/** How long the finished chat stays up before it fades. */
export const HOLD = 4500;
/** How long the finished chat takes to fade out. */
export const CLEAR = 500;
/** After the fade, how long the empty card waits before the story starts again. */
export const REPLAY_START = 600;
/** How long a bubble takes to come in (fade, rise 8px, grow from 0.9). */
export const BUBBLE_IN = 350;

export type ChatStep = { at: number; typing: number } | { at: number; show: number };

/** Each step of the story, in order, with its time in ms after the chat starts playing. */
export function chatTimeline(story: readonly Pick<HeroChatMessage, "side">[]): ChatStep[] {
  const steps: ChatStep[] = [];
  let t = CHAT_START, typed = 0;
  story.forEach((m, i) => {
    if (i > 0) t += PAUSE;
    if (m.side === "left") {
      steps.push({ at: t, typing: i });
      t += TYPING[typed++ % TYPING.length];
    }
    steps.push({ at: t, show: i });
  });
  return steps;
}

import { naira } from "@/lib/config";

// The reveal screen: the starch, the taps, the match and its details. Source:
// docs/copy-deck.md, "Reveal page". Loaded with the screen itself, after the page.
export const revealScreen = {
  hi: "Hi",
  before: "Your adire cloth is still covered in starch. Tap it three times to beat the adire.",
  explainer: "Adire makers beat dried starch off the cloth to reveal the pattern.",
  midTaps: (left: number) => (left === 1 ? "One more." : `Keep going, ${left} more taps.`),
  gifting: "This Christmas, you're gifting",
  keepIt: "Keep it to yourself.",
  clothLabel: (left: number) => `Tap to beat the adire, ${left} left`,
  clothOpen: (name: string) => `You're gifting ${name}`,
  preview: "preview",
  budget: "Budget",
  giftDay: "Gift day",
  where: "Where",
  daysToGo: (d: number) => (d > 1 ? `${d} days to go` : d === 1 ? "Tomorrow" : d === 0 ? "Today" : "Already passed"),
  idea: { head: "Stuck for ideas?", idle: "Spin for a gift idea", spin: "Spin", again: "Spin again" },
  seeGifts: (budget: string) => `See gifts under ${naira(budget)}`,
  fromOrganiser: "(from the organiser)",
  // Links from a tracked draw: tells the organiser's dashboard this person is sorted.
  ready: {
    ask: "Got your gift sorted? Let your organiser know.",
    button: "I've got my gift",
    done: "Nice. Your organiser can see you're ready (not who you're gifting).",
    failed: "That didn't go through. Check your connection and tap again.",
  },
};

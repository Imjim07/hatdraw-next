import { BRAND } from "../config";

// "Add from screenshots": the shared import panel on every name-entry step (Secret Santa,
// contribution turns, the giveaway picker; birthday buddy when it's built). British spelling.
// Never claims it's perfect: the organiser checks every name before it's added.
export const screenshots = {
  open: "Add from screenshots",
  title: "Add from screenshots",
  lede: "We'll read the names for you. You check them before the draw.",
  privacy: `Your screenshots stay on your phone. ${BRAND.name} never uploads them.`,
  close: "Close",
  cancel: "Cancel",
  // Upload
  dropHeading: "Choose your screenshots",
  dropLine: (max: number) => `Comment threads or a list of names. Up to ${max} at a time: PNG, JPG or WEBP.`,
  choose: "Choose screenshots",
  dropHere: "Drop the screenshots to add them",
  fileLabel: "Screenshots to read",
  tooMany: (max: number) => `That's more than ${max}. We'll read the first ${max}; add the rest after.`,
  unsupported: "This photo format isn't supported. Take a screenshot instead (screenshots are PNG).",
  notImage: (name: string) => `${name} isn't an image.`,
  // Reading
  gettingReady: "Getting ready…",
  gettingReadyHint: "The first time, this downloads the reader (about 7 MB). After that it's quicker.",
  reading: (i: number, n: number) => `Reading ${i} of ${n}…`,
  readerFailed: "We couldn't start the reader on this device. Type or paste the names instead.",
  // Review
  modes: { comments: "Comments", names: "A list of names" } as Record<"comments" | "names", string>,
  modeLabel: "What's in the screenshots",
  found: (n: number, dups: number) => `Found ${n}` + (dups ? ` · ${dups} ${dups === 1 ? "duplicate" : "duplicates"} removed` : ""),
  checkThis: "Check this one",
  unclear: "We couldn't read this one clearly. Try a sharper screenshot.",
  accents: "Accents may be missed. Check names like Ọlá or Adébáyọ̀.",
  shotLabel: (i: number) => `Screenshot ${i}`,
  fromShot: (i: number) => `From screenshot ${i}`,
  entryLabel: (i: number) => `Entry ${i}`,
  dateLabel: (i: number) => `Birthday for entry ${i}`,
  datePlaceholder: "Date (optional)",
  remove: (v: string) => `Remove ${v || "this row"}`,
  addRow: "Add a name",
  addRowPlaceholder: "Name or @handle",
  addRowButton: "Add",
  none: "We didn't find any names. Try a sharper screenshot, or switch what's in the screenshots above.",
  confirm: (n: number, mode: "comments" | "names") => (mode === "comments" ? `Use these ${n} ${n === 1 ? "entry" : "entries"}` : `Use these ${n} ${n === 1 ? "name" : "names"}`),
  more: "Read more screenshots",
  added: (n: number) => `${n} added from screenshots.`,
};

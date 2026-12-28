import { describe, expect, it } from "vitest";
import { extract, extractComments, extractNames, isInterfaceText, mergeEntries, readPoorly, splitDate, tidyName, usernameFrom, type OcrPage } from "./extract";

const page = (text: string, confidence = 92): OcrPage => ({ lines: text.split("\n").map((t) => ({ text: t, confidence })) });

describe("interface text", () => {
  it("drops buttons, time stamps, like counts and emoji-only lines", () => {
    for (const s of ["Reply", "See translation", "View 3 more replies", "—— View 12 more replies", "Liked by kemi.bakes", "24 likes", "Hidden comments",
      "2h", "3d", "1w", "Edited", "❤️🔥", "2h  Reply", "12 likes Reply", "10:42 PM", "Today", "Type a message", "♡ 12"])
      expect(isInterfaceText(s), s).toBe(true);
  });
  it("keeps real comments and names", () => {
    for (const s of ["Done! @kemi.bakes", "tolu_k 2h", "Ada Obi", "Reply me please, I want this"])
      expect(isInterfaceText(s), s).toBe(false);
  });
});

describe("comments mode", () => {
  it("usernames: letters, numbers, . and _, up to 30", () => {
    expect(usernameFrom("Tolu_K")).toBe("@tolu_k");
    expect(usernameFrom("@ada.obi.")).toBe("@ada.obi");
    expect(usernameFrom("kemi.bakes©")).toBe("@kemi.bakes");
    expect(usernameFrom("Reply")).toBeNull();
    expect(usernameFrom("1234")).toBeNull();
    expect(usernameFrom("a".repeat(31))).toBeNull();
    expect(usernameFrom("has space")).toBeNull();
  });

  it("an Instagram thread: commenter + comment, interface text dropped, the caption owner left out", () => {
    const ig = page([
      "lagos.cakes Author 3d",
      "GIVEAWAY! Comment DONE and tag 2 friends",
      "tolu_k 2h",
      "Done! @kemi.bakes @ada",
      "Reply See translation",
      "kemi.bakes 1h",
      "DONE 🙏",
      "Reply",
      "—— View 2 more replies",
      "bola99 45m",
      "I want this so bad",
      "Reply",
    ].join("\n"));
    const e = extractComments([ig]);
    expect(e.map((x) => x.value)).toEqual(["@tolu_k", "@kemi.bakes", "@bola99"]);
    expect(e[0].text).toBe("Done! @kemi.bakes @ada");
    expect(e.every((x) => x.sure)).toBe(true);
  });

  it("a plain-word username is kept but marked to check; low confidence is marked too", () => {
    const e = extractComments([{ lines: [{ text: "temi", confidence: 90 }, { text: "Done", confidence: 90 }, { text: "ada_o 2h", confidence: 40 }, { text: "Done", confidence: 90 }] }]);
    expect(e.map((x) => [x.value, x.sure])).toEqual([["@temi", false], ["@ada_o", false]]);
  });

  it("@handles at the start of a line count, with the rest as the comment", () => {
    const e = extractComments([page("@Tolu_K: DONE\n@ada thanks")]);
    expect(e.map((x) => [x.value, x.text])).toEqual([["@tolu_k", "DONE"], ["@ada", "thanks"]]);
  });
});

describe("names mode", () => {
  it("tidies numbering, bullets, spaces and trailing punctuation", () => {
    expect(tidyName("1. Ada  Obi,")).toBe("Ada Obi");
    expect(tidyName("2) Tolu.")).toBe("Tolu");
    expect(tidyName("• Kemi")).toBe("Kemi");
    expect(tidyName("- Bola -")).toBe("Bola");
    expect(tidyName("10 Femi")).toBe("Femi");
  });

  it("a WhatsApp list message and a numbered notes list", () => {
    const wa = page("Office Secret Santa list 🎅🏾\n1. Ada Obi\n2. Tolu Bello\n3. Kemi\n4. Bola Ade 10:42 PM ✓✓\nToday");
    // a numbered list: only its lines count (not the chat's title or "Today")
    expect(extractNames([wa]).map((x) => x.value)).toEqual(["Ada Obi", "Tolu Bello", "Kemi", "Bola Ade"]);
    const notes = page("Contribution\n1) Femi\n2) Ngozi,\n3) Chidi\nPlease add your names below if you want in");
    expect(extractNames([notes]).map((x) => x.value)).toEqual(["Femi", "Ngozi", "Chidi"]);
  });

  it("several names on one line, split by commas", () => {
    expect(extractNames([page("Ada, Tolu, Kemi")]).map((x) => x.value)).toEqual(["Ada", "Tolu", "Kemi"]);
  });

  it("digits inside a name or low confidence: marked to check", () => {
    const e = extractNames([{ lines: [{ text: "Ad4 Obi", confidence: 95 }, { text: "Tolu", confidence: 50 }, { text: "Kemi", confidence: 95 }] }]);
    expect(e.map((x) => x.sure)).toEqual([false, false, true]);
  });

  it("birthday dates on the same line, day first; empty when unsure", () => {
    expect(splitDate("Tolu - 14 March")).toEqual({ rest: "Tolu - ", date: "14 March" });
    expect(splitDate("Tolu 14/03").date).toBe("14 March");
    expect(splitDate("Ada Mar 3rd").date).toBe("3 March");
    expect(splitDate("Kemi 31/13").date).toBe("");
    const e = extractNames([page("Tolu - 14 March\nAda 3/7\nKemi")], { dates: true });
    expect(e.map((x) => [x.value, x.date])).toEqual([["Tolu", "14 March"], ["Ada", "3 July"], ["Kemi", ""]]);
  });

  it("keeps tone marks as read (never adds or strips them)", () => {
    expect(extractNames([page("Ọlá\nAdébáyọ̀")]).map((x) => x.value)).toEqual(["Ọlá", "Adébáyọ̀".normalize("NFC")]);
  });
});

describe("as the reader really returns them (Tesseract on phone screenshots)", () => {
  it("Instagram: the profile picture read as O or @, the like button and count after a wide gap", () => {
    const ig = page([
      "°  lagos.cakes Author - 3d", "GIVEAWAY : Comment DONE and tag 2", "friends to win a cake. Ends Friday!",
      "O  tolu_k 2h                                              Q", "Done! @kemi.bakes @ada_obi                12", "Reply See translation",
      "@   bola99 1h                                                 Q", "Done, tagged @femi_a                           1", "Reply See translation",
      "a  halima_b 12m                                        Vj",
    ].join("\n"));
    const e = extractComments([ig]);
    expect(e.map((x) => [x.value, x.text])).toEqual([["@tolu_k", "Done! @kemi.bakes @ada_obi"], ["@bola99", "Done, tagged @femi_a"], ["@halima_b", ""]]);
    // halima_b's comment is cut off at the bottom: marked to check (the keyword rule needs it)
    expect(e.map((x) => x.sure)).toEqual([true, true, false]);
  });
  it("TikTok: the username alone on its line, the time and Reply under the comment", () => {
    const tt = page(["1,204 comments", "ola.makeup                                             V,", "Donel! &@                                               3", "3h ago Reply",
      "the_real_tunde                                         Vv", "done, following already                           3", "3h ago Reply", "Add comment..."].join("\n"));
    expect(extractComments([tt]).map((x) => x.value)).toEqual(["@ola.makeup", "@the_real_tunde"]);
  });
  it("the username's own confidence decides, not the stray avatar letter's", () => {
    const e = extractComments([{ lines: [{ text: "@  tolu_k 2h", confidence: 58, words: [{ text: "@", confidence: 20 }, { text: "tolu_k", confidence: 91 }, { text: "2h", confidence: 90 }] }, { text: "Done", confidence: 90 }] }]);
    expect(e[0].sure).toBe(true);
  });
});

describe("real Instagram screenshots (the reader's output for two posts' comments)", () => {
  // Verified ticks read as "&", "#&" or "%", avatars as "Gs", "7 A)", "De", a time stamp glued to
  // a name, "6w" read as "ow", and the faded top comment misread ("mimzgirlie" → "mimzgirhie").
  const shot1: OcrPage = { lines: [
    [48, "5                                                  ~~"], [61, "173194                                        = 14"], [54, "Comments                         N74"],
    [46, "4    mimzgirhie ow"], [70, "2 great men in 1 pic @ §                                      QQ"], [93, "Reply                                                               76"],
    [83, "&  attih_soul & 6w"], [93, 'Does he know you like "God bless Africa"??? Take mic        QO'], [35, "answer #’                                                     os"], [96, "Reply"], [96, "View 13 more replies"],
    [86, "steveheadmaxter & 6w"], [90, "Wait oooo PJ is taller than Tunde?? Wow that's the            QO"], [56, "height of it 2 &"], [77, "g         S88                                             376"], [96, "Reply"], [96, "View 9 more replies"],
    [46, "7 A) isbae_u %6w"], [38, "L   The king ¢4 §                                      V)"], [95, "Reply                                                               145"], [96, "View 3 more replies"],
    [55, "De soltwins_6w"], [78, "All | see is love §                                               QQ"], [95, "Reply                                                               36"],
    [74, "imade_osawaru #& 6w"], [53, "2) Tunde don dey old 0 &5 3                                   0)"],
    [17, ".                              y       &S        -        ‘eo.       =)"], [62, "(7)    Add a comment for mazitundeednut           &9   9"],
  ].map(([confidence, text]) => ({ text: text as string, confidence: confidence as number })) };
  const shot2: OcrPage = { lines: [
    [62, "5                                                   3"], [75, "16:30                                               ll 25 4"], [55, "Comments                           N74"],
    [64, "Gs  fizz_taylor 6w"], [81, "“Mf What business does light have with Darkness € God        QO"], [86, "bless Nigeria J, J. &                                         1414"], [96, "Reply"], [95, "View 428 more replies"],
    [78, "f         my_cocogram 6w"], [77, "5   Pastor Jerry is taller than you? Wonderful &                   QQ"], [96, "Reply                                                                   1,182"], [96, "View 30 more replies"],
    [87, "drhills_ 6w"], [90, "Oga Dey lead we Dey follow §                                   QQ"], [96, "133"], [57, "          of’"], [32, "“Wer o       od"], [96, "Reply"], [95, "View 2 more replies"],
    [62, "(7)    Add a comment for mazitundeednut           &9   9"],
  ].map(([confidence, text]) => ({ text: text as string, confidence: confidence as number })) };

  it("finds every commenter in both screenshots", () => {
    const r = extract([shot1, shot2], "comments");
    expect(r.entries.map((e) => e.value)).toEqual([
      "@mimzgirhie", "@attih_soul", "@steveheadmaxter", "@isbae_u", "@soltwins_", "@imade_osawaru",
      "@fizz_taylor", "@my_cocogram", "@drhills_",
    ]);
    // the faded one and the glued one are marked to check
    expect(r.entries.filter((e) => !e.sure).map((e) => e.value)).toEqual(expect.arrayContaining(["@mimzgirhie", "@soltwins_"]));
    expect(r.entries.find((e) => e.value === "@attih_soul")!.text).toContain("God bless Africa");
  });
  it("a comment wrapping onto a line of one word isn't a new commenter", () => {
    const e = extractComments([page("attih_soul 6w\nDoes he know you like it? Take mic\nanswer\nReply\nsoltwins_ 6w\nAll I see is love")]);
    expect(e.map((x) => x.value)).toEqual(["@attih_soul", "@soltwins_"]);
  });
});

describe("merging screenshots", () => {
  it("removes duplicates across overlapping screenshots (any case, with or without @)", () => {
    const a = page("tolu_k 2h\nDone\nkemi.bakes 1h\nDONE");
    const b = page("kemi.bakes 1h\nDONE @ada\nbola99 45m\nme!", 60);
    const r = extract([a, b], "comments");
    expect(r.entries.map((x) => x.value)).toEqual(["@tolu_k", "@kemi.bakes", "@bola99"]);
    expect(r.duplicates).toBe(1);
    expect(r.entries[1].text).toBe("DONE @ada"); // the longer text is kept
    expect(r.entries[1].shot).toBe(0);
  });
  it("a name read surely in one screenshot is sure after merging", () => {
    const r = mergeEntries([{ value: "Ada", sure: false, shot: 0 }, { value: "ada", sure: true, shot: 1 }]);
    expect(r).toEqual({ entries: [{ value: "Ada", sure: true, shot: 0 }], duplicates: 1 });
  });
});

it("a screenshot with almost no text is flagged", () => {
  expect(readPoorly(page("x\n—"))).toBe(true);
  expect(readPoorly(page("Ada Obi\nTolu Bello", 30))).toBe(true);
  expect(readPoorly(page("Ada Obi\nTolu Bello"))).toBe(false);
});

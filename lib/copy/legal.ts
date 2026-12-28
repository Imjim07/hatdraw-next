import { BRAND, CONTACT, PRICING } from "@/lib/config";

// /privacy and /terms, in plain words. Written only from the facts the owner gave
// (see the Claude Code prompt of 2026-11-20); nothing here may be added without one.
// A "Draft, pending legal review" banner shows until LEGAL_REVIEWED=true.
export const legal = {
  privacy: {
    title: "Privacy",
    meta: `Privacy · ${BRAND.name}`,
    lead: "We keep as little about you as we can, and we delete it on a schedule.",
    sections: [
      { h: "Who we are", p: [`${BRAND.name} is built by ${BRAND.by} in Lagos, Nigeria.`], contact: true },
      { h: "Secret Santa", p: ["We don't store your list. Names exist only inside the private links.", "For the organiser's dashboard we store which links have been opened and marked \"I've got my gift\", by number, never by name. The names stay on the device the draw was set up on. We delete the numbers 60 days after the gift day."] },
      { h: "Ajo", p: ["We store the group name, member names, amounts, dates and swaps so the schedule works.", "We delete a group 90 days after its last turn."] },
      { h: "Emails", p: ["Only members who ask for reminders give us an email address.", "\"Stop reminders\" deletes it."] },
      { h: "Payments", p: ["Paystack handles payments. We keep the payment reference, not your card details or your email."] },
      { h: "Gifts", p: ["Vendors, not us, receive your order details on WhatsApp."] },
      { h: "Weather", p: ["We use your rough city from your connection to pick the page's weather. We don't store it."] },
      { h: "Screenshots", p: ["\"Add from screenshots\" reads names on your device. We never receive the images or the names read from them.", "For a giveaway, the result page only says that the entries came from screenshots, and how many."] },
      { h: "Visits", p: ["We use Google Tag Manager to count visits to our pages.", "It never runs on a page opened from a private link or on the organiser's dashboard, so it can't see who got who, anyone's names or anyone's ajo link."] },
      { h: "Who helps us", p: ["Resend delivers our emails. Supabase hosts our database. Google provides the visit counts."] },
      { h: "Your rights", p: ["Ask us to see or delete your data.", "The Nigeria Data Protection Act 2023 applies."], requests: true },
    ],
    general: "General questions:",
    requests: "Data requests:",
    requestSubject: "Data request",
    contact: CONTACT,
  },
  terms: {
    title: "Terms",
    meta: `Terms · ${BRAND.name}`,
    lead: `The rules for using ${BRAND.name}, in plain words.`,
    sections: [
      { h: "Draws", p: ["Draws are random and run on our server.", "We don't guarantee any outcome beyond a fair draw."] },
      { h: "Ajo", p: [`${BRAND.name} never holds, moves or guarantees ajo money.`, "Members are responsible for paying each other."] },
      { h: "Gifts", p: ["Gifts are sold by independent vendors.", "The sale is between the buyer and the vendor."] },
      { h: "Paid draws", p: ["Mid circle and Big circle payments are one-time and cover one draw."] },
      { h: "Year pass", id: "year-pass", p: [`A Year pass covers up to ${PRICING.YEAR_PASS.maxDraws} draws of up to ${PRICING.YEAR_PASS.maxPeople} people each, for 12 months from purchase, for one organiser or organisation.`, "It doesn't renew. There's no subscription."] },
      { h: "Refund policy", id: "refunds", p: [
        "Single draw: full refund if you ask before the draw is run. No refund after links have been created.",
        "Year pass: full refund within 7 days if no draws have been run with it. Otherwise no refund.",
        "How: email support with your Paystack reference.",
      ], refunds: true },
      { h: "Fair use", p: [`Don't use ${BRAND.name} for gambling, lotteries or anything illegal.`] },
    ],
    refundSubject: "Refund request: [Paystack reference]",
    contactLabel: "Contact:",
    contact: CONTACT,
  },
};

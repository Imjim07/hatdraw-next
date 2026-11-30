// SERVER ONLY. Paystack: verifying a transaction, and checking a webhook's signature.
// Paystack's responses also carry the payer's email and card details; they are never
// read, stored or logged here.
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Which Paystack keys this server has. The mode comes from the secret key itself, so there
 * is no separate switch that could be left on "free". No key: "off".
 */
export const paystackMode = (): "live" | "test" | "off" => {
  const sk = process.env.PAYSTACK_SECRET_KEY ?? "";
  if (sk.startsWith("sk_live_")) return "live";
  if (sk.startsWith("sk_test_")) return "test";
  return "off";
};

/**
 * Whether paid draws can be taken right now. Fails closed: with no keys, or with test keys
 * on the production deploy, or a public key that doesn't match the secret key's mode,
 * paid draws are refused (never given away).
 */
export function paymentsReady(): boolean {
  const mode = paystackMode();
  if (mode === "off") return false;
  if (mode === "test" && process.env.VERCEL_ENV === "production") return false;
  const pk = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY ?? "";
  return pk.startsWith(mode === "live" ? "pk_live_" : "pk_test_");
}

export type Verified = { reference: string; status: string; amountKobo: number; currency: string };

/** Asks Paystack about a reference. Null if Paystack can't be reached or doesn't know it. */
export async function verifyTransaction(reference: string): Promise<Verified | null> {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !reference) return null;
  try {
    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}` }, cache: "no-store",
    });
    if (!res.ok) return null;
    const j = await res.json();
    if (j?.status !== true || !j.data) return null;
    return { reference, status: String(j.data.status), amountKobo: Number(j.data.amount), currency: String(j.data.currency) };
  } catch {
    return null;
  }
}

/** True only for a successful NGN payment of exactly the amount the server asked for. */
export const paidExactly = (v: Verified | null, amountKobo: number) =>
  !!v && v.status === "success" && v.currency === "NGN" && v.amountKobo === amountKobo;

/** Paystack signs each webhook body with HMAC SHA-512 of the secret key (x-paystack-signature). */
export function validWebhookSignature(rawBody: string, signature: string | null, secret = process.env.PAYSTACK_SECRET_KEY): boolean {
  if (!secret || !signature) return false;
  const want = Buffer.from(createHmac("sha512", secret).update(rawBody).digest("hex"));
  const got = Buffer.from(signature);
  return want.length === got.length && timingSafeEqual(want, got);
}

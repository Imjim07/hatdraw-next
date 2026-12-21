// SERVER ONLY. Ids and keys for the organiser dashboard.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/** A draw's id: 16 URL-safe characters (96 random bits). It appears in the dashboard's URL. */
export const DRAW_ID = /^[A-Za-z0-9_-]{16}$/;
export const newDrawId = () => randomBytes(12).toString("base64url");

/** The organiser's key: 32 URL-safe characters (192 random bits). Given to the organiser once;
 *  only its SHA-256 hash is stored. */
export const ORGANISER_KEY = /^[A-Za-z0-9_-]{32}$/;
export const newOrganiserKey = () => randomBytes(24).toString("base64url");

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

/** Whether `key` is the one whose hash was stored. Constant time. */
export function keyMatches(storedHash: string, key: string): boolean {
  if (!ORGANISER_KEY.test(key) || !/^[0-9a-f]{64}$/.test(storedHash)) return false;
  return timingSafeEqual(Buffer.from(hashKey(key), "hex"), Buffer.from(storedHash, "hex"));
}

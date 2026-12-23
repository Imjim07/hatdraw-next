/** "r,g,b" for building rgba() strings on canvas. Own module so /r doesn't pull in the whole palette. */
export function rgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

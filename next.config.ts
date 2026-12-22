import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // `npm run dev` only: lets a phone on the same Wi-Fi load the dev scripts from this Mac's
  // network address (Next blocks other devices by default, so the page loads but nothing runs).
  // If the Mac's address changes, put the "Network" address `npm run dev` prints here, without
  // http:// or the port. No effect on production builds.
  allowedDevOrigins: ["192.168.1.2"],
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Gift Finder product photos, from the public gift-images bucket in Supabase Storage
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/gift-images/**" },
      // placeholder photos on the [Sample] products
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-**" },
    ],
  },
};

export default nextConfig;

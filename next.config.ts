import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Keep in sync with OPTIMIZED_HOSTS in src/components/Poster.tsx.
    remotePatterns: [
      new URL("https://image.tmdb.org/t/p/**"),
      new URL("https://res.cloudinary.com/**"),
      new URL("https://lh3.googleusercontent.com/**"),
    ],
  },
};

export default nextConfig;

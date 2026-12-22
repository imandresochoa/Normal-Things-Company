import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  devIndicators: false,
  // The home page is the scroll film, a static page in public/pelicula.
  // Film files asked for with ?v=<content hash> never change: keep them for a year.
  headers: async () => [
    {
      source: "/pelicula/:path*",
      has: [{ type: "query", key: "v" }],
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    },
  ],
  rewrites: async () => [{ source: "/", destination: "/pelicula/index.html" }],
};

export default nextConfig;

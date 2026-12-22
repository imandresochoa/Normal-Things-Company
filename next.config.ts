import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  devIndicators: false,
  // The home page is the scroll film, a static page in public/pelicula.
  rewrites: async () => [{ source: "/", destination: "/pelicula/index.html" }],
};

export default nextConfig;

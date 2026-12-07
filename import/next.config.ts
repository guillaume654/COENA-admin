import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This app lives in a sub-folder of the COENA Reserve repository: trace files from here, not from the repo root.
  outputFileTracingRoot: __dirname,
  // Lint runs from COENA Reserve's config at the repository root; this app has no ESLint setup of its own.
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    // Server actions (login) only; uploads go through /api/structurer, which reads its own body.
    serverActions: { bodySizeLimit: "1mb" },
  },
};

export default nextConfig;

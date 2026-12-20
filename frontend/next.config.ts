import type { NextConfig } from "next";

const config: NextConfig = {
  distDir: process.env.NODE_ENV === "production"
    ? (process.env.SPAMGUARD_NEXT_DIST_DIR === ".next-release" ? ".next-release" : ".next-production")
    : ".next",
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/dataset", destination: "/#eksplorasi-3d", permanent: false },
      { source: "/performa", destination: "/#performa", permanent: false },
      { source: "/cara-kerja", destination: "/#cara-kerja", permanent: false },
      { source: "/tentang", destination: "/#tentang", permanent: false },
    ];
  },
  agentRules: false,
  devIndicators: false,
  experimental: { agentUpgrade: false },
  outputFileTracingRoot: process.cwd(),
  images: { localPatterns: [{ pathname: "/api/figure/**" }] },
};

export default config;

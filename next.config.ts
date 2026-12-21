import { execFileSync } from "node:child_process";
import type { NextConfig } from "next";

function currentRevision() {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim();
  } catch {
    return "bloodwork-local";
  }
}

const nextConfig: NextConfig = {
  output: "export",
  generateBuildId: async () => process.env.GIT_COMMIT_SHA ?? currentRevision(),
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  // NEXT_DIST_DIR=.next-check builds into a separate folder, so a build check
  // never touches .next while the dev server is running (see CLAUDE.md).
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;

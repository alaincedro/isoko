/** @type {import('next').NextConfig} */
// NEXT_DIST_DIR lets a check build run without overwriting a running dev server's .next folder.
// outputFileTracingRoot: this folder is the app root (a lockfile in the home folder made Next guess wrong).
export default { outputFileTracingRoot: import.meta.dirname, distDir: process.env.NEXT_DIST_DIR || '.next', poweredByHeader: false, experimental: { serverActions: { bodySizeLimit: '12mb' } } };

/** @type {import('next').NextConfig} */
// NEXT_DIST_DIR lets a check build run without overwriting a running dev server's .next folder.
export default { distDir: process.env.NEXT_DIST_DIR || '.next', poweredByHeader: false, experimental: { serverActions: { bodySizeLimit: '12mb' } } };

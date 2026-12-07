/** @type {import('next').NextConfig} */
const nextConfig = {
  compiler: { styledComponents: true },
  async rewrites() {
    return {
      // Vercel resolves a page at /index to the site root, and Next writes
      // prerendered /index/<slug> pages to index/index/<slug>.html, which
      // Vercel can't find. So the Index table and project pages live under
      // /project-index and are served at /index. Runs before the filesystem check.
      beforeFiles: [
        { source: "/index", destination: "/project-index" },
        { source: "/index/:slug", destination: "/project-index/:slug" },
      ],
    };
  },
  async redirects() {
    return [
      { source: "/project-index", destination: "/index", permanent: true },
      { source: "/project-index/:slug", destination: "/index/:slug", permanent: true },
    ];
  },
};

export default nextConfig;

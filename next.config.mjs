/** @type {import('next').NextConfig} */
const nextConfig = {
  compiler: { styledComponents: true },
  async rewrites() {
    return {
      // Vercel resolves a page at /index to the site root, so the Index table
      // lives at /project-index and is served at /index. Runs before the
      // filesystem check; /index/<slug> is untouched.
      beforeFiles: [{ source: "/index", destination: "/project-index" }],
    };
  },
  async redirects() {
    return [{ source: "/project-index", destination: "/index", permanent: true }];
  },
};

export default nextConfig;

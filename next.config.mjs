/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  outputFileTracingRoot: process.cwd(),
  async rewrites() {
    return [{ source: "/:lang/free/", destination: "/:lang/" }];
  },
};

export default nextConfig;

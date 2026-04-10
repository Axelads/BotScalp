/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    instrumentationHook: true,
  },
  sassOptions: {
    includePaths: ['./styles'],
  },
  // Exclure les modules natifs Node.js du bundling webpack
  serverExternalPackages: ['better-sqlite3'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.leboncoin.fr',
      },
    ],
  },
};

export default nextConfig;

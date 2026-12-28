import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import path from "path";
import { fileURLToPath } from "url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  experimental: {
    // Le cache disque de Turbopack peut rester incomplet apres un arret brutal :
    // des sous-pages repondent alors 404 au redemarrage.
    turbopackFileSystemCacheForDev: false,
  },
  turbopack: {
    root: projectRoot,
  },
  images: {
    // En local, le faux kernel (localhost:8080) heberge les images : Next refuse par defaut les IP locales.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === 'development',
    remotePatterns: [
      ...(process.env.NODE_ENV === 'development'
        ? [{ protocol: 'http' as const, hostname: 'localhost', port: '8080', pathname: '/api/public/files/**' }]
        : []),
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'fr.freepik.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'img.freepik.com',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8090',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'yowpainter-backend-lpbz.onrender.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.yowyob.com',
        pathname: '/**',
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/api/files/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:8090' : 'https://painter-dev.yowyob.com/painter-api')}/api/files/:path*`,
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);

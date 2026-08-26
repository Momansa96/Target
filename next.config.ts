import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Hotes des logos d'entreprise, releves sur les flux reels. Une liste
    // explicite plutot qu'un joker : next/image proxifie et met en cache ce
    // qu'on autorise, et ouvrir a tout domaine ferait de l'application un
    // service de redimensionnement d'images pour n'importe qui.
    remotePatterns: [
      { protocol: 'https', hostname: 'jobicy.com' },
      { protocol: 'https', hostname: 'wwr-pro.s3.amazonaws.com' },
      { protocol: 'https', hostname: 'remoteok.com' },
    ],
  },
};

export default nextConfig;

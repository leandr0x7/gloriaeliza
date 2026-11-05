import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        // os links de galeria são privados: o endereço não pode vazar para outros sites
        { key: "Referrer-Policy", value: "same-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
  images: {
    // fotos publicadas pelo painel ficam no bucket público "site" do Supabase
    remotePatterns: [{ protocol: "https", hostname: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname, pathname: "/storage/v1/object/public/site/**" }],
  },
};

export default nextConfig;
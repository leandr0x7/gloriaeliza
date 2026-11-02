import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // fotos publicadas pelo painel ficam no bucket público "site" do Supabase
    remotePatterns: [{ protocol: "https", hostname: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname, pathname: "/storage/v1/object/public/site/**" }],
  },
};

export default nextConfig;
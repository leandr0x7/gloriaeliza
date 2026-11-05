import type { Metadata } from "next";
import { Cormorant_Garamond, Pinyon_Script, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin"], weight: ["300", "400", "500"] });
const script = Pinyon_Script({ variable: "--font-greatvibes", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_STUDIO_NAME ?? "Galeria",
  description: "Fotografia de ensaios, casamentos e eventos por Glória Eliza.",
  openGraph: { title: "Glória Eliza Fotografia", description: "Fotografia de ensaios, casamentos e eventos.", type: "website" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${cormorant.variable} ${script.variable} antialiased`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

// Same brand typography as COENA Reserve: Cormorant Garamond (headlines), Inter (body).
const sans = Inter({ variable: "--font-sans-brand", subsets: ["latin"], weight: ["300", "400", "500"] });
const serif = Cormorant_Garamond({ variable: "--font-serif-brand", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: "COENA – Importer votre carte des vins",
  description: "Transformez votre carte ou votre inventaire en fichier d’import COENA.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className={`${sans.variable} ${serif.variable} antialiased`}>{children}</body>
    </html>
  );
}

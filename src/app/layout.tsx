import type { Metadata, Viewport } from "next";
import { Bagel_Fat_One, Gabarito, Shantell_Sans } from "next/font/google";
import { headers } from "next/headers";
import { EarlyScript, EarlyTyping } from "@/components/ui/EarlyTyping";
import "./globals.css";

const bagel = Bagel_Fat_One({ weight: "400", subsets: ["latin"], variable: "--font-bagel" });
const gabarito = Gabarito({ subsets: ["latin"], variable: "--font-gabarito" });
const shantell = Shantell_Sans({ subsets: ["latin"], variable: "--font-shantell" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: "Merrinow: 365 days, 365 candles", template: "%s | Merrinow" },
  description: "A one-year birthday challenge for 2027. Get your own birthday page, and let anyone send you wishes, letters and digital gifts on the day.",
  openGraph: { siteName: "Merrinow", type: "website" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#ff97cb" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined; // also makes every page render per request, which the nonce needs
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${bagel.variable} ${gabarito.variable} ${shantell.variable}`}>
      <body className="min-h-dvh"><EarlyScript nonce={nonce} />{children}<EarlyTyping /></body>
    </html>
  );
}

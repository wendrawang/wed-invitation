import type { Metadata } from "next";
import "@fontsource/bodoni-moda/latin-400.css";
import "@fontsource/bodoni-moda/latin-400-italic.css";
import "@fontsource/manrope/latin-400.css";
import "@fontsource/manrope/latin-600.css";
import "./globals.css";
import { weddingConfig, weddingDerived, weddingThemeStyle } from "./wedding.config";

export const metadata: Metadata = {
  title: `${weddingDerived.coupleName} — Wedding Invitation`,
  description: `The wedding of ${weddingDerived.coupleName} — ${weddingDerived.date.hero} at ${weddingConfig.event.venue.name}, ${weddingConfig.event.city}.`,
  robots: { index: false, follow: false },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" style={weddingThemeStyle}>
      <body>{children}</body>
    </html>
  );
}

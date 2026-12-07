import type { Metadata } from "next";
import "./globals.css";
import "./expansion.css";
import "./brand.css";
import "./demo.css";
import "./ministry-directory.css";
import "./experience.css";
import "./faith.css";
import "./devotional.css";
import "./admin.css";
import "./product.css";

export const metadata: Metadata = {
  title: "FAMILIA IGREJA · Gestão ministerial",
  description: "Pessoas, ministérios e propósito em um só lugar.",
  icons: {
    icon: "/logo-igreja-familia.png",
    shortcut: "/logo-igreja-familia.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">{children}</body>
    </html>
  );
}

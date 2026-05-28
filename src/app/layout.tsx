import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kavana Studio — Kannada Poetry Image Editor",
  description:
    "Create stunning Instagram posts for Kannada poetry. Upload backgrounds, overlay your kavanas, and control every word with a powerful visual editor.",
  keywords: ["Kannada", "poetry", "kavana", "Instagram", "editor", "ಕವನ"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="kn">
      <body>{children}</body>
    </html>
  );
}

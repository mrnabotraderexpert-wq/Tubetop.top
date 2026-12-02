import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "TUBETOP — Discover. Watch. Share.",
  description: "Le meilleur de YouTube et TikTok au même endroit.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#08090D" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body style={{ margin: 0, background: "#08090D" }}>{children}</body>
    </html>
  );
}

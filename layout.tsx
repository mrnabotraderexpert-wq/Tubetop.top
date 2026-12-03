import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "TUBETOP — La scène mondiale des créateurs",
  description: "Découvre les vidéos TikTok et YouTube qui font le buzz, participe aux challenges et remporte la couronne TUBETOP.",
  openGraph: { title: "TUBETOP — La scène mondiale des créateurs", description: "Vidéos, challenges et couronnes pour les créateurs.", type: "website", locale: "fr_FR", siteName: "TUBETOP" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#030814" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body style={{ margin: 0, background: "#030814" }}>{children}</body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "TUBETOP — La scène des créateurs maliens",
  description: "Découvrez les créateurs maliens et leurs vidéos TikTok et YouTube, participez aux challenges et remportez la couronne TUBETOP.",
  openGraph: { title: "TUBETOP — La scène des créateurs maliens", description: "Vidéos, challenges et couronnes pour les créateurs maliens.", type: "website", locale: "fr_FR", siteName: "TUBETOP" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#030814" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body style={{ margin: 0, background: "#030814" }}>{children}</body>
    </html>
  );
}

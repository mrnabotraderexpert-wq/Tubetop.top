import "./style.css";
const titre = "TubeTop — Créez votre chanson avec l’IA";
const description = "Créez une chanson personnalisée et offrez-la à vos proches.";
export const metadata = {
  metadataBase: new URL("https://tubetop.top"),
  title: titre, description,
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest", icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  openGraph: { title: titre, description, url: "/", siteName: "TubeTop", locale: "fr_FR", type: "website",
    images: [{ url: "/og.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: titre, description, images: ["/og.jpg"] },
};
export const viewport = { themeColor: "#03031a" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><body>{children}</body></html>;
}

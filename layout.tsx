import "./style.css";
export const metadata = { title: "TubeTop — Studio musical", manifest: "/manifest.webmanifest", icons: { icon: "/icon-192.png", apple: "/icon-192.png" } };
export const viewport = { themeColor: "#03031a" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><body>{children}</body></html>;
}

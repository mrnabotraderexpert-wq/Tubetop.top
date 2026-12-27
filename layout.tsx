import "./style.css";
export const metadata = { title: "TubeTop — Studio musical" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="fr"><body>{children}</body></html>;
}

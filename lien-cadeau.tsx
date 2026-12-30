// Page /c/ : même application, avec un aperçu spécial « cadeau » pour WhatsApp.
import Accueil from "../page";
const title = "🎁 Une chanson rien que pour vous";
const description = "Touchez pour ouvrir votre cadeau sur TubeTop.";
export const metadata = {
  title, description, alternates: {}, robots: { index: false },
  openGraph: { title, description, siteName: "TubeTop", locale: "fr_FR", type: "website",
    images: [{ url: "/og-cadeau.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title, description, images: ["/og-cadeau.jpg"] },
};
export default function Page() { return <Accueil />; }

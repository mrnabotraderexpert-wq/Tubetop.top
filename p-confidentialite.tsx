import { Shell } from "@/components/ui";
import TikTokRemove from "@/components/TikTokRemove";

export default function Confidentialite() {
  return (
    <Shell>
      <h2>Politique de confidentialité</h2>
      <div className="tt-box" style={{ lineHeight: 1.6 }}>
        <p><b>Dernière mise à jour : 7 décembre 2026.</b> TUBETOP (tubetop.top) est une plateforme pour les créateurs maliens : elle présente leurs vidéos TikTok et YouTube (sans les héberger) et organise des challenges.</p>
        <h3>Données collectées</h3>
        <p>Compte par e-mail : votre adresse e-mail et votre mot de passe (stocké de façon chiffrée par notre prestataire d’authentification). Connexion avec TikTok : votre identifiant TikTok (open_id), votre nom d’affichage et votre photo de profil (autorisation « user.info.basic »), ainsi que la liste de vos vidéos TikTok avec, pour chacune, le titre, la miniature, la durée, le nombre de vues, de j’aime, de commentaires et de partages (autorisation « video.list »). Nous ne recevons jamais votre mot de passe TikTok et ne publions rien sur votre compte.</p>
        <p>Profil : les informations que vous ajoutez (nom public, biographie, photo, bannière, liens et vidéos publiés). Statistiques : clics et consultations anonymes pour mesurer l’audience.</p>
        <h3>Utilisation</h3>
        <p>Les données TikTok servent à afficher vos vidéos dans le lecteur officiel TikTok et à calculer le classement des challenges. Les vues, j’aime, commentaires et partages TikTok de vos vidéos référencées sur TUBETOP s’affichent publiquement sous ces vidéos et dans les classements. Vos données servent uniquement à vous connecter, afficher votre profil de créateur, gérer votre participation aux challenges et vous contacter pour le service. Nous ne vendons pas vos données et ne les partageons pas à des fins publicitaires.</p>
        <h3>Hébergement et conservation</h3>
        <p>Les données sont hébergées chez Supabase. Elles sont conservées tant que votre compte existe et supprimées sur demande.</p>
        <h3>Jetons d’accès TikTok</h3>
        <p>Les jetons d’accès fournis par TikTok sont conservés côté serveur, ne sont jamais visibles dans votre navigateur et ne sont utilisés que pour lire vos vidéos et statistiques. Vous pouvez à tout moment cliquer sur « Retirer l’accès TikTok » dans Mes contenus : l’accès est alors révoqué auprès de TikTok et vos jetons et statistiques synchronisées sont supprimés. Vous pouvez aussi le faire ici, une fois connecté :</p>
        <TikTokRemove />
        <h3>Vos droits</h3>
        <p>Vous pouvez demander l’accès, la correction ou la suppression de vos données à tout moment, et retirer l’accès de TUBETOP depuis les paramètres de votre compte TikTok (Sécurité et autorisations). Contact : <b>techmalibko@gmail.com</b></p>
      </div>
    </Shell>
  );
}

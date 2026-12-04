# Installer le portfolio sur votre hébergement Free

## Contenu

L’archive `portfolio-free.zip` contient à sa racine les pages françaises et anglaises, les images, les CV PDF, les scripts et styles, ainsi qu’un dossier `legacy` regroupant les fiches historiques modernisées et leurs médias disponibles.

Le site est statique : aucun logiciel à installer sur le serveur, aucune compilation et aucune base de données.

## Transfert avec WinSCP

1. Téléchargez WinSCP depuis https://winscp.net/downloads.php. La version « Portable executables » s’utilise sans installation : décompressez-la et lancez `WinSCP.exe`.
2. Connectez-vous avec les paramètres FTP de votre compte Pages Perso Free. Utilisez vos identifiants habituels ; le mot de passe n’est pas inclus dans ce dossier.
3. Avant toute modification, téléchargez une sauvegarde complète de votre site actuel dans un dossier sur votre ordinateur.
4. Depuis la racine du dépôt, lancez `node scripts/prepare-ftp.mjs`, puis décompressez l’archive générée dans un dossier vide.
5. Transférez **tout le contenu extrait** dans le dossier du serveur où se trouve votre ancien `index.html`, y compris les dossiers `assets`, `legacy` et `en`.
6. Acceptez le remplacement des fichiers portant le même nom. Ne supprimez pas les autres fichiers et dossiers de l’ancien site : ils peuvent encore servir aux anciens liens et favoris.
7. Ouvrez http://welsch.clement.free.fr/ et vérifiez les pages avec un rafraîchissement normal.

Le fichier `index.html` doit être directement à la racine de votre espace web, pas dans un sous-dossier `portfolio-free`.

## Vérifications après transfert

- Votre nouvelle photo apparaît sur l’accueil.
- Les animations du premier écran, de SITUVE et de SSAO s’affichent à l’écran et répondent à la commande de pause. Le réglage système de mouvement réduit affiche les versions fixes au chargement.
- Sur les deux accueils, lancer Réflexe, répondre au clavier et au pointeur, puis vérifier le dernier score et le record après une partie terminée et un rechargement.
- Les liens FR et EN changent la langue. Le choix manuel est mémorisé dans ce navigateur.
- Lors d’une première visite, la langue du navigateur choisit français ou anglais ; les autres langues utilisent l’anglais.
- Pour tester sans préférence mémorisée, ouvrez une fenêtre de navigation privée.
- Les huit téléchargements de CV fonctionnent depuis les deux accueils et les filtres des projets répondent.
- Les pages détaillées s’ouvrent depuis les vignettes. Vérifier les fiches bilingues SITUVE et GymTilt, l’accès depuis les anciennes URL et le retour vers la vignette dans la langue de départ.
- Sur la fiche SITUVE, vérifier les trois exemples de la démo, le déplacement d’un coin au clavier ou au pointeur et le redressement dans le panneau Après.
- Sur la fiche SSAO, vérifier la comparaison complète avec et sans SSAO et le changement de langue depuis les deux accueils.
- L’adresse anglaise directe est `http://welsch.clement.free.fr/en.html?lang=en`. Le dossier `/en/` contient aussi une redirection.

## CV et limites connues

- Les quatre profils de CV (IA appliquée, Logiciel C++, Gameplay / Rendu et Vision / R&D) sont proposés en français et en anglais.
- Les fiches historiques utilisent le nouveau gabarit et conservent leurs descriptions anglaises. L’attribution de la présentation d’origine à HTML5 UP figure en pied de page.
- Une image de Pastagames et deux visuels INRIA en pleine résolution ont été retrouvés dans la sauvegarde et réintégrés aux fiches.
- Le téléchargement historique `IcosahedronTS.rar` est indisponible sur le site d’origine et n’est pas inclus. Les trois autres archives de démonstration disponibles sont incluses, sans avoir été exécutées.
- Les vidéos et autres liens externes restent hébergés chez leurs fournisseurs. Les polices de la nouvelle présentation proviennent de Google Fonts ; une police de remplacement reste disponible si elles ne chargent pas.

## Modifier le site plus tard

- Texte français : `index.html`.
- Texte anglais : `en.html`.
- Présentation et adaptation mobile : `style.css`.
- Filtres des projets : `app.js`.
- Choix automatique de langue : `language.js`.
- Photos, visuels et CV : `assets/`.
- Détails historiques des projets : `legacy/`.

Après une modification, régénérez l’archive et transférez l’ensemble de la livraison. Plusieurs pages et scripts peuvent référencer la nouvelle version. Conservez une copie locale de l’ensemble du dossier.

Cette livraison ne modifie pas votre hébergement Free. Le site doit encore être transféré par vos soins. La publication Sites existante reste séparée de votre hébergement Free.

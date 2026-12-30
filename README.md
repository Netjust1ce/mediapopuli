# MediaPopuli — développement CRM V2

Le site public V1 est conservé visuellement dans `public/`. Le CRM Next.js est disponible à `/admin` après configuration de Supabase. Voir [documentation d’installation et de sécurité](docs/CRM.md). La branche principale n’est pas modifiée.

---

# MediaPopuli — Maquette publique V1

Première étape du projet, avant validation visuelle et migration vers Next.js / TypeScript / Supabase.
Cette maquette HTML/CSS/JavaScript est fidèle au site fourni. Aucune publication en ligne n'a été effectuée.

## Ouvrir
Ouvrir `public/index.html` dans un navigateur récent ou servir le dossier :
```sh
python3 -m http.server 8000 --directory public
```
Les bibliothèques CSS et JS et les polices sont incluses localement. La carte de fond Esri et les vidéos externes requièrent une connexion. Un contour du Sénégal permet de conserver les repères cartographiques si les tuiles sont indisponibles.

## Ce qui a été conservé
La palette officielle #3898ec / #f38a0d / #0a2f55, les logos, les cinq visuels éditoriaux (convertis en WebP), Inter et Source Serif 4, rubriques, articles, 14 régions, formulaires, filtres, données d'origine et barème de devis.

## Améliorations
- Navigation responsive, finesse des espacements, états de focus clavier, dialogs et fermeture par Échap, aperçu radio non intrusif.
- CSS Tailwind précompilé, bibliothèques et polices locales, images compressées en WebP.
- Métadonnées et directives noindex/nofollow (environnement de prévisualisation : ne constituent pas un contrôle d'accès).
- Suppression des accès et traitements Webmaster dans la page publique.
- Les demandes, dons, publicités, candidatures et questions radio sont des démonstrations explicites. Aucun envoi réel, paiement ou stockage de données personnelles. Aucun champ bancaire n'est demandé.
- La radio ne prétend pas être en direct tant que son flux n'est pas configuré.
- PDF/CSV générés à partir des données de démonstration d'origine; ces données doivent être validées avant publication. Les contenus éditoriaux et les offres exemples restent en français. La traduction intégrale relève du futur CRM.

## Étape suivante
Après approbation : migration vers Next.js / TypeScript, modélisation Supabase, interface /admin authentifiée avec permissions, stockage médias, contenu multilingue, suivi des demandes, tarifs et campagnes, et intégration d'un prestataire de paiement.

## Dépendances
Tailwind CSS 3.4.17 (MIT), Lucide 0.460.0 (ISC), Leaflet 1.9.4 (BSD-2-Clause), jsPDF 2.5.1 (MIT), jsPDF-AutoTable 3.8.2 (MIT). Polices Inter et Source Serif 4 (SIL OFL), distribuées via Google Fonts. Fond de carte Esri avec les crédits affichés par Leaflet; contour simplifié de secours issu de https://github.com/johan/world.geo.json/blob/master/countries/SEN.geo.json (géodonnées Natural Earth).
Le fichier source initial est conservé séparément et n'a pas été écrasé.

### Pagination des reportages
Deux lignes au maximum par page : 6 reportages sur ordinateur, 4 sur tablette, 2 sur mobile. Navigation numérotée et précédente/suivante. Les filtres et la recherche s'appliquent à l'ensemble des reportages et reviennent à la première page.

### Pages de reportage et candidature
Le fichier autonome utilise des adresses distinctes de maquette (`#/reportage/ID`, `#/emploi/ID`) avec navigation navigateur et retour au catalogue. Le reportage s'affiche en pleine page et les anciennes fenêtres modales de lecture et candidature ont été retirées. La future migration Next.js pourra reprendre les URL dédiées.
Le formulaire d'emploi propose des champs identifiés, un message de motivation et un CV facultatif PDF, DOC ou DOCX de 10 Mo maximum. Validation côté navigateur uniquement. Aucun fichier ni aucune candidature n'est envoyé, lu ou stocké dans cette maquette; branchement et validation serveur sont prévus côté CRM.

### Présentation éditoriale raffinée
Le contenu de chaque reportage est désormais présenté en priorité, avec un titre proportionné, une ligne de métadonnées, un chapô et le corps du reportage. Le visuel est une illustration compacte (310 px maximum sur ordinateur) placée à côté du texte; l'ordre reste lisible sur téléphone. Le contenu source n'a pas été inventé ni rallongé.

## Dépôt GitHub et hébergement temporaire
La branche principale contient la version statique validée, avec `index.html` à la racine (sur main uniquement). Aucun build Node.js n'est requis pour cette version. Déployer les fichiers à la racine web du domaine temporaire (conserver les dossiers `assets`, `css`, `js`, `vendor`).
Les directives de non-indexation sont présentes pour la maquette, mais ne constituent pas une protection d'accès. La migration Next.js et le CRM seront développés à partir de cette version. Ne jamais versionner de secrets ni de candidatures.

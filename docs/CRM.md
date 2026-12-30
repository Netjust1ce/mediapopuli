# MediaPopuli — CRM V2 (branche de développement)
## Objectif et statut
Le site public validé reste dans `public/` avec ses mêmes styles et ressources. Next.js sert ce site à la racine et héberge /admin et les API. La branche `main` reste la maquette statique déployée. Ne pas fusionner avant vérification de la base et déploiement Next.js indépendant.
Le CRM n'est pas encore en production : la création d'un projet Supabase dédié est bloquée par la limite de deux projets gratuits actifs. Aucun projet existant n'est modifié. Les 40 fiches de seed sont issues de la maquette, pas des informations nouvellement vérifiées.
## Rôles
| Rôle | Périmètre |
|---|---|
| Super-administrateur (owner) | Administration complète, invitations, affectations, suspension et rôles ; compte propriétaire protégé |
| Administrateur | Contenus, publication, demandes, suivi, lecture de l'équipe et audit ; pas de changement des rôles |
| Éditeur | Ses propres fiches éditoriales, brouillons, soumission à validation |
| Rédacteur en chef | Tous les contenus éditoriaux ; affecter, valider, publier et archiver |
| Recrutement | Offres, candidatures, CV privés |
| Commercial | Campagnes et tarifs, demandes de production, publicité et intentions de soutien |
| Données | Régions/ONG, demandes de données |
| Technique | Radio et paramètres du site, questions à la radio |
| Observateur | Consultation des contenus uniquement, sans données de candidats ni écriture |
La base impose les autorisations via RLS et triggers ; l'interface ne sert pas de barrière de sécurité. Désactiver un membre bloque l'accès aux données même avec une session existante. Les modifications concurrentes sont détectées par version.
## Cycle de publication
Créer ou rouvrir un brouillon, enregistrer, soumettre à validation, publier par un rôle habilité. Les contenus publiés sont copiés dans une table séparée de la version en travail. Une modification en brouillon ne retire pas la version publique. Archiver retire la version publique. Historique des révisions et journal d'activité. Le site récupère les dernières versions à chaque chargement. Les reportages et offres conservent leurs routes hash de la maquette ; la migration SEO SSR des URL éditoriales est encore à faire.
## Modules raccordés
Reportages, emplois, régions et organismes, bannières, réseaux sociaux, actualités, émissions, barème de production, paramètres d'accueil et liens, surcharge manuelle de libellés FR/EN/AR/ES et métadonnées d'accueil (client-side). Un éditeur visuel des fiches, des organisations et des indicateurs, recherche et filtres, historique et gestion d'équipe sont disponibles.
Les API de demandes de production, publicité, questions radio, téléchargements, intentions de soutien et candidatures sont prévues avec contrôle des entrées, consentement, limite de soumissions et stockage privé des CV. **Elles sont désactivées par défaut.** Aucune transaction réelle, flux social automatisé, import vidéo, traduction automatique, système bancaire ou stockage de média public n'est activé. Les liens images/vidéos sont éditables. Une médiathèque d'upload, le scan antivirus des CV, la politique de conservation/suppression, la pagination serveur avancée, le SEO SSR, les intégrations de paiement et les notifications métier seront à finaliser. Les candidatures sont accessibles uniquement à RH et admin/owner; aucune décision de sélection automatisée.
## Installer sur un projet Supabase vierge
1. Créer un projet MediaPopuli distinct et choisir la région et le forfait. Ne pas réutiliser les bases d'autres clients.
2. Inspecter les tables, exécuter `supabase/schema.sql` (une fois, via SQL Editor) puis `supabase/seed.sql` (40 fiches de démonstration). Générer une vraie migration Supabase et exécuter les advisors du projet avant mise en ligne.
3. Créer/inviter le propriétaire avec Supabase Auth; confirmer son e-mail. Exécuter `supabase/bootstrap-owner.sql` après substitution de son adresse. Ne jamais créer de compte à mot de passe prévisible. Désactiver l'inscription publique Auth et autoriser /admin/invitation dans les URLs de redirection.
4. Configurer SMTP et l'expiration des sessions, vérifier les invitations et l'accès d'un membre suspendu; ne pas activer le service de collecte avant validation confidentialité.
5. Renseigner les variables de `.env.example` dans Hostinger. La clé publishable peut être publique ; la clé service-role et le secret HMAC sont des secrets serveur. Ne jamais les déposer sur GitHub. MP_PUBLIC_ORIGIN est l'origine HTTPS exacte sans chemin.
6. Préparer une nouvelle application Next.js Hostinger (Node >=20.9, idéalement LTS), sélectionner la branche de développement, `npm ci`, `npm run build`, `npm run start`. Ne pas importer cette branche en mode statique. Vérifier /, /admin, routes API, login, publication et droits sur le domaine de test. Ne pas réaffecter le domaine actuel avant validation.
7. Activer MP_ENABLE_CONTACT_FORMS et MP_ENABLE_APPLICATIONS uniquement après tests réelle base, conformité, procédure de conservation, anti-spam (CAPTCHA et durcissement des limites) et scan sécurisé des pièces. Le contrôle de format n'est pas un antivirus. Les exemples d'offres (Modèle) / À définir refusent toute candidature même une fois activées.
## Vérifier localement
`npm ci` ; `npm run typecheck` ; `npm test` ; `npm run build`.
Le test SQL utilise PGlite avec rôles Auth/Storage simulés : accès anonymes, affectation, publication, version précédente, historique, accès aux CV, révocation de compte, limitation de soumissions. Ce n'est pas une vérification de Supabase hébergé. Le test navigateur `tests/browser-smoke.py` utilise Playwright et Chromium via CHROME_PATH et MP_TEST_URL. `npm run dev` puis /admin?demo=1 affiche une prévisualisation locale uniquement (données publiques de la maquette, comptes fictifs, modifications mémoire). Ce mode n'existe pas dans le build de production. Le site sans base conserve la maquette ; /admin indique qu'il faut configurer Supabase.
## Points avant publication officielle
- Contrôler les contenus, chiffres ONG et droits des médias; vérifier offres, coordonnées et liens; corriger les libellés manquants.
- Exécuter les advisors Supabase et tester contre une base réelle via utilisateurs indépendants.
- Valider CGU/confidentialité et rétention des candidatures, sécuriser SMTP et alertes, mettre en place sauvegardes et monitoring.
- Prévoir l'accès à la médiathèque et le stockage sécurisé des pièces, l'analyse antivirus, MFA des administrateurs et la rotation des secrets.
- Ne pas lever noindex/nofollow tant que le site est une prévisualisation. Le référencement complet exige des pages serveur et des URL dédiées.

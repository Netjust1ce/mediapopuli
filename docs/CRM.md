# MediaPopuli — CRM V2 (branche de développement)
## Objectif et statut
Le site public validé reste dans `public/` avec ses mêmes styles et ressources. Next.js sert ce site à la racine et héberge /admin et les API. La branche `main` reste la maquette statique déployée. Ne pas fusionner avant vérification de la base et déploiement Next.js indépendant.
Le CRM utilise désormais MySQL/MariaDB sur Hostinger ; Supabase n'est plus requis. Aucun projet existant n'est modifié. Les 40 fiches de seed sont issues de la maquette, pas des informations nouvellement vérifiées.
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
Les API serveur imposent les autorisations à chaque lecture et mutation ; la base est inaccessible directement depuis le navigateur. Les mutations se déroulent en transaction InnoDB ; les sessions et invitations sont des jetons aléatoires stockés uniquement sous forme d'empreinte SHA-256. Les mots de passe sont protégés par scrypt avec sel aléatoire. Désactiver un membre bloque l'accès aux données même avec une session existante. Les modifications concurrentes sont détectées par version.
## Cycle de publication
Créer ou rouvrir un brouillon, enregistrer, soumettre à validation, publier par un rôle habilité. Les contenus publiés sont copiés dans une table séparée de la version en travail. Une modification en brouillon ne retire pas la version publique. Archiver retire la version publique. Historique des révisions et journal d'activité. Le site récupère les dernières versions à chaque chargement. Les reportages et offres conservent leurs routes hash de la maquette ; la migration SEO SSR des URL éditoriales est encore à faire.
## Modules raccordés
Reportages, emplois, régions et organismes, bannières, réseaux sociaux, actualités, émissions, barème de production, paramètres d'accueil et liens, surcharge manuelle de libellés FR/EN/AR/ES et métadonnées d'accueil (client-side). Un éditeur visuel des fiches, des organisations et des indicateurs, recherche et filtres, historique et gestion d'équipe sont disponibles.
Les API de demandes de production, publicité, questions radio, téléchargements, intentions de soutien et candidatures sont prévues avec contrôle des entrées, consentement, limite de soumissions et stockage privé des CV. **Elles sont désactivées par défaut.** Aucune transaction réelle, flux social automatisé, import vidéo, traduction automatique, système bancaire ou stockage de média public n'est activé. Les liens images/vidéos sont éditables. Une médiathèque d'upload, le scan antivirus des CV, la politique de conservation/suppression, la pagination serveur avancée, le SEO SSR, les intégrations de paiement et les notifications métier seront à finaliser. Les candidatures sont accessibles uniquement à RH et admin/owner; aucune décision de sélection automatisée.
## Installer MariaDB sur Hostinger
1. Créer une base dédiée `mediapopuli` et un utilisateur dédié ; laisser les connexions externes désactivées. Ne jamais utiliser une base d'un autre projet.
2. Dans phpMyAdmin, sélectionner uniquement cette base, onglet **Import**, importer `database/install.sql`. Le fichier crée les tables et les 40 fiches de la maquette. Il est réexécutable sur cette même base sans écraser les fiches existantes ; ne pas importer dans une autre base. Vérifier les 40 contenus dans `mp_public_content`.
3. Déployer une **nouvelle application Node.js Next.js** de test (Node >=20.9, idéalement LTS), branche `develop/crm-v2`, `npm ci`, `npm run build`, `npm run start`. Ne pas déployer ce code comme site statique. Ne pas réaffecter le domaine actuel avant validation.
4. Dans les variables d'environnement Hostinger, renseigner `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` ou la seule `DATABASE_URL` fournie par Hostinger. Configurer `MP_PUBLIC_ORIGIN` (origine HTTPS exacte de l'application, sans chemin). Générer deux secrets indépendants de 32 caractères minimum, par exemple `openssl rand -hex 32` : `MP_SUBMISSION_HMAC_KEY` et `MP_BOOTSTRAP_TOKEN`. Ne jamais partager ces secrets ni les écrire dans Git.
5. Ouvrir `/admin/setup` sur le site Node.js de test. Créer le premier propriétaire avec son adresse professionnelle, un mot de passe unique et le code d'installation. L'initialisation n'est possible qu'une fois ; retirer ensuite `MP_BOOTSTRAP_TOKEN` des variables d'environnement. Se connecter sur `/admin`.
6. Les invitations sont générées dans Équipe & permissions : copier le lien individuel valable 48 heures, transmettre en privé au collaborateur. Il définit son propre mot de passe. Une invitation peut être régénérée en saisissant le même e-mail tant que le compte n'a pas été activé. Pas d'envoi SMTP automatique. Suspendre un compte révoque ses sessions.
7. Conserver les deux formulaires publics désactivés jusqu'à la validation de la collecte de données personnelles, des quotas, du stockage MariaDB, des limites d'upload Hostinger et du scan antivirus. Les CV sont stockés en BLOB privé et servis **uniquement** en téléchargement authentifié. Les offres exemples (Modèle) / À définir refusent les candidatures. Les dons restent des intentions, pas des paiements.
## Vérifier
`npm ci` ; `npm run typecheck` ; `npm test` ; `npm run build`.
Pour les tests réels, utiliser une base MariaDB de test vierge importée depuis `database/install.sql`, puis lancer le serveur Next.js avec les deux formulaires activés exclusivement dans cet environnement, une origine locale et les secrets de test. `MP_TEST_URL=http://127.0.0.1:3010 MP_TEST_BOOTSTRAP_TOKEN=<secret-de-test> npm test` lance les tests HTTP d'intégration. Ils créent des comptes et des fiches fictifs, ne jamais les lancer en production. Le test navigateur `tests/browser-smoke.py` utilise Playwright et Chromium via CHROME_PATH et MP_TEST_URL en mode démo sans base. En développement seulement, `/admin?demo=1` affiche la maquette CRM fictive. Le site sans base conserve ses contenus locaux. Le site connecté ne doit être déployé qu'après validation de l'installation et des données.
## Points avant publication officielle
- Contrôler les contenus, chiffres ONG et droits des médias; vérifier offres, coordonnées et liens; corriger les libellés manquants.
- Tester la configuration Hostinger réelle avec utilisateurs indépendants et valider le contrôle des accès et les sauvegardes.
- Valider CGU/confidentialité et rétention des candidatures, sécuriser SMTP et alertes, mettre en place sauvegardes et monitoring.
- Prévoir l'accès à la médiathèque et le stockage sécurisé des pièces, l'analyse antivirus, MFA des administrateurs et la rotation des secrets.
- Ne pas lever noindex/nofollow tant que le site est une prévisualisation. Le référencement complet exige des pages serveur et des URL dédiées.

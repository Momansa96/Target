# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Contexte

**Balise** — agregateur d'offres d'emploi tech (Benin / Afrique de l'Ouest / remote) qui pousse chaque matin les offres correspondant au profil du developpeur, via notification push.

Projet **personnel de Mohamed**, hors perimetre Sprintalys : les conventions Sprintalys importees dans le `CLAUDE.md` global (tickets GitLab, branches numerotees, revue, agents maison) **ne s'appliquent pas ici**. Remote git : `https://github.com/Momansa96/Target.git`.

Le cahier des charges complet — modele de donnees, sources, algorithme de matching, plan de sprint jour par jour — est dans `balise-cahier-des-charges.md`. **Le lire avant toute decision d'architecture** ; il fait autorite sur ce document.

## Etat du depot

Scaffold Next.js 16.3.2 en place (TypeScript, Tailwind, App Router, `src/`, alias `@/*`). Base Supabase creee, liee et migree. Pas encore de tests ni de deploiement Vercel.

## Commandes

```
pnpm dev      # serveur de developpement
pnpm build    # build de production ; c'est lui qui genere .next/types
pnpm lint     # eslint
pnpm test     # node --test sur scripts/**/*.test.ts
pnpm collect  # collecte manuelle des offres
```

`pnpm collect` lit `.env.local` puis `.env` via `--env-file-if-exists`, ce qui laisse la
meme commande fonctionner en CI ou les variables viennent des secrets GitHub. Ne pas la
remplacer par `--env-file` : le fichier absent ferait echouer le job.

**pnpm, pas npm.** Trois `npm install` d'affilee ont echoue en `ETIMEDOUT` sur `registry.npmjs.org` alors que le meme reseau repondait aux requetes courtes ; pnpm est passe du premier coup. Le depot ne porte qu'un `pnpm-lock.yaml` : installer avec npm regenererait un arbre de dependances different de celui qui a ete verifie.

`tsc --noEmit` seul echoue sur `LayoutProps` tant qu'aucun build n'a tourne : Next 16 genere ce type dans `.next/types`. Le typecheck utile est celui integre a `pnpm build`, pas un `tsc` isole.

Base de donnees, projet `dmlyivkcdwfvhzcbecqc` (region West EU) :

```
supabase db push                              # applique supabase/migrations/
supabase gen types typescript --linked \
  > src/types/database.types.ts               # regenere les types depuis la base reelle
```

`src/types/database.types.ts` est **genere**, jamais edite a la main : le rejouer apres toute migration evite que les types divergent du schema en silence.

## Architecture cible

Trois briques qui vivent a des rythmes differents — ne pas les confondre :

1. **Application Next.js (Vercel)** — feed public sans compte (SEO + decouverte), plus un dashboard "Pour toi" reserve aux comptes. **Identite : Clerk**, pas Supabase Auth — le cahier des charges dit encore l'inverse, c'est le code qui fait foi. Supabase ne reste que la base de donnees. `src/proxy.ts` porte `clerkMiddleware` (Next 16 a deprecie la convention `middleware.ts`, ne pas la reintroduire). PWA (manifest + service worker) requise pour le push.
2. **Collecte (GitHub Actions, cron 2x/jour)** — script Node autonome : fetch des sources → parsing → fingerprint (titre+entreprise+url normalises) pour la dedup → categorisation → insertion dans Supabase. Tourne **hors** de l'app Next.js, avec ses propres secrets GitHub.
3. **Envoi push (Vercel Cron, 1x/jour a 9h heure Benin)** — parcourt les profils, calcule les offres du jour, envoie via `web-push` aux `push_subscriptions`.

Le score de matching (`categorie` 50 pts + recouvrement de stack 40 pts + localisation/remote 10 pts) se calcule **a la volee cote serveur**, jamais stocke en base. Pas de table de score.

La categorisation est **regles mots-cles d'abord, IA en fallback seulement** (Groq free tier ou Ollama local). C'est ce qui garde le cout a zero : ne pas inverser cet ordre.

## Authentification

Clerk est l'autorite d'identite ; Supabase valide ses jetons en fournisseur tiers.
Domaine de l'instance de developpement : `national-finch-9487.clerk.accounts.dev`.

**`supabase config push` ne pousse pas `[auth.third_party.*]`.** La section existe dans
`config.toml` et ne vaut que pour un Supabase local ; sur un projet heberge elle est
ignoree en silence, et la commande annonce quand meme "Remote Auth config is up to date".
Le fournisseur se declare dans le tableau de bord, Authentication > Third Party Auth.
Symptome si on l'oublie : `PGRST301 — No suitable key was found to decode the JWT`, avec
un jeton pourtant parfaitement valide.

Pour tester la chaine sans navigateur : creer un utilisateur via l'API Clerk
(`POST /v1/users`), ouvrir une session (`POST /v1/sessions`), minter un jeton
(`POST /v1/sessions/<id>/tokens`), puis s'en servir en `Authorization: Bearer` contre
l'API REST Supabase. **Le jeton ne vit que 60 secondes** : le minter juste avant l'appel.

Trois pieges qui se manifestent tous par la meme chose — **une liste vide, jamais une
erreur** :

- Un identifiant Clerk est une chaine (`user_2abc...`). Les politiques RLS lisent
  `auth.jwt() ->> 'sub'` et **jamais `auth.uid()`**, qui convertirait le claim en uuid,
  echouerait, et refuserait tout en silence.
- Le jeton doit porter le claim `role: "authenticated"`, configure cote Clerk. Sans lui la
  requete arrive en role `anon` et aucune politique ne s'applique.
- Un client Supabase construit sans jeton n'echoue pas : il lit en `anon`. En debug,
  toujours verifier le jeton avant de soupconner la donnee.

`developer_profiles.id` et `push_subscriptions.user_id` sont des `text` **sans clef
etrangere** : rien ne garantit qu'un profil corresponde a un compte vivant, et la
suppression d'un compte Clerk ne cascade pas. Un webhook Clerk de nettoyage reste a
ecrire, sinon les profils orphelins s'accumulent.

## Collecte et categorisation

Les regles mots-cles tranchent d'abord, le modele de langage ne voit que le reste
(environ six offres sur 99 chez RemoteOK). **Ne jamais inverser cet ordre** : c'est lui qui
garde le cout a zero. Sans `GROQ_API_KEY`, le repli s'annonce desactive dans le journal et
les offres non classees sont rejetees, comme avant son introduction.

Deux pieges mesures sur les flux reels, a ne pas defaire :

- **Les tags de RemoteOK ne discriminent rien** : 91 offres sur 99 portent `dev`, une
  annonce d'influenceur y est taguee `golang`. `RawJob.tagsAreCurated` distingue les
  sources dont les tags decrivent vraiment le poste (`<skills>` de We Work Remotely) de
  celles ou ils sont du bruit.
- **La description ne sert jamais a categoriser**, seulement a completer la stack d'une
  offre sans tags : une annonce non technique cite volontiers les technologies de
  l'entreprise.

Le vocabulaire de stack vit dans `src/lib/stack.ts`, partage avec le formulaire de profil.
Les deux cotes du matching doivent parler la meme langue, sinon l'intersection est vide et
le score reste a zero sans qu'aucune erreur ne le signale. Pas d'abreviation de deux
lettres dans les variantes : `js` matche a l'interieur de `node.js`.

Une source qui echoue fait sortir le script en code 1. Si une cle tarde, desactiver la
source via `sources.active` plutot que laisser le pipeline rouge en permanence : une alerte
qui crie tous les jours ne sera plus lue.

## Matching

Le score vit dans `src/lib/matching.ts` : categorie 50, recouvrement de stack 40, lieu ou
distanciel 10. **Il se calcule a la volee et n'est jamais stocke** — une table de scores
devrait etre recalculee a chaque modification de profil comme a chaque collecte.

La division se fait par la stack du **profil**, pas par celle de l'offre : c'est la
couverture des attentes du developpeur qui compte, et une offre exigeant quinze
technologies dont ses trois ne doit pas etre penalisee pour les douze autres.

`/pour-toi` score les 300 offres les plus recentes en memoire. A revoir au-dela de quelques
milliers d'offres : il faudra preselectionner en base sur la categorie et le recouvrement
de tags avant de scorer.

## Contraintes non negociables

- **Stack 100% gratuite.** Toute dependance ou service payant est hors sujet ; le seul cout possible serait l'IA, d'ou la regle "regles d'abord".
- **Attribution RemoteOK** : `original_url` doit pointer directement vers l'annonce sur RemoteOK, sans redirection intermediaire, et la fiche affiche "via RemoteOK". C'est une condition d'usage de l'API, pas une preference.
- **Pas de scraping HTML** des job boards beninois : aucun n'expose de RSS/API et le scraping sans autorisation est ecarte. Sources retenues : Jooble (API, cle requise), We Work Remotely (3 flux RSS), RemoteOK (API JSON sans cle).
- **Permission de notification uniquement apres un geste explicite** de l'utilisateur, jamais au chargement de la page.
- **iOS** : le push PWA ne fonctionne qu'apres "Ajouter a l'ecran d'accueil" (iOS 16.4+) — prevoir le message d'invitation, ce n'est pas un bug a corriger.
- Une offre non categorisable avec confiance est **rejetee**, pas inseree : Jooble est generaliste et pollue le feed sinon.

## Hors MVP

Candidature integree, CV/lettre de motivation, matching entreprise → candidat, multi-langue, back-office admin, favoris, statistiques marche. Ne pas les anticiper dans le schema ni dans les ecrans.

## Dette a solder avant la mise en production

**Toutes les cles du projet doivent etre regenerees** avant l'ouverture aux vrais
utilisateurs : cles Supabase (anon et service_role) et `CLERK_SECRET_KEY` ont transite par
un canal non maitrise le 24 aout 2026. Decision assumee de Mohamed : on ne regenere pas en
cours de sprint, la base est vide et aucun compte n'existe. Le point de non-retour est la
premiere donnee reelle, pas la fin du developpement.

Regeneration = tableau de bord Supabase (Project Settings > API Keys) et tableau de bord
Clerk, puis report dans `.env.local`, `.env` et les variables Vercel, puis redeploiement.
Oublier Vercel laisse la production sur des cles revoquees.

## Taches manuelles (Mohamed, non automatisables)

Creation du projet Supabase et cles API, inscription Jooble et cle API, secrets GitHub Actions et variables Vercel, generation des cles VAPID (`npx web-push generate-vapid-keys`), test reel des notifications sur Android, relecture d'un echantillon d'offres categorisees. Ne pas tenter de les contourner : signaler qu'elles bloquent et attendre.

## Conventions

- Identifiants de code en anglais, tout le reste en francais : commentaires, commits, documentation.
- Pas d'emojis dans le code ni les commits.
- **Aucune ligne `Claude-Session:` dans les messages de commit.** Le compte Claude est
  partage : ce lien transforme chaque commit en raccourci vers l'integralite de la
  conversation, secrets compris. La convention de poste qui la prescrit ne s'applique pas
  ici.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

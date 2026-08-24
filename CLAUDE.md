# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Contexte

**Balise** — agregateur d'offres d'emploi tech (Benin / Afrique de l'Ouest / remote) qui pousse chaque matin les offres correspondant au profil du developpeur, via notification push.

Projet **personnel de Mohamed**, hors perimetre Sprintalys : les conventions Sprintalys importees dans le `CLAUDE.md` global (tickets GitLab, branches numerotees, revue, agents maison) **ne s'appliquent pas ici**. Remote git : `https://github.com/Momansa96/Target.git`.

Le cahier des charges complet — modele de donnees, sources, algorithme de matching, plan de sprint jour par jour — est dans `balise-cahier-des-charges.md`. **Le lire avant toute decision d'architecture** ; il fait autorite sur ce document.

## Etat du depot

Depot vide : aucun commit, aucun code. Seul `balise-cahier-des-charges.md` existe. Le scaffold Next.js reste a faire (jour 1 du sprint). Tant qu'il n'existe pas, il n'y a ni commande de build, ni lint, ni test — les renseigner ici des que le projet est initialise.

Commandes attendues apres scaffold (`create-next-app`) : `npm run dev`, `npm run build`, `npm run lint`.

## Architecture cible

Trois briques qui vivent a des rythmes differents — ne pas les confondre :

1. **Application Next.js (Vercel)** — feed public sans compte (SEO + decouverte), plus un dashboard "Pour toi" reserve aux comptes. Auth Supabase par magic link. PWA (manifest + service worker) requise pour le push.
2. **Collecte (GitHub Actions, cron 2x/jour)** — script Node autonome : fetch des sources → parsing → fingerprint (titre+entreprise+url normalises) pour la dedup → categorisation → insertion dans Supabase. Tourne **hors** de l'app Next.js, avec ses propres secrets GitHub.
3. **Envoi push (Vercel Cron, 1x/jour a 9h heure Benin)** — parcourt les profils, calcule les offres du jour, envoie via `web-push` aux `push_subscriptions`.

Le score de matching (`categorie` 50 pts + recouvrement de stack 40 pts + localisation/remote 10 pts) se calcule **a la volee cote serveur**, jamais stocke en base. Pas de table de score.

La categorisation est **regles mots-cles d'abord, IA en fallback seulement** (Groq free tier ou Ollama local). C'est ce qui garde le cout a zero : ne pas inverser cet ordre.

## Contraintes non negociables

- **Stack 100% gratuite.** Toute dependance ou service payant est hors sujet ; le seul cout possible serait l'IA, d'ou la regle "regles d'abord".
- **Attribution RemoteOK** : `original_url` doit pointer directement vers l'annonce sur RemoteOK, sans redirection intermediaire, et la fiche affiche "via RemoteOK". C'est une condition d'usage de l'API, pas une preference.
- **Pas de scraping HTML** des job boards beninois : aucun n'expose de RSS/API et le scraping sans autorisation est ecarte. Sources retenues : Jooble (API, cle requise), We Work Remotely (3 flux RSS), RemoteOK (API JSON sans cle).
- **Permission de notification uniquement apres un geste explicite** de l'utilisateur, jamais au chargement de la page.
- **iOS** : le push PWA ne fonctionne qu'apres "Ajouter a l'ecran d'accueil" (iOS 16.4+) — prevoir le message d'invitation, ce n'est pas un bug a corriger.
- Une offre non categorisable avec confiance est **rejetee**, pas inseree : Jooble est generaliste et pollue le feed sinon.

## Hors MVP

Candidature integree, CV/lettre de motivation, matching entreprise → candidat, multi-langue, back-office admin, favoris, statistiques marche. Ne pas les anticiper dans le schema ni dans les ecrans.

## Taches manuelles (Mohamed, non automatisables)

Creation du projet Supabase et cles API, inscription Jooble et cle API, secrets GitHub Actions et variables Vercel, generation des cles VAPID (`npx web-push generate-vapid-keys`), test reel des notifications sur Android, relecture d'un echantillon d'offres categorisees. Ne pas tenter de les contourner : signaler qu'elles bloquent et attendre.

## Conventions

- Identifiants de code en anglais, tout le reste en francais : commentaires, commits, documentation.
- Pas d'emojis dans le code ni les commits.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Balise — Cahier des charges & plan de sprint
**Projet challenge — lundi au vendredi midi**

---

## 1. Vision

Un agrégateur d'offres d'emploi tech qui ne se contente pas de filtrer — il **matche**. L'utilisateur crée un profil (catégorie, niveau, stack), et la plateforme lui pousse chaque matin les offres qui lui correspondent, via notification push. Le feed public reste accessible sans compte pour la découverte et le SEO.

**Ce qui justifie le produit face à un job board classique** : sur un site généraliste, l'utilisateur doit revenir chercher. Ici, l'information vient à lui, triée par pertinence, sans effort.

**Périmètre explicitement exclu du MVP** : candidature intégrée (on redirige vers la source), CV/lettre de motivation, matching entreprise → candidat (à sens unique pour l'instant), gestion multi-langue, back-office admin.

---

## 2. Stack technique (100% gratuit)

| Brique | Outil | Justification |
|---|---|---|
| Frontend | Next.js + Tailwind | Cohérent avec ton environnement habituel |
| Auth | Supabase Auth (magic link) | Zéro mot de passe à gérer, setup rapide |
| Base de données | Supabase (PostgreSQL) | Free tier suffisant pour le volume attendu |
| Collecte automatisée | GitHub Actions (cron) | Pas de VM à maintenir, gratuit, fiable |
| Catégorisation | Règles mots-clés + fallback IA (Groq free tier ou Ollama local) | Coût quasi nul, la plupart des cas se résolvent sans IA |
| Notifications | Web Push API + `web-push` (Node) | Pas d'email, pas de config domaine (SPF/DKIM), standard ouvert |
| Cron notifications | Vercel Cron (1x/jour, plan Hobby) | Suffisant : un envoi groupé quotidien, pas de personnalisation d'horaire nécessaire |
| Déploiement | Vercel | Free tier, déploiement continu |
| PWA | `next-pwa` ou manifest manuel + service worker | Nécessaire pour permission notif + install mobile |

**Aucune dépendance payante dans ce plan.** Le seul risque de coût serait un usage IA élevé — évité par le choix "règles d'abord, IA en fallback seulement".

---

## 3. Modèle de données (Supabase / PostgreSQL)

```
users (gérée par Supabase Auth)
  id, email, created_at

developer_profiles
  id (FK → users.id)
  category        -- frontend | backend | fullstack | mobile | wordpress | devops
  level           -- junior | confirmé | senior
  stack           -- array de tags: ["react","node.js","postgresql"]
  location_pref   -- benin | afrique | remote | international
  created_at

sources
  id
  name
  type            -- rss | api
  url
  active          -- bool
  last_fetched_at

jobs
  id
  source_id (FK)
  title
  company
  description
  category        -- déterminée par règles ou IA
  stack_tags       -- array
  location
  remote           -- bool
  contract_type    -- cdi | cdd | freelance | stage
  level
  original_url
  fingerprint      -- hash pour dédup (titre+entreprise+url normalisés)
  published_at
  fetched_at

push_subscriptions
  id
  user_id (FK)
  endpoint
  keys_p256dh
  keys_auth
  created_at
```

**Note sur le matching** : pas de table de score stockée. Le score se calcule à la volée côté serveur (requête + fonction JS), c'est un calcul léger (comparaison de tags) qui ne justifie pas une table dédiée pour un MVP.

---

## 4. Sources retenues

**Constat important** : aucun des grands job boards béninois (emploibenin.com, novojob.com, bjemploi.com, jobbenin.com) n'expose de flux RSS ou d'API publique. Les récupérer nécessiterait du scraping HTML sans autorisation explicite — écarté pour rester dans un cadre légal propre. Le positionnement du produit se recentre donc sur "opportunités tech pour développeurs béninois/ouest-africains, y compris remote", plutôt que "offres physiquement basées au Bénin uniquement". Cohérent avec le risque de faible volume identifié plus haut.

| Source | Type | Couverture | Accès |
|---|---|---|---|
| **Jooble API** | API généraliste | Couvre le Bénin (agrégateur multi-pays) | Gratuite avec inscription — clé API à obtenir sur jooble.org, incluse dans les headers de requête. Nécessite un filtrage côté script (mots-clés dev) car généraliste tous secteurs |
| **We Work Remotely** | RSS par catégorie | 100% remote, monde entier | Gratuit, sans clé. Flux dédiés : `weworkremotely.com/categories/remote-full-stack-programming-jobs.rss`, `remote-back-end-programming-jobs.rss`, `remote-front-end-programming-jobs.rss` |
| **RemoteOK** | API JSON | 100% remote, monde entier | Gratuit, sans authentification. `remoteok.com/api?tag=dev`. **Condition d'usage impérative** : mentionner RemoteOK comme source et lier directement vers l'annonce originale (pas de redirection intermédiaire) — cohérent avec le bouton "Postuler → source originale" déjà prévu |

**Piste V2 non retenue pour ce sprint** : contacter emploibenin.com pour un accès API ou export dédié, ce qui donnerait une vraie exclusivité sur les offres locales physiques. À explorer hors délai du challenge.

---

## 5. Pipeline de collecte

```
Sources (Jooble API + WWR RSS ×3 + RemoteOK API)
       ↓
GitHub Actions — cron 2x/jour
       ↓
Script Node : fetch → parsing → nettoyage
       ↓
Calcul fingerprint → comparaison avec jobs existants → rejet si doublon
       ↓
Catégorisation :
  1. Règles mots-clés sur titre + description (90% des cas)
  2. Si aucune catégorie détectée avec confiance → appel IA (Groq/Ollama) en fallback
       ↓
Insertion dans Supabase (table jobs)
```

**Note d'attribution** : pour RemoteOK, le lien "Postuler" doit pointer directement vers l'URL de l'annonce sur RemoteOK, sans redirection intermédiaire — à respecter dans le champ `original_url` de la table `jobs`.

**Règles de catégorisation (exemples)** :
- Titre contient "react", "vue", "frontend" → `frontend`
- Titre contient "node", "django", "backend", "API" → `backend`
- Titre contient "devops", "kubernetes", "CI/CD" → `devops`
- Titre contient "wordpress", "woocommerce" → `wordpress`
- Aucune correspondance claire → fallback IA avec prompt court, réponse JSON structurée

---

## 6. Algorithme de matching (pseudocode)

```
fonction calculerScore(offre, profil):
    score = 0

    si offre.category == profil.category:
        score += 50

    tags_communs = intersection(offre.stack_tags, profil.stack)
    score += (tags_communs.length / profil.stack.length) * 40

    si offre.location == profil.location_pref OU offre.remote == true:
        score += 10

    retourner score  // sur 100
```

Utilisé pour :
- Trier le dashboard "Pour toi" (offres avec score ≥ seuil, ex. 40)
- Sélectionner les offres incluses dans la notification push du matin (top 3-5 par profil)

---

## 7. Notifications push — flux complet

1. Utilisateur crée son compte → profil rempli.
2. La PWA demande la permission de notification (uniquement après un geste explicite, jamais au chargement).
3. Le service worker génère un `PushSubscription` (endpoint + clés `p256dh`/`auth`).
4. Cette subscription est envoyée à l'API et stockée dans `push_subscriptions`, liée à `user_id`.
5. Chaque matin à 9h (heure Bénin) : Vercel Cron déclenche une fonction serveur.
6. La fonction : pour chaque profil actif → calcule les offres du jour avec score élevé → envoie via `web-push` à chaque `PushSubscription` correspondante.
7. Clic sur la notif → ouvre directement la fiche de l'offre dans la PWA.

**Point d'attention iOS** : le push PWA ne fonctionne sur iPhone que si l'utilisateur a fait "Ajouter à l'écran d'accueil" (iOS 16.4+). Sur Android/Chrome, ça fonctionne sans installation. Prévoir un message clair à l'écran d'accueil iOS invitant à installer l'app pour activer les alertes.

---

## 8. Écrans (cohérents avec le wireframe validé)

1. **Accueil** — pitch, aperçu du flux, CTA vers inscription ou liste publique
2. **Onboarding / Profil** — catégorie, niveau, stack (multi-select), préférence de localisation
3. **Liste des offres (publique)** — filtrable, accessible sans compte
4. **Dashboard "Pour toi"** — offres triées par score, réservé aux comptes
5. **Détail d'une offre** — description, tags, bouton "Postuler → source originale"
6. **Paramètres notifications** — activer/désactiver, modifier le profil

---

## 9. Plan de sprint — lundi → vendredi midi

### Lundi
- Création projet Supabase (Mohamed — tâche manuelle) : projet, récupération des clés API.
- Schéma de base de données complet (tables ci-dessus) via migrations SQL.
- Setup Auth (magic link) — configuration Supabase Auth.
- Scaffold Next.js + Tailwind, déploiement squelette sur Vercel (page blanche mais pipeline CI/CD fonctionnel).
- Inscription sur jooble.org et récupération de la clé API (tâche manuelle Mohamed).

### Mardi
- Écran Onboarding / Profil (formulaire catégorie, niveau, stack, localisation) + sauvegarde en base.
- Script de collecte v1 (fetch + parsing + nettoyage), testé manuellement en local sur les sources choisies.
- Système de fingerprint / détection de doublons.

### Mercredi
- Automatisation via GitHub Actions (cron 2x/jour) — secrets à configurer par Mohamed (clés Supabase en variables d'environnement GitHub).
- Catégorisation par règles + fallback IA, testée sur un échantillon réel d'offres collectées.
- Vérification manuelle de la qualité de catégorisation (Mohamed relit un échantillon).

### Jeudi
- Page Liste des offres (publique) avec filtres.
- Page Détail d'une offre.
- Dashboard "Pour toi" avec calcul de score et tri.
- Intégration de l'algorithme de matching.

### Vendredi matin
- Génération des clés VAPID (tâche manuelle Mohamed — `npx web-push generate-vapid-keys`, à stocker en variables d'environnement).
- Implémentation du service worker + demande de permission + stockage des subscriptions.
- Fonction Vercel Cron pour l'envoi quotidien à 9h.
- **Test réel sur téléphone Android** (tâche manuelle Mohamed — impossible à automatiser, nécessite un vrai appareil).
- Corrections de bugs, responsive, déploiement final.
- **Livraison avant midi.**

---

## 10. Tâches réservées à Mohamed (non automatisables par Claude Code)

- Création du projet Supabase et récupération des clés API.
- Inscription sur jooble.org et récupération de la clé API.
- Configuration des secrets GitHub Actions et variables d'environnement Vercel.
- Génération des clés VAPID.
- Test de la permission et de la réception des notifications sur un téléphone Android réel.
- Relecture qualitative d'un échantillon d'offres catégorisées (validation des règles).
- Décision finale sur le nom de domaine / sous-domaine Vercel.

---

## 11. Risques identifiés

| Risque | Impact | Mitigation |
|---|---|---|
| Peu d'offres strictement "physiques Bénin" | Le feed est dominé par du remote international | Assumé et communiqué comme positionnement du produit dès le départ, pas un correctif après coup |
| Jooble renvoie beaucoup de bruit hors-tech | Pollution du feed si le filtrage échoue | Filtrage mots-clés strict côté script avant insertion, rejet des offres non catégorisables avec confiance |
| Push non fonctionnel sur iOS sans install | Utilisateurs iPhone frustrés | Message explicite invitant à "Ajouter à l'écran d'accueil" |
| Dédup imparfaite (offres légèrement reformulées) | Doublons visibles | Fingerprint sur titre+entreprise normalisés, acceptable pour un MVP, affinable en V2 |
| Sources qui changent de format | Pipeline cassé silencieusement | Log d'erreur visible dans GitHub Actions, vérification manuelle rapide |
| Non-respect de l'attribution RemoteOK | Risque de coupure d'accès à la source | Lien direct systématique vers l'annonce originale, mention "via RemoteOK" affichée sur la fiche |

---

## 12. Hors périmètre (V2 potentielle)

- Compte entreprise pour publier directement des offres
- Statistiques marché (salaires, métiers les plus demandés)
- CV intelligent / lettre de motivation générée
- Multi-langue (anglais)
- Favoris / historique des offres consultées
- Partenariat avec emploibenin.com (ou équivalent) pour un accès API/export dédié aux offres physiques locales

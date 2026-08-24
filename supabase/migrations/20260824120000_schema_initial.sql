-- Schema initial de Balise : profils, sources, offres, abonnements push.
-- Les valeurs d'enum sont en anglais et sans accent : elles voyagent dans les
-- URL de filtrage et dans le JSON de l'API, ou un caractere accentue impose un
-- encodage a chaque passage. L'affichage en francais se fait cote interface.

create type job_category as enum (
  'frontend', 'backend', 'fullstack', 'mobile', 'wordpress', 'devops'
);

create type experience_level as enum ('junior', 'mid', 'senior');

create type location_pref as enum ('benin', 'africa', 'remote', 'international');

-- Termes du droit du travail francais, gardes tels quels : les traduire
-- ferait perdre la correspondance avec ce qu'annoncent les offres.
create type contract_type as enum ('cdi', 'cdd', 'freelance', 'stage');

create type source_type as enum ('rss', 'api');


-- Profil developpeur : une ligne par utilisateur, la cle primaire EST l'id
-- Supabase Auth. Pas de colonne user_id separee, qui autoriserait deux profils
-- pour un meme compte et rendrait le matching ambigu.
create table developer_profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  category      job_category  not null,
  level         experience_level not null,
  stack         text[]        not null default '{}',
  location_pref location_pref not null,
  created_at    timestamptz   not null default now()
);


-- Sources de collecte. La liste est configuree en base plutot qu'en dur dans le
-- script : desactiver une source qui change de format ne demande alors ni
-- deploiement ni relecture de code.
create table sources (
  id              uuid primary key default gen_random_uuid(),
  name            text        not null,
  type            source_type not null,
  url             text        not null unique,
  active          boolean     not null default true,
  last_fetched_at timestamptz
);


create table jobs (
  id            uuid primary key default gen_random_uuid(),
  -- restrict, pas cascade : supprimer une source par erreur viderait le feed
  -- sans avertissement. Une source qui n'a plus lieu d'etre se desactive.
  source_id     uuid         not null references sources (id) on delete restrict,
  title         text         not null,
  company       text,
  description   text,
  -- not null : une offre non categorisable avec confiance est rejetee par le
  -- script, jamais inseree avec une categorie par defaut qui polluerait le feed.
  category      job_category not null,
  stack_tags    text[]       not null default '{}',
  location      text,
  remote        boolean      not null default false,
  contract_type contract_type,
  level         experience_level,
  -- Pour RemoteOK, doit pointer directement vers l'annonce d'origine, sans
  -- redirection intermediaire : c'est une condition d'usage de leur API.
  original_url  text         not null,
  -- Hash titre+entreprise+url normalises. L'unicite est portee par la base et
  -- non par le script : deux executions concurrentes du cron inserereraient
  -- sinon le meme doublon, chacune ayant lu avant que l'autre n'ecrive.
  fingerprint   text         not null unique,
  published_at  timestamptz,
  fetched_at    timestamptz  not null default now()
);

-- Feed public : tri par date de publication, filtre par categorie.
create index jobs_published_at_idx on jobs (published_at desc nulls last);
create index jobs_category_idx on jobs (category);
-- Matching : intersection entre stack_tags et la stack du profil.
create index jobs_stack_tags_idx on jobs using gin (stack_tags);


create table push_subscriptions (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users (id) on delete cascade,
  -- unique : un navigateur qui re-souscrit renvoie le meme endpoint. Sans cette
  -- contrainte, l'utilisateur recevrait la notification en double a chaque
  -- reinstallation de la PWA.
  endpoint    text        not null unique,
  keys_p256dh text        not null,
  keys_auth   text        not null,
  created_at  timestamptz not null default now()
);

create index push_subscriptions_user_id_idx on push_subscriptions (user_id);

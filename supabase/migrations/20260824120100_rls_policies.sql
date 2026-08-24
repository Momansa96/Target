-- Row Level Security. Le script de collecte et le cron de notification tournent
-- avec la cle service_role, qui contourne RLS : les politiques ci-dessous ne
-- decrivent donc que ce que voit un visiteur anonyme ou un utilisateur connecte.

-- Un profil n'est lisible et modifiable que par son proprietaire. La stack et le
-- niveau d'un developpeur n'ont aucune raison d'etre publics.
alter table developer_profiles enable row level security;

create policy "profil lisible par son proprietaire"
  on developer_profiles for select
  using (auth.uid() = id);

create policy "profil creable par son proprietaire"
  on developer_profiles for insert
  with check (auth.uid() = id);

create policy "profil modifiable par son proprietaire"
  on developer_profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "profil supprimable par son proprietaire"
  on developer_profiles for delete
  using (auth.uid() = id);


-- Le feed est public et sans compte : c'est le canal de decouverte et de SEO.
-- Lecture ouverte a tous, ecriture reservee au service_role (collecte).
alter table jobs enable row level security;

create policy "offres lisibles publiquement"
  on jobs for select
  to anon, authenticated
  using (true);


-- Aucune politique : RLS actif sans policy refuse tout au client. La liste des
-- sources, cles et URL de collecte comprises, ne regarde que le script.
alter table sources enable row level security;


-- Un abonnement push contient l'endpoint qui permet d'envoyer une notification
-- au navigateur : le laisser lisible reviendrait a laisser n'importe qui
-- notifier n'importe quel utilisateur.
alter table push_subscriptions enable row level security;

create policy "abonnement lisible par son proprietaire"
  on push_subscriptions for select
  using (auth.uid() = user_id);

create policy "abonnement creable par son proprietaire"
  on push_subscriptions for insert
  with check (auth.uid() = user_id);

create policy "abonnement supprimable par son proprietaire"
  on push_subscriptions for delete
  using (auth.uid() = user_id);

-- Passage de Supabase Auth a Clerk comme fournisseur d'identite.
--
-- Clerk emet des identifiants de la forme "user_2abc..." : une chaine, pas un
-- uuid, et sans ligne correspondante dans auth.users. Les deux tables liees a
-- l'utilisateur changent donc de type de cle et perdent leur clef etrangere.
--
-- Consequence a assumer : plus aucune contrainte d'integrite ne garantit qu'un
-- profil corresponde a un compte existant. La suppression d'un compte cote
-- Clerk ne cascade plus ; il faudra un webhook Clerk pour nettoyer, sans quoi
-- des profils orphelins s'accumuleront.
--
-- Migration jouee sur une base vide : aucune conversion de donnee existante
-- n'est en jeu. Elle ne serait pas rejouable telle quelle sur une base peuplee
-- d'identifiants Supabase, qui n'ont pas d'equivalent Clerk.

-- Les politiques d'abord : Postgres refuse d'alterer le type d'une colonne dont
-- depend une politique, et le message ne dit pas laquelle des sept est en cause.
drop policy "profil lisible par son proprietaire" on developer_profiles;
drop policy "profil creable par son proprietaire" on developer_profiles;
drop policy "profil modifiable par son proprietaire" on developer_profiles;
drop policy "profil supprimable par son proprietaire" on developer_profiles;
drop policy "abonnement lisible par son proprietaire" on push_subscriptions;
drop policy "abonnement creable par son proprietaire" on push_subscriptions;
drop policy "abonnement supprimable par son proprietaire" on push_subscriptions;


alter table developer_profiles drop constraint developer_profiles_id_fkey;
alter table developer_profiles alter column id type text using id::text;

alter table push_subscriptions drop constraint push_subscriptions_user_id_fkey;
alter table push_subscriptions alter column user_id type text using user_id::text;


-- auth.uid() lit le claim "sub" en le convertissant en uuid : avec un
-- identifiant Clerk, la conversion echoue et la politique refuse tout, sans
-- message. On lit donc le claim en texte.


create policy "profil lisible par son proprietaire"
  on developer_profiles for select
  to authenticated
  using ((auth.jwt() ->> 'sub') = id);

create policy "profil creable par son proprietaire"
  on developer_profiles for insert
  to authenticated
  with check ((auth.jwt() ->> 'sub') = id);

create policy "profil modifiable par son proprietaire"
  on developer_profiles for update
  to authenticated
  using ((auth.jwt() ->> 'sub') = id)
  with check ((auth.jwt() ->> 'sub') = id);

create policy "profil supprimable par son proprietaire"
  on developer_profiles for delete
  to authenticated
  using ((auth.jwt() ->> 'sub') = id);


create policy "abonnement lisible par son proprietaire"
  on push_subscriptions for select
  to authenticated
  using ((auth.jwt() ->> 'sub') = user_id);

create policy "abonnement creable par son proprietaire"
  on push_subscriptions for insert
  to authenticated
  with check ((auth.jwt() ->> 'sub') = user_id);

create policy "abonnement supprimable par son proprietaire"
  on push_subscriptions for delete
  to authenticated
  using ((auth.jwt() ->> 'sub') = user_id);

-- Sources de collecte retenues au cahier des charges. Inserees par migration et
-- non par seed.sql : seed.sql ne joue qu'a la reinitialisation d'une base locale,
-- alors que ces lignes sont de la configuration necessaire en production.
--
-- on conflict do nothing sur l'url : rejouer la migration sur une base deja
-- peuplee ne doit ni echouer ni dupliquer une source.
--
-- Aucun job board beninois n'apparait ici : emploibenin.com, novojob.com,
-- bjemploi.com et jobbenin.com n'exposent ni RSS ni API publique, et les
-- scraper sans autorisation a ete ecarte.

insert into sources (name, type, url, active) values
  -- Generaliste tous secteurs, couvre le Benin. Necessite une cle API et un
  -- filtrage mots-cles strict cote script, sans quoi le feed se remplit
  -- d'offres hors tech.
  ('Jooble', 'api', 'https://jooble.org/api', true),

  ('We Work Remotely — Full-Stack', 'rss',
   'https://weworkremotely.com/categories/remote-full-stack-programming-jobs.rss', true),
  ('We Work Remotely — Back-End', 'rss',
   'https://weworkremotely.com/categories/remote-back-end-programming-jobs.rss', true),
  ('We Work Remotely — Front-End', 'rss',
   'https://weworkremotely.com/categories/remote-front-end-programming-jobs.rss', true),

  -- Sans authentification. L'attribution est une condition d'usage : la fiche
  -- affiche "via RemoteOK" et original_url pointe directement vers l'annonce.
  ('RemoteOK', 'api', 'https://remoteok.com/api?tag=dev', true)
on conflict (url) do nothing;

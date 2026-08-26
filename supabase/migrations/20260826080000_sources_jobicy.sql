-- Jooble sort, Jobicy entre.
--
-- Jooble exigeait un formulaire d'inscription qui refuse les numeros de
-- telephone beninois : la cle est donc inaccessible, pas seulement en retard.
-- La source est desactivee et non supprimee — la ligne garde l'historique de la
-- decision, et la reactiver tiendra en un UPDATE si un autre canal s'ouvre.
--
-- Consequence produit a assumer : Jooble etait la seule source couvrant des
-- offres physiquement au Benin. Le positionnement "opportunites tech pour
-- developpeurs beninois, y compris a distance" devient definitif la ou le
-- cahier des charges le presentait comme une attenuation.
update sources set active = false where url = 'https://jooble.org/api';

-- Jobicy : API publique sans cle, verifiee le 26 aout 2026.
--
-- Retenue apres examen des conditions de trois candidates. Remotive a ete
-- ecartee : ses conditions interdisent explicitement d'afficher leurs offres
-- pour collecter des inscriptions, ce qui est le modele meme de Balise.
-- Arbeitnow ne publie aucune condition sur sa page d'API.
--
-- Jobicy autorise la reprise ("You may use Jobicy listings in your own products
-- and user experiences without requesting individual permission") a condition
-- de citer la source et de conserver l'URL canonique — meme regle que RemoteOK,
-- deja respectee par original_url.
--
-- Seule source a declarer un niveau d'experience, la ou les autres obligent a
-- le deviner du titre.
insert into sources (name, type, url, active) values
  ('Jobicy', 'api', 'https://jobicy.com/api/v2/remote-jobs?count=50&industry=dev', true)
on conflict (url) do nothing;

-- Logo de l'entreprise, fourni par We Work Remotely et Jobicy.
--
-- Nullable et sans valeur par defaut : toutes les offres deja collectees
-- l'auront vide, et certaines sources ne le fournissent pas du tout.
-- L'interface doit donc traiter son absence comme un cas normal, pas comme une
-- anomalie — un carre vide serait pire que pas de logo.
alter table jobs add column company_logo text;

-- Créer d'abord le compte dans Supabase > Auth > Users (invitation).
-- Remplacer l'adresse ci-dessous par l'adresse exacte du propriétaire.
-- Exécuter uniquement dans le projet MediaPopuli, après schema.sql.
insert into public.mp_staff(user_id,display_name,email,role,active)
select id, 'Propriétaire MediaPopuli', email, 'owner', true from auth.users
where lower(email)=lower('REMPLACER_PAR_ADRESSE_DU_PROPRIETAIRE')
and email_confirmed_at is not null
on conflict(user_id) do nothing;

-- MediaPopuli : schéma initial réservé à un projet Supabase dédié.
-- Appliquer une seule fois via SQL Editor, puis seed.sql. Aucun secret dans ce fichier.
begin;
create schema mp_private;
revoke all on schema mp_private from public;
grant usage on schema mp_private to authenticated;
create type public.mp_role as enum ('owner','admin','editor','reviewer','recruiter','commercial','data_manager','technician','reader');
create type public.mp_status as enum ('draft','review','published','archived');
create type public.mp_kind as enum ('reports','jobs','regions','campaigns','social','tweets','radio','rates','settings','translations','seo');
create type public.mp_inbox_kind as enum ('application','production','advertising','radio_question','download','donation');
create table public.mp_staff (
 user_id uuid primary key references auth.users(id) on delete restrict,
 display_name text not null check(length(display_name) between 1 and 120),
 email text not null,
 role public.mp_role not null default 'reader',
 active boolean not null default true,
 created_at timestamptz not null default now()
);
create table public.mp_content (
 id uuid primary key default gen_random_uuid(),
 kind public.mp_kind not null,
 slug text not null check(slug ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=200000),
 status public.mp_status not null default 'draft',
 owner_id uuid references public.mp_staff(user_id) on delete restrict,
 position integer not null default 0 check(position between 0 and 100000),
 version integer not null default 1,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(kind,slug)
);
-- Les versions publiées sont physiquement séparées des brouillons.
create table public.mp_public_content (
 content_id uuid primary key references public.mp_content(id) on delete cascade,
 kind public.mp_kind not null, slug text not null, payload jsonb not null,
 position integer not null default 0, published_at timestamptz not null default now(),
 unique(kind,slug)
);
create table public.mp_revisions (
 id bigint generated always as identity primary key,
 content_id uuid not null references public.mp_content(id) on delete restrict,
 version integer not null, payload jsonb not null, status public.mp_status not null,
 actor uuid references public.mp_staff(user_id), created_at timestamptz default now(),
 unique(content_id,version)
);
create table public.mp_inbox (
 id uuid primary key default gen_random_uuid(), kind public.mp_inbox_kind not null,
 subject text not null, email text, payload jsonb not null default '{}'::jsonb,
 status text not null default 'new' check(status in ('new','in_progress','processed','closed')),
 cv_path text, cv_name text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.mp_audit (
 id bigint generated always as identity primary key, actor uuid,
 entity text not null, entity_id text not null, action text not null, details jsonb not null default '{}',
 created_at timestamptz not null default now()
);
create index mp_content_owner on public.mp_content(owner_id);
create index mp_content_kind_status on public.mp_content(kind,status,updated_at desc);
create index mp_public_sort on public.mp_public_content(kind,position);
create index mp_inbox_queue on public.mp_inbox(kind,status,created_at desc);
create index mp_inbox_cv on public.mp_inbox(cv_path) where cv_path is not null;
create index mp_audit_recent on public.mp_audit(created_at desc);

-- Fonctions d'autorisation internes non exposées via PostgREST.
create function mp_private.staff_role() returns public.mp_role language sql stable security definer set search_path='' as $$
 select role from public.mp_staff where user_id=(select auth.uid()) and active
$$;
create function mp_private.can_kind(k public.mp_kind) returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce(case mp_private.staff_role()
 when 'owner' then true when 'admin' then true
 when 'editor' then k in ('reports','social','tweets','translations','seo')
 when 'reviewer' then k in ('reports','social','tweets','translations','seo')
 when 'recruiter' then k='jobs'
 when 'commercial' then k in ('campaigns','rates')
 when 'data_manager' then k='regions'
 when 'technician' then k in ('radio','settings')
 when 'reader' then true else false end,false)
$$;
create function mp_private.can_publish(k public.mp_kind) returns boolean language sql stable security invoker set search_path='' as $$
 select mp_private.can_kind(k) and mp_private.staff_role() in ('owner','admin','reviewer','recruiter','commercial','data_manager','technician')
$$;
create function mp_private.can_read_content(k public.mp_kind, o uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select mp_private.can_kind(k) and (mp_private.staff_role()<>'editor' or o=(select auth.uid()))
$$;
create function mp_private.can_inbox(k public.mp_inbox_kind) returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce(case mp_private.staff_role()
 when 'owner' then true when 'admin' then true
 when 'recruiter' then k='application'
 when 'commercial' then k in ('production','advertising','donation')
 when 'technician' then k='radio_question'
 when 'data_manager' then k='download' else false end,false)
$$;
revoke all on all functions in schema mp_private from public;
grant execute on all functions in schema mp_private to authenticated;

alter table public.mp_staff enable row level security;
alter table public.mp_content enable row level security;
alter table public.mp_public_content enable row level security;
alter table public.mp_revisions enable row level security;
alter table public.mp_inbox enable row level security;
alter table public.mp_audit enable row level security;
revoke all on public.mp_staff,public.mp_content,public.mp_public_content,public.mp_revisions,public.mp_inbox,public.mp_audit from anon,authenticated;
grant select on public.mp_public_content to anon,authenticated;
grant select on public.mp_staff,public.mp_content,public.mp_revisions,public.mp_inbox,public.mp_audit to authenticated;
grant insert(kind,slug,payload,position,status) on public.mp_content to authenticated;
grant update(payload,position,status,owner_id) on public.mp_content to authenticated;
grant update(display_name,role,active) on public.mp_staff to authenticated;
grant update(status) on public.mp_inbox to authenticated;
grant all on public.mp_staff,public.mp_content,public.mp_public_content,public.mp_revisions,public.mp_inbox,public.mp_audit to service_role;
grant usage,select on all sequences in schema public to service_role;
create policy mp_staff_read on public.mp_staff for select to authenticated using(
 user_id=(select auth.uid()) or (select mp_private.staff_role()) in ('owner','admin') or ((select mp_private.staff_role())='reviewer' and role='editor')
);
create policy mp_staff_manage on public.mp_staff for update to authenticated using (
 (select mp_private.staff_role())='owner' and user_id<>(select auth.uid()) and role<>'owner'
) with check ((select mp_private.staff_role())='owner' and user_id<>(select auth.uid()) and role<>'owner');
create policy mp_content_read on public.mp_content for select to authenticated using(mp_private.can_read_content(kind,owner_id));
create policy mp_content_create on public.mp_content for insert to authenticated with check(
 mp_private.can_kind(kind) and (select mp_private.staff_role())<>'reader' and owner_id=(select auth.uid())
);
create policy mp_content_edit on public.mp_content for update to authenticated using(
 mp_private.can_read_content(kind,owner_id) and (select mp_private.staff_role())<>'reader'
) with check(mp_private.can_read_content(kind,owner_id) and (select mp_private.staff_role())<>'reader');
create policy mp_public_read on public.mp_public_content for select to anon,authenticated using(true);
create policy mp_revision_read on public.mp_revisions for select to authenticated using(
 exists(select 1 from public.mp_content c where c.id=content_id)
);
create policy mp_inbox_read on public.mp_inbox for select to authenticated using(mp_private.can_inbox(kind));
create policy mp_inbox_update on public.mp_inbox for update to authenticated using(mp_private.can_inbox(kind)) with check(mp_private.can_inbox(kind));
create policy mp_audit_read on public.mp_audit for select to authenticated using((select mp_private.staff_role()) in ('owner','admin'));

-- Imposer le workflow même si un utilisateur contourne l'interface.
create function mp_private.guard_content() returns trigger language plpgsql security invoker set search_path='' as $$
declare r public.mp_role;
begin
 if auth.uid() is not null then
  r:=mp_private.staff_role();
  if r is null or r='reader' or not mp_private.can_kind(new.kind) then raise exception 'Action non autorisée'; end if;
  if tg_op='INSERT' then
   new.owner_id:=auth.uid();
   if new.status<>'draft' then raise exception 'Créer en brouillon'; end if;
  else
   if old.kind<>new.kind or old.slug<>new.slug then raise exception 'Identité de fiche immuable'; end if;
   if old.owner_id is distinct from new.owner_id then
    if r not in ('owner','admin','reviewer') or new.kind not in ('reports','social','tweets','translations','seo') or old.status not in ('draft','review') or not exists(select 1 from public.mp_staff s where s.user_id=new.owner_id and s.active and s.role='editor') then raise exception 'Affectation non autorisée'; end if;
   end if;
   if r='editor' and (old.owner_id is distinct from auth.uid() or old.status not in ('draft','review') or new.status not in ('draft','review')) then raise exception 'Validation requise'; end if;
   if new.status in ('published','archived') and not mp_private.can_publish(new.kind) then raise exception 'Publication non autorisée'; end if;
   if new.status='published' and old.status not in ('review','published') then raise exception 'Soumettre en validation avant publication'; end if;
   if old.status='published' and new.status='published' and new.payload is distinct from old.payload then raise exception 'Créer un brouillon avant modification'; end if;
  end if;
 end if;
 if tg_op='UPDATE' then new.version:=old.version+1;new.updated_at:=now(); end if;
 return new;
end $$;
create trigger mp_guard_content before insert or update on public.mp_content for each row execute function mp_private.guard_content();
-- Trigger interne : copie uniquement la version publiée + historique append-only.
create function mp_private.snapshot_content() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.mp_revisions(content_id,version,payload,status,actor) values(new.id,new.version,new.payload,new.status,auth.uid());
 if new.status='published' then
  insert into public.mp_public_content(content_id,kind,slug,payload,position)
   values(new.id,new.kind,new.slug,(
  select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) from jsonb_each(new.payload)
  where key=any(case new.kind
    when 'reports' then array['title','theme','format','region','readTime','excerpt','body','image','videoUrl']
    when 'jobs' then array['title','org','region','theme','contract','deadline','description','applyUrl']
    when 'regions' then array['name','lat','lng','caseStudy','orgs']
    when 'campaigns' then array['title','org','url','image']
    when 'social' then array['title','type','icon','url','image']
    when 'tweets' then array['text','date','url','image']
    when 'radio' then array['title','audioUrl']
    when 'rates' then array['title','base','written','av','pack','langExtra']
    when 'settings' then array['title','heroTitle','heroDescription','heroVideo','facebook','instagram','twitter','youtube','contactEmail','mapUpdated']
    when 'translations' then array['title','lang','key','value']
    when 'seo' then array['title','description']
  end)
 ),new.position)
   on conflict(content_id) do update set payload=excluded.payload,position=excluded.position,published_at=now();
 elsif new.status='archived' then delete from public.mp_public_content where content_id=new.id;
 end if;
 insert into public.mp_audit(actor,entity,entity_id,action,details)
  values(auth.uid(),'content',new.id::text,case when tg_op='INSERT' then 'create' else 'update' end,jsonb_build_object('kind',new.kind,'slug',new.slug,'status',new.status,'version',new.version,'assignee',new.owner_id));
 return new;
end $$;
create trigger mp_snapshot after insert or update on public.mp_content for each row execute function mp_private.snapshot_content();
create function mp_private.audit_staff() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.mp_audit(actor,entity,entity_id,action,details) values(auth.uid(),'staff',new.user_id::text,tg_op,jsonb_build_object('role',new.role,'active',new.active));
 return new;
end $$;
create trigger mp_audit_staff after insert or update on public.mp_staff for each row execute function mp_private.audit_staff();
create function mp_private.audit_inbox() returns trigger language plpgsql security definer set search_path='' as $$
begin
 new.updated_at:=now();
 insert into public.mp_audit(actor,entity,entity_id,action,details) values(auth.uid(),'inbox',new.id::text,tg_op,jsonb_build_object('kind',new.kind,'status',new.status));
 return new;
end $$;
create trigger mp_audit_inbox before insert or update on public.mp_inbox for each row execute function mp_private.audit_inbox();
revoke all on function mp_private.snapshot_content(),mp_private.audit_staff(),mp_private.audit_inbox(),mp_private.guard_content() from public,anon,authenticated;
-- CV privés. La lecture nécessite le rôle RH ou administrateur ET un dossier existant.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('mp-cv','mp-cv',false,10485760,array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict(id) do nothing;
create policy mp_cv_read on storage.objects for select to authenticated using(
 bucket_id='mp-cv' and exists(select 1 from public.mp_inbox i where i.cv_path=name and i.kind='application' and mp_private.can_inbox(i.kind))
);
-- Compteur horaire pseudonymisé anti-abus. Le secret HMAC reste côté serveur.
create table mp_private.submission_limits(key text not null, bucket timestamptz not null, attempts int not null, primary key(key,bucket));
grant usage on schema mp_private to service_role;
grant select,insert,update,delete on mp_private.submission_limits to service_role;
create function public.mp_take_submission_slot(p_key text) returns boolean language plpgsql security invoker set search_path='' as $$
declare n int; declare h timestamptz:=date_trunc('hour',now());
begin
 if p_key !~ '^[a-f0-9]{64}$' then return false; end if;
 delete from mp_private.submission_limits where bucket<h-interval '2 hours';
 insert into mp_private.submission_limits(key,bucket,attempts) values(p_key,h,1)
 on conflict(key,bucket) do update set attempts=mp_private.submission_limits.attempts+1
 returning attempts into n;
 return n<=8;
end $$;
revoke all on function public.mp_take_submission_slot(text) from public,anon,authenticated;
grant execute on function public.mp_take_submission_slot(text) to service_role;
commit;

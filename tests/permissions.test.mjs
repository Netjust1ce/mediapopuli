import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
const owner='11111111-1111-4111-8111-111111111111',editor='22222222-2222-4222-8222-222222222222',reviewer='33333333-3333-4333-8333-333333333333',recruiter='44444444-4444-4444-8444-444444444444',reader='55555555-5555-4555-8555-555555555555';
test('RLS, workflow, version publique indépendante, données privées et désactivation',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema auth to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated,service_role;
 create schema storage;create table storage.buckets(id text primary key,name text,public bool,file_size_limit int,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant usage on schema storage to authenticated;grant select on storage.objects to authenticated;
 `)
 await db.exec(fs.readFileSync(new URL('../supabase/schema.sql',import.meta.url),'utf8'))
 await db.exec(fs.readFileSync(new URL('../supabase/seed.sql',import.meta.url),'utf8'))
 assert.equal((await db.query('select count(*)::int n from public.mp_public_content')).rows[0].n,40)
 for(const [id,role] of [[owner,'owner'],[editor,'editor'],[reviewer,'reviewer'],[recruiter,'recruiter'],[reader,'reader']]){
  await db.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())',[id,role+'@example.invalid'])
  await db.query('insert into public.mp_staff(user_id,display_name,email,role) values($1,$2,$3,$4)',[id,role,role+'@example.invalid',role])
 }
 const role=async(id,r='authenticated')=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id||'']);await db.exec('set role '+r)}
 await role(null,'anon');
 assert.equal((await db.query('select count(*)::int n from public.mp_public_content')).rows[0].n,40)
 await assert.rejects(db.query('select * from public.mp_content'),/permission denied/)
 await assert.rejects(db.query('select * from public.mp_inbox'),/permission denied/)
 await role(editor)
 assert.equal((await db.query('select count(*)::int n from public.mp_content')).rows[0].n,0)
 const {rows:[item]}=await db.query("insert into public.mp_content(kind,slug,payload) values('reports','test-editeur',$1) returning id,version",[{title:'Brouillon de test',privateNote:'NE PAS PUBLIER'}])
 const id=item.id
 await assert.rejects(db.query("insert into public.mp_content(kind,slug,payload) values('jobs','interdit','{}')"),/non autorisée|row-level/)
 await assert.rejects(db.query("update public.mp_content set status='published' where id=$1",[id]),/Validation requise|Publication non autorisée/)
 await db.query("update public.mp_content set status='review' where id=$1",[id])
 await role(reviewer)
 await db.query("update public.mp_content set status='published' where id=$1",[id])
 await role(null,'anon')
 let pub=(await db.query("select payload from public.mp_public_content where slug='test-editeur'")).rows[0].payload
 assert.equal(pub.title,'Brouillon de test');assert.equal(pub.privateNote,undefined)
 await role(reviewer)
 await db.query("update public.mp_content set status='draft' where id=$1",[id])
 await db.query("update public.mp_content set payload=$2 where id=$1",[id,{title:'Nouvelle version'}])
 await role(null,'anon')
 assert.equal((await db.query("select payload from public.mp_public_content where slug='test-editeur'")).rows[0].payload.title,'Brouillon de test')
 await role(reviewer)
 await db.query("update public.mp_content set status='review' where id=$1",[id])
 await db.query("update public.mp_content set status='published' where id=$1",[id])
 await db.query("update public.mp_content set status='archived' where id=$1",[id])
 assert.equal((await db.query("select count(*)::int n from public.mp_revisions where content_id=$1",[id])).rows[0].n,8)
 await role(null,'anon')
 assert.equal((await db.query("select * from public.mp_public_content where slug='test-editeur'")).rows.length,0)
 await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub','',false)");
 const {rows:[application]}=await db.query("insert into public.mp_inbox(kind,subject,payload,cv_path) values('application','CV fictif','{}','test/cv.pdf') returning id")
 await db.query("insert into storage.objects(bucket_id,name) values('mp-cv','test/cv.pdf')")
 await role(reader);assert.equal((await db.query('select * from public.mp_inbox')).rows.length,0)
 await role(editor);assert.equal((await db.query('select * from storage.objects')).rows.length,0)
 await role(recruiter);assert.equal((await db.query('select * from public.mp_inbox')).rows.length,1);assert.equal((await db.query('select * from storage.objects')).rows.length,1)
 await db.query("update public.mp_inbox set status='processed' where id=$1",[application.id])
 await role(reviewer);
 await db.query("update public.mp_content set status='draft' where slug='mp-1'");
 await db.query("update public.mp_content set owner_id=$1 where slug='mp-1'",[editor]);
 await role(editor);assert.equal((await db.query("select * from public.mp_content where slug='mp-1'")).rows.length,1);
 await assert.rejects(db.query("update public.mp_content set owner_id=$1 where slug='mp-1'",[reviewer]),/Affectation non autorisée/);
 await role(owner);await db.query("update public.mp_staff set active=false where user_id=$1",[editor])
 await role(editor);assert.equal((await db.query('select * from public.mp_content')).rows.length,0)
 await assert.rejects(db.query("insert into public.mp_content(kind,slug,payload) values('reports','blocked','{}')"),/non autorisée|row-level/)
 await assert.rejects(db.query("select public.mp_take_submission_slot($1)",['a'.repeat(64)]),/permission denied/)
 await role(null,'service_role');
 for(let i=0;i<8;i++)assert.equal((await db.query("select public.mp_take_submission_slot($1) ok",['a'.repeat(64)])).rows[0].ok,true)
 assert.equal((await db.query("select public.mp_take_submission_slot($1) ok",['a'.repeat(64)])).rows[0].ok,false)
 }finally{await db.close()}
})

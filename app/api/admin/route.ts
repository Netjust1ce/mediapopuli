import {NextResponse} from 'next/server'
import {randomUUID} from 'node:crypto'
import {currentStaff,sameOrigin,STAFF_COLUMNS} from '@/lib/access'
import {rows,one,exec,tx,audit} from '@/lib/db'
import {newToken,hashToken} from '@/lib/password'
import {contentNotice,verifyContentMedia} from '@/lib/team'
import {canReadContent,canTransition,canSave,canAssign} from '@/lib/policy'
import {KINDS,ROLES,STATUSES,INBOX_LABELS,allowedKind,canEdit,canPublish,canInbox,slugify,validatePayload,type Kind,type Status,type Content,type Staff,type InboxKind,type Inbox,titleOf} from '@/crm/model'
import type {PoolConnection} from 'mysql2/promise'
export const dynamic='force-dynamic'
export const runtime='nodejs'
const reply=(error:string,status=400)=>NextResponse.json({error},{status})
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
const placeholders=(n:number)=>Array(n).fill('?').join(',')
class Denied extends Error{constructor(message:string,public status=403){super(message)}}
const deny=(message:string,status=403):never=>{throw new Denied(message,status)}
const normalize=(s:Staff)=>({...s,active:!!s.active})
async function loadContent(db:PoolConnection,id:string){return one<Content>('SELECT * FROM mp_content WHERE id=? FOR UPDATE',[id],db)}
async function snapshot(db:PoolConnection,c:Content,profile:Staff,action:string,changed:string[]=[]){
 await exec('INSERT INTO mp_revisions(content_id,version,payload,status,actor) VALUES(?,?,?,?,?)',[c.id,c.version,JSON.stringify(c.payload),c.status,profile.user_id],db)
 if(c.status==='published'&&action!=='assign'){
  const payload=validatePayload(c.kind,c.payload)
  await exec('INSERT INTO mp_public_content(content_id,kind,slug,payload,position) VALUES(?,?,?,?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload),position=VALUES(position),published_at=UTC_TIMESTAMP(3)',[c.id,c.kind,c.slug,JSON.stringify(payload),c.position],db)
 }else if(c.status==='archived')await exec('DELETE FROM mp_public_content WHERE content_id=?',[c.id],db)
 await audit(db,profile.user_id,'content',c.id,action,{kind:c.kind,slug:c.slug,status:c.status,version:c.version,assignee:c.owner_id,title:titleOf(c.payload),changed})
 if(action==='assign'||action==='create'||action==='save'||action==='publish'||action==='transition')await contentNotice(db,c,profile,action)
}
async function finishSave(db:PoolConnection,c:Content,profile:Staff,publish:boolean,action:string,changed:string[]=[]){
 await snapshot(db,c,profile,action,changed)
 if(!publish)return c
 if(!canPublish(profile.role,c.kind))deny('Publication non autorisée')
 for(const status of ['review','published'] as const){
  await exec('UPDATE mp_content SET status=?,version=version+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?',[status,c.id],db)
  c=(await loadContent(db,c.id))!
  await snapshot(db,c,profile,status==='review'?'review':'publish')
 }
 return c
}
export async function GET(req:Request){
 try{
 const ctx=await currentStaff();if(!ctx)return reply('Authentification requise',401)
 const {profile}=ctx,role=profile.role,url=new URL(req.url),revisionId=url.searchParams.get('revisions'),cv=url.searchParams.get('cv'),download=url.searchParams.get('download')
 if(revisionId){
  if(!uuid(revisionId))return reply('Fiche introuvable',404)
  const c=await one<Content>('SELECT kind,owner_id FROM mp_content WHERE id=?',[revisionId])
  if(!c||!canReadContent(profile,c))return reply('Historique indisponible',404)
  return NextResponse.json({revisions:await rows('SELECT * FROM mp_revisions WHERE content_id=? ORDER BY version DESC LIMIT 50',[revisionId])})
 }
 if(cv||download){
  const id=cv||download!
  if(!uuid(id)||!canInbox(role,'application'))return reply('CV indisponible',404)
  const file=await one<{filename:string}>('SELECT v.filename FROM mp_cv v JOIN mp_inbox i ON i.id=v.inbox_id WHERE v.inbox_id=? AND i.kind=?',[id,'application'])
  if(!file)return reply('CV indisponible',404)
  if(cv)return NextResponse.json({url:'/api/admin?download='+encodeURIComponent(id)})
  const body=await one<{bytes:Buffer;filename:string}>('SELECT bytes,filename FROM mp_cv WHERE inbox_id=?',[id])
  if(!body)return reply('CV indisponible',404)
  return new Response(new Uint8Array(body.bytes),{headers:{'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="'+body.filename.replace(/[^a-zA-Z0-9._-]/g,'')+'"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}})
 }
 const kinds=KINDS.filter(k=>allowedKind(role,k)),inboxKinds=(Object.keys(INBOX_LABELS) as InboxKind[]).filter(k=>canInbox(role,k)),priv=['owner','admin'].includes(role)
 const filter='kind IN ('+placeholders(kinds.length)+')'+(role==='editor'?' AND owner_id=?':'')
 const params=[...kinds,...(role==='editor'?[profile.user_id]:[])]
 const [content,inbox,staff,activity,published]=await Promise.all([
  rows<Content>('SELECT * FROM mp_content WHERE '+filter+' ORDER BY updated_at DESC LIMIT 1000',params),
  inboxKinds.length?rows<Inbox>('SELECT * FROM mp_inbox WHERE kind IN ('+placeholders(inboxKinds.length)+') ORDER BY created_at DESC LIMIT 500',inboxKinds):[],
  rows<Staff>('SELECT '+STAFF_COLUMNS+' FROM mp_staff s WHERE '+(priv?'1=1':role==='reviewer'?"s.role='editor' OR s.user_id=?":'s.user_id=?')+' ORDER BY created_at LIMIT 200',priv?[]:[profile.user_id]),
  priv?rows('SELECT * FROM mp_audit ORDER BY created_at DESC,id DESC LIMIT 200'):[],
  rows('SELECT p.content_id,p.published_at FROM mp_public_content p JOIN mp_content c ON c.id=p.content_id WHERE c.'+filter+' LIMIT 1000',params)
 ])
 return NextResponse.json({profile,content,inbox,staff:staff.map(normalize),audit:activity,published})
 }catch(e){console.error('MP admin GET',e instanceof Error?e.name:'error');return reply('Base indisponible ou schéma non installé',503)}
}
export async function POST(req:Request){
 if(!sameOrigin(req))return reply('Requête non autorisée',403)
 const b=await req.json().catch(()=>null);if(!b||typeof b!=='object')return reply('Requête invalide')
 try{
 const ctx=await currentStaff();if(!ctx)return reply('Authentification requise',401)
 const result=await tx(async db=>{
  // Relecture sous verrou : une suspension ou un changement de rôle concurrent ne peut être ignoré.
  const staff=await one<Staff>('SELECT '+STAFF_COLUMNS+' FROM mp_staff s JOIN mp_sessions t ON t.user_id=s.user_id WHERE s.user_id=? AND s.active=1 AND t.token_hash=? AND t.expires_at>UTC_TIMESTAMP(3) FOR UPDATE',[ctx.profile.user_id,hashToken(ctx.token)],db)
  if(!staff)throw new Denied('Session expirée',401)
  const profile=normalize(staff),role=profile.role
  if(b.action==='save'||b.action==='transition'||b.action==='assign'){
   if(!KINDS.includes(b.kind))throw new Denied('Module inconnu',400)
   const kind=b.kind as Kind
   if(!canEdit(role,kind))deny('Autorisation insuffisante')
   const publish=b.action==='save'&&b.publish===true
   if(publish&&!canPublish(role,kind))deny('Publication non autorisée')
   if(b.action==='save'&&!b.id){
    const payload=validatePayload(kind,b.payload),position=Number(b.position??0)
    await verifyContentMedia(db,payload)
    if(!Number.isInteger(position)||position<0||position>100000)deny('Ordre invalide',400)
    const slug=kind==='translations'?slugify(String(payload.lang)+'-'+String(payload.key)):b.slug||slugify(String(payload.title||payload.name||payload.text||'fiche'))+'-'+randomUUID().slice(0,8)
    if(typeof slug!=='string'||!/^[a-z0-9][a-z0-9-]{0,99}$/.test(slug))deny('Identifiant invalide',400)
    if(['settings','rates','seo'].includes(kind)&&slug!==({settings:'website',rates:'production',seo:'home'} as Record<string,string>)[kind])deny('Identifiant réservé',400)
    if(kind==='translations'&&await one('SELECT id FROM mp_content WHERE kind=? AND JSON_UNQUOTE(JSON_EXTRACT(payload, ?))=? AND JSON_UNQUOTE(JSON_EXTRACT(payload, ?))=? LIMIT 1 FOR UPDATE',['translations','$.lang',String(payload.lang),'$.key',String(payload.key)],db))deny('Ce libellé existe déjà. Actualisez la liste et modifiez la fiche existante.',409)
    const id=randomUUID()
    await exec('INSERT INTO mp_content(id,kind,slug,payload,position,owner_id,status) VALUES(?,?,?,?,?,?,?)',[id,kind,slug,JSON.stringify(payload),position,profile.user_id,'draft'],db)
    const record=await finishSave(db,(await loadContent(db,id))!,profile,publish,'create');return {record}
   }
   if(!uuid(b.id)||!Number.isInteger(b.version))throw new Denied('Fiche invalide',400)
   const old=await loadContent(db,b.id)
   if(!old||old.kind!==kind||!canReadContent(profile,old))throw new Denied('Fiche introuvable',404)
   if(old.version!==b.version)deny('Version modifiée par un collègue. Actualisez la fiche.',409)
   if(b.action==='save'){
    if(!canSave(profile,old))deny('Cette fiche doit être retirée de la validation avant modification',409)
    const payload=validatePayload(kind,b.payload),position=Number(b.position??0)
    await verifyContentMedia(db,payload)
    if(kind==='translations'&&(payload.lang!==old.payload.lang||payload.key!==old.payload.key))deny('La langue et la clé d’un libellé existant ne peuvent pas changer.',400)
    if(!Number.isInteger(position)||position<0||position>100000)deny('Ordre invalide',400)
    await exec("UPDATE mp_content SET payload=?,position=?,status='draft',version=version+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?",[JSON.stringify(payload),position,old.id],db)
    const record=await finishSave(db,(await loadContent(db,old.id))!,profile,publish,'save',[...Object.keys(payload).filter(k=>JSON.stringify(payload[k])!==JSON.stringify(old.payload[k])),...(position!==old.position?['position']:[])]);return {record}
   }else if(b.action==='assign'){
    if(!canAssign(profile,kind)||!['draft','review','published'].includes(old.status)||!uuid(b.owner_id))deny('Affectation non autorisée')
    const editor=await one('SELECT user_id FROM mp_staff WHERE user_id=? AND role=? AND active=1 AND password_hash IS NOT NULL FOR UPDATE',[b.owner_id,'editor'],db)
    if(!editor)deny('Compte éditeur inactif ou introuvable',409)
    await exec('UPDATE mp_content SET owner_id=?,version=version+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?',[b.owner_id,old.id],db)
   }else{
    if(!STATUSES.includes(b.status)||!canTransition(profile,old,b.status as Status))deny('Transition non autorisée',409)
    if(['review','published'].includes(b.status))validatePayload(kind,old.payload)
    await exec('UPDATE mp_content SET status=?,version=version+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?',[b.status,old.id],db)
   }
   const record=(await loadContent(db,old.id))!;await snapshot(db,record,profile,b.action);return {record}
  }
  if(b.action==='inbox'){
   if(!uuid(b.id)||!['new','in_progress','processed','closed'].includes(b.status))deny('Statut invalide',400)
   const item=await one<{kind:InboxKind}>('SELECT kind FROM mp_inbox WHERE id=? FOR UPDATE',[b.id],db)
   if(!item||!canInbox(role,item.kind))throw new Denied('Demande introuvable',404)
   await exec('UPDATE mp_inbox SET status=?,updated_at=UTC_TIMESTAMP(3) WHERE id=?',[b.status,b.id],db)
   await audit(db,profile.user_id,'inbox',b.id,'status',{kind:item.kind,status:b.status});return {ok:true}
  }
  if(b.action==='staff'){
   if(role!=='owner')deny('Réservé au super-administrateur')
   if(!uuid(b.id)||!ROLES.includes(b.role)||b.role==='owner'||typeof b.active!=='boolean'||typeof b.display_name!=='string'||!b.display_name.trim()||b.display_name.length>120)deny('Profil invalide',400)
   const target=await one<Staff&{password_hash:string|null}>('SELECT role,password_hash FROM mp_staff WHERE user_id=? FOR UPDATE',[b.id],db)
   if(!target||target.role==='owner')throw new Denied('Compte protégé',403)
   if(b.active&&!target.password_hash)deny('Le collaborateur doit d’abord activer son invitation',409)
   await exec('UPDATE mp_staff SET role=?,active=?,display_name=? WHERE user_id=?',[b.role,b.active,b.display_name.trim(),b.id],db)
   await exec('DELETE FROM mp_sessions WHERE user_id=?',[b.id],db)
   if(!b.active)await exec('DELETE FROM mp_invites WHERE user_id=?',[b.id],db)
   await audit(db,profile.user_id,'staff',b.id,'update',{role:b.role,active:b.active});return {ok:true}
  }
  if(b.action==='invite'){
   if(role!=='owner')deny('Réservé au super-administrateur')
   if(!ROLES.includes(b.role)||b.role==='owner'||typeof b.email!=='string'||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)||b.email.length>254||typeof b.display_name!=='string'||!b.display_name.trim()||b.display_name.length>120)deny('Invitation invalide',400)
   const email=b.email.trim().toLowerCase(),token=newToken()
   const existing=await one<{user_id:string;role:string;password_hash:string|null}>('SELECT user_id,role,password_hash FROM mp_staff WHERE email=? FOR UPDATE',[email],db)
   if(existing&&(existing.role==='owner'||existing.password_hash))deny('Un compte existe déjà pour cet e-mail',409)
   const id=existing?.user_id||randomUUID()
   if(existing)await exec('UPDATE mp_staff SET display_name=?,role=?,active=0 WHERE user_id=?',[b.display_name.trim(),b.role,id],db)
   else await exec('INSERT INTO mp_staff(user_id,display_name,email,role,active) VALUES(?,?,?,?,0)',[id,b.display_name.trim(),email,b.role],db)
   await exec('DELETE FROM mp_invites WHERE user_id=?',[id],db)
   await exec('INSERT INTO mp_invites(token_hash,user_id,expires_at) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(3),INTERVAL 48 HOUR))',[hashToken(token),id],db)
   await audit(db,profile.user_id,'staff',id,'invite',{role:b.role})
   return {ok:true,invitation:new URL('/admin/invitation',process.env.MP_PUBLIC_ORIGIN!).href+'#'+token}
  }
  return deny('Action inconnue',400)
 })
 return NextResponse.json(result)
 }catch(e){
 if(e instanceof Denied)return reply(e.message,e.status)
 if(e instanceof Error&&'code' in e){console.error('MP admin write',e.code);return reply('Action impossible : identifiant déjà utilisé, conflit ou base indisponible',409)}
 return reply(e instanceof Error?e.message:'Action impossible')
 }
}

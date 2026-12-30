import {NextResponse} from 'next/server'
import {currentStaff,sameOrigin} from '@/lib/access'
import {privilegedClient} from '@/lib/supabase'
import {KINDS,ROLES,STATUSES,canEdit,canPublish,slugify,validatePayload,type Kind,type Status} from '@/crm/model'
export const dynamic='force-dynamic'
const reply=(error:string,status=400)=>NextResponse.json({error},{status})
export async function GET(req:Request){
 const ctx=await currentStaff();if(!ctx)return reply('Authentification requise',401)
 const {db,profile}=ctx
 const url=new URL(req.url),revisionId=url.searchParams.get('revisions'),cv=url.searchParams.get('cv')
 if(revisionId){const {data,error}=await db.from('mp_revisions').select('*').eq('content_id',revisionId).order('version',{ascending:false}).limit(50);return error?reply('Historique indisponible',403):NextResponse.json({revisions:data})}
 if(cv){
  const {data:row}=await db.from('mp_inbox').select('cv_path,cv_name,kind').eq('id',cv).maybeSingle()
  if(row?.kind!=='application'||!row.cv_path)return reply('CV indisponible',404)
  const {data,error}=await db.storage.from('mp-cv').createSignedUrl(row.cv_path,60,{download:row.cv_name||'CV'})
  return error?reply('Téléchargement non autorisé',403):NextResponse.json({url:data.signedUrl})
 }
 const [content,inbox,staff,audit,published]=await Promise.all([
 db.from('mp_content').select('*').order('updated_at',{ascending:false}).limit(1000),
 db.from('mp_inbox').select('*').order('created_at',{ascending:false}).limit(500),
 db.from('mp_staff').select('*').order('created_at').limit(200),
 db.from('mp_audit').select('*').order('created_at',{ascending:false}).limit(200),
 db.from('mp_public_content').select('content_id,published_at').limit(1000)])
 if([content,inbox,staff,audit,published].some(x=>x.error))return reply('Base indisponible ou schéma non installé',503)
 return NextResponse.json({profile,content:content.data,inbox:inbox.data,staff:staff.data,audit:audit.data,published:published.data})
}
export async function POST(req:Request){
 if(!sameOrigin(req))return reply('Requête non autorisée',403)
 const ctx=await currentStaff();if(!ctx)return reply('Authentification requise',401)
 const {db,profile}=ctx; const role=profile.role
 const b=await req.json().catch(()=>null);if(!b||typeof b!=='object')return reply('Requête invalide')
 try{
 if(b.action==='save'||b.action==='transition'){
  if(!KINDS.includes(b.kind))return reply('Module inconnu')
  const kind=b.kind as Kind
  if(!canEdit(role,kind))return reply('Autorisation insuffisante',403)
  if(b.action==='save'){
   const payload=validatePayload(kind,b.payload)
   const position=Number(b.position??0);if(!Number.isInteger(position)||position<0||position>100000)return reply('Ordre invalide')
   if(!b.id){
    const slug=typeof b.slug==='string'&&b.slug?b.slug:slugify(String(payload.title||payload.name||payload.text||'fiche'))+'-'+crypto.randomUUID().slice(0,8)
    if(!/^[a-z0-9][a-z0-9-]{0,99}$/.test(slug))return reply('Identifiant invalide')
    if(['settings','rates','seo'].includes(kind)&&slug!==({settings:'website',rates:'production',seo:'home'} as Record<string,string>)[kind])return reply('Identifiant réservé à la configuration')
    const {data,error}=await db.from('mp_content').insert({kind,slug,payload,position,status:'draft'}).select('*').single()
    return error?reply('Création impossible (identifiant déjà utilisé ou droits insuffisants)',409):NextResponse.json({record:data})
   }
   const {data:old}=await db.from('mp_content').select('id,kind,status,version').eq('id',b.id).maybeSingle()
   if(!old||old.kind!==kind)return reply('Fiche introuvable',404)
   if(old.status==='published'||old.status==='archived')return reply('Rouvrez la fiche en brouillon avant de la modifier',409)
   if(old.status==='review'&&role==='editor')return reply('Retirez la fiche de la validation avant modification',409)
   const {data,error}=await db.from('mp_content').update({payload,position,status:'draft'}).eq('id',b.id).eq('version',b.version).select('*').maybeSingle()
   return error||!data?reply('Version modifiée par un collègue ou accès refusé. Actualisez la fiche.',409):NextResponse.json({record:data})
  }
  if(!STATUSES.includes(b.status))return reply('Statut invalide')
  const status=b.status as Status
  if((status==='published'||status==='archived')&&!canPublish(role,kind))return reply('Publication non autorisée',403)
  const {data:old}=await db.from('mp_content').select('*').eq('id',b.id).maybeSingle()
  if(!old||old.kind!==kind)return reply('Fiche introuvable',404)
  if(status==='published'){if(old.status!=='review')return reply('Soumettre en validation avant publication',409);validatePayload(kind,old.payload)}
  if(status==='review'){if(old.status!=='draft')return reply('La fiche doit être en brouillon',409);validatePayload(kind,old.payload)}
  const {data,error}=await db.from('mp_content').update({status}).eq('id',b.id).eq('version',b.version).select('*').maybeSingle()
  return error||!data?reply('Transition refusée ou version périmée',409):NextResponse.json({record:data})
 }
 if(b.action==='assign'){
  if(!['owner','admin','reviewer'].includes(role)||!['reports','social','tweets','translations','seo'].includes(b.kind))return reply('Affectation non autorisée',403)
  const {data,error}=await db.from('mp_content').update({owner_id:b.owner_id}).eq('id',b.id).eq('kind',b.kind).eq('version',b.version).select('*').maybeSingle()
  return error||!data?reply('Affectation impossible : vérifier le brouillon et le compte actif',409):NextResponse.json({record:data})
 }
 if(b.action==='inbox'){
  if(!['new','in_progress','processed','closed'].includes(b.status))return reply('Statut invalide')
  const {data,error}=await db.from('mp_inbox').update({status:b.status}).eq('id',b.id).select('id').maybeSingle()
  return error||!data?reply('Demande introuvable ou accès refusé',403):NextResponse.json({ok:true})
 }
 if(b.action==='staff'){
  if(role!=='owner')return reply('Réservé au super-administrateur',403)
  if(!ROLES.includes(b.role)||b.role==='owner'||typeof b.active!=='boolean'||typeof b.display_name!=='string'||!b.display_name.trim()||b.display_name.length>120)return reply('Profil invalide')
  const {data,error}=await db.from('mp_staff').update({role:b.role,active:b.active,display_name:b.display_name.trim()}).eq('user_id',b.id).select('user_id').maybeSingle()
  return error||!data?reply('Compte protégé ou accès refusé',403):NextResponse.json({ok:true})
 }
 if(b.action==='invite'){
  if(role!=='owner')return reply('Réservé au super-administrateur',403)
  if(!ROLES.includes(b.role)||b.role==='owner'||typeof b.email!=='string'||!/^\S+@\S+\.\S+$/.test(b.email)||b.email.length>254||typeof b.display_name!=='string'||!b.display_name.trim()||b.display_name.length>120)return reply('Invitation invalide')
  if(!process.env.SUPABASE_SERVICE_ROLE_KEY||!process.env.MP_PUBLIC_ORIGIN)return reply('Configurer la clé serveur et MP_PUBLIC_ORIGIN pour les invitations',503)
  const service=privilegedClient()
  const redirectTo=new URL('/admin/invitation',process.env.MP_PUBLIC_ORIGIN).href
  const {data,error}=await service.auth.admin.inviteUserByEmail(b.email.trim(),{redirectTo})
  if(error||!data.user)return reply('Invitation impossible : vérifiez le compte et le service SMTP',409)
  const {error:profileError}=await service.from('mp_staff').insert({user_id:data.user.id,email:b.email.trim(),display_name:b.display_name.trim(),role:b.role,active:true})
  if(profileError)return reply('Invitation envoyée, mais profil non créé. Le compte ne peut pas accéder au CRM. Vérifier dans Supabase.',503)
  return NextResponse.json({ok:true})
 }
 return reply('Action inconnue')
 }catch(e){return reply(e instanceof Error?e.message:'Action impossible')}
}

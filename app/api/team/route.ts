import {NextResponse} from 'next/server'
import {randomUUID} from 'node:crypto'
import {currentStaff,sameOrigin,STAFF_COLUMNS} from '@/lib/access'
import {hashToken} from '@/lib/password'
import {rows,one,exec,tx,audit} from '@/lib/db'
import {teamReady,installTeam,uuid,privileged,notify,visibleInboxKinds,contentNotice} from '@/lib/team'
import {canReadContent,canAssign} from '@/lib/policy'
import {INBOX_LABELS,titleOf,type Content,type Staff,type Role,type InboxKind} from '@/crm/model'
import {mediaUrl,type Message,type Task,type Notice,type Person,type Medium} from '@/crm/team-model'
export const runtime='nodejs'
export const dynamic='force-dynamic'
class Problem extends Error {constructor(message:string,public status=400){super(message)}}
function fail(s:string,status=400):never{throw new Problem(s,status)}
const reply=(e:unknown)=>{if(e instanceof Problem)return NextResponse.json({error:e.message},{status:e.status});console.error('MP team',e instanceof Error?e.name:'error');return NextResponse.json({error:'Service indisponible. Réessayez ou vérifiez les tables CRM.'},{status:503})}
const str=(v:unknown,max:number,required=true)=>{const s=typeof v==='string'?v.trim():'';if((required&&!s)||s.length>max)fail('Veuillez vérifier les champs du formulaire.');return s}
const blanks=(n:number)=>Array(n).fill('?').join(',')
export async function GET(req:Request){
 try{
  const ctx=await currentStaff();if(!ctx)return NextResponse.json({error:'Authentification requise'},{status:401})
  const {profile:p}=ctx,u=p.user_id,admin=privileged(p.role),url=new URL(req.url)
  if(url.searchParams.has('audit')){
   if(!admin)fail('Accès non autorisé',403)
   const before=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER),query=str(url.searchParams.get('q'),100,false)
   if(!Number.isSafeInteger(before)||before<1)fail('Page invalide')
   const pattern='%'+query.replace(/[\\%_]/g,'\\$&')+'%'
   const records=await rows('SELECT a.*,s.display_name AS actor_name FROM mp_audit a LEFT JOIN mp_staff s ON s.user_id=a.actor WHERE a.id<? AND (?=\'\' OR s.display_name LIKE ? OR a.entity LIKE ? OR a.action LIKE ? OR a.entity_id LIKE ? OR CAST(a.details AS CHAR) LIKE ?) ORDER BY a.id DESC LIMIT 51',[before,query,pattern,pattern,pattern,pattern,pattern])
   return NextResponse.json({records:records.slice(0,50),hasMore:records.length>50})
  }
  if(!await teamReady())return NextResponse.json({ready:false,people:[],media:[],messages:[],tasks:[],notices:[],unread:0})
  const kinds=visibleInboxKinds(p.role)
  const [directory,media,messages,tasks,notices,inboxNotices,unreadTeam,unreadInbox]=await Promise.all([
   rows<Person>('SELECT s.user_id,s.display_name,s.role,a.media_id AS avatar FROM mp_staff s LEFT JOIN mp_avatars a ON a.user_id=s.user_id WHERE s.active=1 AND s.password_hash IS NOT NULL ORDER BY s.display_name LIMIT 200'),
   p.role==='reader'?[]:rows<Medium>("SELECT id,name,mime,size_bytes,uploader,created_at FROM mp_media WHERE purpose='content' ORDER BY created_at DESC LIMIT 200"),
   rows<Message>('SELECT * FROM mp_messages WHERE sender=? OR recipient=? ORDER BY created_at DESC LIMIT 200',[u,u]),
   rows<Task>("SELECT *,DATE_FORMAT(due_date,'%Y-%m-%d') AS due_date FROM mp_tasks "+(admin?'':'WHERE creator=? OR assignee=? ')+'ORDER BY updated_at DESC LIMIT 300',admin?[]:[u,u]),
   rows<Notice>("SELECT CONCAT('notice:',n.id) AS `key`,n.kind,n.entity_id,n.title,n.body,n.created_at,(r.notice_key IS NOT NULL) AS `read` FROM mp_notices n LEFT JOIN mp_notice_reads r ON r.user_id=n.recipient AND r.notice_key=CONCAT('notice:',n.id) WHERE n.recipient=? ORDER BY (r.notice_key IS NULL) DESC,n.created_at DESC LIMIT 100",[u]),
   kinds.length?rows<{id:string;kind:InboxKind;subject:string;created_at:string;read:boolean}>("SELECT i.id,i.kind,i.subject,i.created_at,(r.notice_key IS NOT NULL) AS `read` FROM mp_inbox i LEFT JOIN mp_notice_reads r ON r.user_id=? AND r.notice_key=CONCAT('inbox:',i.id) WHERE i.kind IN ("+blanks(kinds.length)+") AND i.created_at >= DATE_SUB(UTC_TIMESTAMP(),INTERVAL 90 DAY) ORDER BY (r.notice_key IS NULL) DESC,i.created_at DESC LIMIT 100",[u,...kinds]):[],
   one<{n:number}>("SELECT COUNT(*) AS n FROM mp_notices n LEFT JOIN mp_notice_reads r ON r.user_id=n.recipient AND r.notice_key=CONCAT('notice:',n.id) WHERE n.recipient=? AND r.notice_key IS NULL",[u]),
   kinds.length?one<{n:number}>("SELECT COUNT(*) AS n FROM mp_inbox i LEFT JOIN mp_notice_reads r ON r.user_id=? AND r.notice_key=CONCAT('inbox:',i.id) WHERE i.kind IN ("+blanks(kinds.length)+") AND i.created_at>=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 90 DAY) AND r.notice_key IS NULL",[u,...kinds]):null
  ])
  const notifications=[...notices,...inboxNotices.map(x=>({key:'inbox:'+x.id,kind:'inbox:'+x.kind,entity_id:x.id,title:INBOX_LABELS[x.kind],body:x.subject,created_at:x.created_at,read:x.read}))].sort((a,b)=>Number(!!a.read)-Number(!!b.read)||new Date(b.created_at).getTime()-new Date(a.created_at).getTime()).slice(0,100).map(x=>({...x,read:!!x.read}))
  return NextResponse.json({ready:true,people:directory.map(x=>({...x,avatar:x.avatar?mediaUrl(x.avatar):null})),media:media.map(x=>({...x,url:mediaUrl(x.id)})),messages,tasks,notices:notifications,unread:Number(unreadTeam?.n||0)+Number(unreadInbox?.n||0)})
 }catch(e){return reply(e)}
}
export async function POST(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:'Requête non autorisée'},{status:403})
 try{
  const ctx=await currentStaff();if(!ctx)fail('Authentification requise',401)
  const b=await req.json().catch(()=>null);if(!b||typeof b!=='object')fail('Requête invalide')
  if(b.action==='install'){
   if(!privileged(ctx.profile.role))fail('Réservé à l’administration',403)
   await installTeam();return NextResponse.json({ok:true})
  }
  if(!await teamReady())fail('Activez d’abord les modules collaboratifs.',409)
  const result=await tx(async db=>{
   const p=await one<Staff>('SELECT '+STAFF_COLUMNS+' FROM mp_staff s JOIN mp_sessions t ON t.user_id=s.user_id WHERE s.user_id=? AND s.active=1 AND t.token_hash=? AND t.expires_at>UTC_TIMESTAMP(3) FOR UPDATE',[ctx.profile.user_id,hashToken(ctx.token)],db)
   if(!p)fail('Session expirée',401)
   const u=p.user_id,admin=privileged(p.role),manager=admin||p.role==='reviewer'
   if(b.action==='message'){
    if(!uuid(b.recipient)||b.recipient===u)fail('Sélectionnez un destinataire.')
    if(!await one('SELECT user_id FROM mp_staff WHERE user_id=? AND active=1 AND password_hash IS NOT NULL',[b.recipient],db))fail('Destinataire indisponible',404)
    const subject=str(b.subject,180),body=str(b.body,6000),id=randomUUID()
    await exec('INSERT INTO mp_messages(id,sender,recipient,subject,body) VALUES(?,?,?,?,?)',[id,u,b.recipient,subject,body],db)
    await notify(db,[b.recipient],u,'message',id,'Nouveau message',p.display_name+' · '+subject)
    await audit(db,u,'message',id,'send',{recipient:b.recipient}) // no subject or private text in audit
    return {ok:true,id}
   }
   if(b.action==='message_read'){
    if(!uuid(b.id))fail('Message invalide')
    await exec('UPDATE mp_messages SET read_at=COALESCE(read_at,UTC_TIMESTAMP(3)) WHERE id=? AND recipient=?',[b.id,u],db)
    await exec("INSERT IGNORE INTO mp_notice_reads(user_id,notice_key) SELECT ?,CONCAT('notice:',id) FROM mp_notices WHERE recipient=? AND kind='message' AND entity_id=?",[u,u,b.id],db)
    return {ok:true}
   }
   if(b.action==='notice_read'){
    const keys=Array.isArray(b.keys)?b.keys:[];if(keys.length>100)fail('Trop de notifications')
    const kinds=visibleInboxKinds(p.role)
    for(const key of keys){
     if(typeof key!=='string')continue
     const [prefix,id]=key.split(':');if(!uuid(id))continue
     if(prefix==='notice')await exec("INSERT IGNORE INTO mp_notice_reads(user_id,notice_key) SELECT ?,CONCAT('notice:',id) FROM mp_notices WHERE id=? AND recipient=?",[u,id,u],db)
     if(prefix==='inbox'&&kinds.length)await exec("INSERT IGNORE INTO mp_notice_reads(user_id,notice_key) SELECT ?,CONCAT('inbox:',id) FROM mp_inbox WHERE id=? AND kind IN ("+blanks(kinds.length)+")",[u,id,...kinds],db)
    }return {ok:true}
   }
   if(b.action==='task_create'||b.action==='task_edit'){
    let existing:Task|null=null
    if(b.action==='task_edit'){
     if(!uuid(b.id)||!Number.isInteger(b.version))fail('Tâche invalide')
     existing=await one<Task>('SELECT * FROM mp_tasks WHERE id=? FOR UPDATE',[b.id],db)
     if(!existing||(!admin&&existing.creator!==u))fail('Modification non autorisée',403)
     if(existing.version!==b.version)fail('La tâche a été modifiée. Actualisez-la.',409)
    }
    if(!uuid(b.assignee)||(b.assignee!==u&&!manager&&b.assignee!==existing?.assignee))fail('Affectation non autorisée',403)
    const assignee=await one<Staff>('SELECT '+STAFF_COLUMNS+' FROM mp_staff s WHERE s.user_id=? AND s.active=1 AND s.password_hash IS NOT NULL',[b.assignee],db)
    if(!assignee)fail('Collaborateur indisponible',404)
    const title=str(b.title,180),description=str(b.description,6000,false),priority=['normal','high','urgent'].includes(b.priority)?b.priority:'normal'
    let due:string|null=null
    if(b.due_date){due=str(b.due_date,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due)fail('Date d’échéance invalide')}
    let contentId:string|null=null
    if(b.content_id){
     if(!uuid(b.content_id))fail('Fiche invalide')
     const c=await one<Content>('SELECT * FROM mp_content WHERE id=? FOR UPDATE',[b.content_id],db)
     if(!c||!canReadContent(p,c))fail('Fiche introuvable',404)
     if(!canReadContent(assignee,c)){
      if(assignee.role==='editor'&&canAssign(p,c.kind)&&['draft','review','published'].includes(c.status)&&b.assign_content===true){
       await exec('UPDATE mp_content SET owner_id=?,version=version+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?',[assignee.user_id,c.id],db)
       const v=c.version+1;await exec('INSERT INTO mp_revisions(content_id,version,payload,status,actor) VALUES(?,?,?,?,?)',[c.id,v,JSON.stringify(c.payload),c.status,u],db)
       await audit(db,u,'content',c.id,'assign',{kind:c.kind,title:titleOf(c.payload),assignee:assignee.user_id,previous_assignee:c.owner_id,version:v,status:c.status})
       await contentNotice(db,{...c,owner_id:assignee.user_id,version:v},p,'assign')
      }else fail('Ce collaborateur ne dispose pas de cette fiche. Affectez-la explicitement ou choisissez une tâche indépendante.',409)
     }contentId=c.id
    }
    if(existing){
     await exec('UPDATE mp_tasks SET assignee=?,content_id=?,title=?,description=?,due_date=?,priority=?,version=version+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?',[b.assignee,contentId,title,description,due,priority,existing.id],db)
     await notify(db,[b.assignee,existing.assignee,existing.creator],u,'task',existing.id,'Tâche modifiée',p.display_name+' · '+title)
     await audit(db,u,'task',existing.id,'update',{title,assignee:b.assignee,previous_assignee:existing.assignee,content_id:contentId,priority,due_date:due,version:existing.version+1})
     return {ok:true,id:existing.id}
    }
    const id=randomUUID();await exec('INSERT INTO mp_tasks(id,creator,assignee,content_id,title,description,due_date,priority) VALUES(?,?,?,?,?,?,?,?)',[id,u,b.assignee,contentId,title,description,due,priority],db)
    await notify(db,[b.assignee],u,'task',id,'Nouvelle tâche',p.display_name+' · '+title)
    await audit(db,u,'task',id,'create',{title,assignee:b.assignee,content_id:contentId,priority,due_date:due})
    return {ok:true,id}
   }
   if(b.action==='task_status'){
    if(!uuid(b.id)||!['todo','doing','review','done'].includes(b.status)||!Number.isInteger(b.version))fail('État de tâche invalide')
    const task=await one<Task>('SELECT * FROM mp_tasks WHERE id=? FOR UPDATE',[b.id],db)
    if(!task||(!admin&&task.assignee!==u&&task.creator!==u))fail('Tâche introuvable',404)
    if(task.version!==b.version)fail('La tâche a été modifiée. Actualisez-la.',409)
    if(b.status==='done'&&!admin&&task.creator!==u)fail('Le responsable doit valider cette tâche.',403)
    if(task.status==='done'&&!admin&&task.creator!==u)fail('Cette tâche est terminée.',403)
    await exec('UPDATE mp_tasks SET status=?,version=version+1,updated_at=UTC_TIMESTAMP(3) WHERE id=?',[b.status,b.id],db)
    await notify(db,[task.creator,task.assignee],u,'task',task.id,'Tâche mise à jour',p.display_name+' · '+task.title)
    await audit(db,u,'task',task.id,'status',{title:task.title,from:task.status,status:b.status,assignee:task.assignee,version:task.version+1})
    return {ok:true}
   }
   return fail('Action inconnue')
  })
  return NextResponse.json(result)
 }catch(e){return reply(e)}
}

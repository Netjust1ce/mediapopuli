import 'server-only'
import {randomUUID} from 'node:crypto'
import {one,rows,exec,database} from './db'
import {TEAM_SCHEMA} from './team-schema'
import {canPublish,canInbox,INBOX_LABELS,titleOf,type Content,type Staff,type Role,type InboxKind} from '@/crm/model'
import {isMediaUrl} from '@/crm/team-model'
import type {Pool,PoolConnection} from 'mysql2/promise'
type DB=Pool|PoolConnection
export const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
export const teamReady=async(db:DB=database())=>!!await one("SELECT name FROM mp_install WHERE name='team-v3'",[],db)
export async function installTeam(){for(const sql of TEAM_SCHEMA)await database().query(sql)}
export const privileged=(role:Role)=>role==='owner'||role==='admin'
export async function activePeople(db:DB=database()){return rows<Pick<Staff,'user_id'|'role'|'display_name'>>('SELECT user_id,role,display_name FROM mp_staff WHERE active=1 AND password_hash IS NOT NULL ORDER BY display_name LIMIT 200',[],db)}
export async function notify(db:DB,recipients:string[],actor:string|null,kind:string,entityId:string,title:string,body:string){
 for(const user of new Set(recipients.filter(x=>x!==actor)))await exec('INSERT INTO mp_notices(id,recipient,kind,entity_id,title,body) VALUES(?,?,?,?,?,?)',[randomUUID(),user,kind,entityId,title.slice(0,220),body.slice(0,400)],db)
}
export async function contentNotice(db:DB,c:Content,actor:Staff,action:string){
 if(!await teamReady(db))return
 const people=await activePeople(db), recipients=people.filter(x=>privileged(x.role)||x.user_id===c.owner_id||(c.status==='review'&&canPublish(x.role,c.kind))).map(x=>x.user_id)
 // Review transitions and administrative content changes, never message bodies.
 const label=action==='assign'?'Contenu affecté':c.status==='published'?'Contenu publié':c.status==='review'?'Contenu à valider':c.status==='archived'?'Contenu archivé':action==='create'?'Nouveau contenu':'Contenu modifié'
 await notify(db,recipients,actor.user_id,'content',c.id,label,actor.display_name+' · '+titleOf(c.payload))
}
export async function verifyContentMedia(db:DB,payload:Record<string,unknown>){
 const urls=new Set<string>()
 const visit=(v:unknown)=>{if(typeof v==='string'&&isMediaUrl(v))urls.add(v);else if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v==='object')Object.values(v).forEach(visit)}
 visit(payload)
 for(const url of urls)if(!await one("SELECT id FROM mp_media WHERE id=? AND purpose='content'",[url.split('/').pop()!],db))throw Error('Image indisponible dans la médiathèque.')
}
export const visibleInboxKinds=(role:Role)=>(Object.keys(INBOX_LABELS) as InboxKind[]).filter(k=>canInbox(role,k))

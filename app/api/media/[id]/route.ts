import {currentStaff} from '@/lib/access'
import {one} from '@/lib/db'
import {teamReady,uuid} from '@/lib/team'
import {mediaUrl} from '@/crm/team-model'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){
 const missing=()=>new Response(null,{status:404,headers:{'Cache-Control':'no-store'}})
 try{
  const {id}=await params;if(!uuid(id)||!await teamReady())return missing()
  const meta=await one<{purpose:string;mime:string}>('SELECT purpose,mime FROM mp_media WHERE id=?',[id])
  if(!meta||!['image/png','image/jpeg','image/webp'].includes(meta.mime))return missing()
  const published=meta.purpose==='content'&&!!await one("SELECT content_id FROM mp_public_content WHERE JSON_SEARCH(payload,'one',?) IS NOT NULL LIMIT 1",[mediaUrl(id)])
  if(!published){const ctx=await currentStaff();if(!ctx||(meta.purpose==='content'&&ctx.profile.role==='reader'))return missing()}
  const file=await one<{bytes:Buffer}>('SELECT bytes FROM mp_media WHERE id=?',[id]);if(!file)return missing()
  return new Response(new Uint8Array(file.bytes),{headers:{'Content-Type':meta.mime,'Content-Length':String(file.bytes.length),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Content-Disposition':'inline'}})
 }catch{return missing()}
}

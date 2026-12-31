import {NextResponse} from 'next/server'
import {randomUUID} from 'node:crypto'
import {currentStaff,sameOrigin,STAFF_COLUMNS} from '@/lib/access'
import {hashToken} from '@/lib/password'
import {teamReady} from '@/lib/team'
import {one,exec,tx,audit} from '@/lib/db'
import {imageInfo} from '@/lib/image-file'
import {mediaUrl} from '@/crm/team-model'
import type {Staff} from '@/crm/model'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const err=(error:string,status=400)=>NextResponse.json({error},{status})
const MAX_TOTAL=250*1024*1024
export async function POST(req:Request){
 if(!sameOrigin(req))return err('Requête non autorisée',403)
 try{
  const ctx=await currentStaff();if(!ctx)return err('Authentification requise',401)
  if(!await teamReady())return err('Activez la médiathèque.',409)
  const purpose=req.headers.get('x-mp-purpose')==='avatar'?'avatar':'content'
  if(purpose==='content'&&ctx.profile.role==='reader')return err('Import non autorisé',403)
  const limit=purpose==='avatar'?1024*1024:4*1024*1024
  if(Number(req.headers.get('content-length'))>limit||!req.body)return err('Image trop volumineuse.',413)
  const reader=req.body.getReader(),chunks:Uint8Array[]=[];let n=0
  while(true){const {value,done}=await reader.read();if(done)break;n+=value.byteLength;if(n>limit){await reader.cancel();return err('Image trop volumineuse.',413)}chunks.push(value)}
  const bytes=Buffer.concat(chunks),info=imageInfo(bytes)
  if(!info||info.mime!==req.headers.get('content-type')||info.width<1||info.height<1||info.width>3000||info.height>3000||info.width*info.height>9000000)return err('Image invalide. Utilisez JPG, PNG ou WebP, 3 000 pixels maximum.')
  const raw=req.headers.get('x-mp-filename')||'image';let name='image';try{name=decodeURIComponent(raw).replace(/[\x00-\x1f\x7f/\\]/g,'_').slice(0,180)||'image'}catch{}
  const id=randomUUID()
  await tx(async db=>{
   const p=await one<Staff>('SELECT '+STAFF_COLUMNS+' FROM mp_staff s JOIN mp_sessions t ON t.user_id=s.user_id WHERE s.user_id=? AND s.active=1 AND t.token_hash=? AND t.expires_at>UTC_TIMESTAMP(3) FOR UPDATE',[ctx.profile.user_id,hashToken(ctx.token)],db)
   if(!p||(purpose==='content'&&p.role==='reader'))throw Error('Accès refusé')
   // Serialize quota checks. This quota does not include CVs and prevents unlimited image growth.
   await one("SELECT name FROM mp_install WHERE name='team-v3' FOR UPDATE",[],db)
   const used=await one<{n:number}>('SELECT COALESCE(SUM(size_bytes),0) AS n FROM mp_media',[],db)
   const before=purpose==='avatar'?await one<{media_id:string;size_bytes:number}>('SELECT a.media_id,m.size_bytes FROM mp_avatars a JOIN mp_media m ON m.id=a.media_id WHERE a.user_id=? FOR UPDATE',[p.user_id],db):null
   if(Number(used?.n||0)-Number(before?.size_bytes||0)+bytes.length>MAX_TOTAL)throw Error('Quota de la médiathèque atteint (250 Mo).')
   await exec('INSERT INTO mp_media(id,uploader,purpose,name,mime,size_bytes,bytes) VALUES(?,?,?,?,?,?,?)',[id,p.user_id,purpose,name,info.mime,bytes.length,bytes],db)
   if(purpose==='avatar'){
    await exec('INSERT INTO mp_avatars(user_id,media_id) VALUES(?,?) ON DUPLICATE KEY UPDATE media_id=VALUES(media_id)',[p.user_id,id],db)
    if(before)await exec("DELETE FROM mp_media WHERE id=? AND purpose='avatar'",[before.media_id],db)
   }
   await audit(db,p.user_id,purpose==='avatar'?'staff':'media',purpose==='avatar'?p.user_id:id,purpose==='avatar'?'avatar':'upload',{name,size:bytes.length,mime:info.mime})
  })
  return NextResponse.json({ok:true,id,url:mediaUrl(id),name,mime:info.mime,size_bytes:bytes.length},{status:201})
 }catch(e){console.error('MP media',e instanceof Error?e.name:'error');return err(e instanceof Error&&['Quota de la médiathèque atteint (250 Mo).','Accès refusé'].includes(e.message)?e.message:'Import impossible. Vérifiez le fichier et la capacité de stockage.',409)}
}

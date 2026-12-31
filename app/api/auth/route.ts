import {NextResponse} from 'next/server'
import {configured,publicEnabled,one,exec,tx,audit} from '@/lib/db'
import {currentStaff,sameOrigin,rateAuth,startSession,endSession,STAFF_COLUMNS} from '@/lib/access'
import {checkPassword,passwordHash,validPassword,validToken,hashToken} from '@/lib/password'
import {randomUUID,timingSafeEqual} from 'node:crypto'
import type {Staff} from '@/crm/model'
const reply=(error:string,status=400)=>NextResponse.json({error},{status})
const emailOK=(e:unknown):e is string=>typeof e==='string'&&e.length<=254&&/^\S+@\S+\.\S+$/.test(e)
const secretEquals=(a:string,b:string)=>timingSafeEqual(Buffer.from(hashToken(a),'hex'),Buffer.from(hashToken(b),'hex'))
export async function POST(req:Request){
 if(!sameOrigin(req))return reply('Requête non autorisée',403)
 if(!configured()||!publicEnabled())return reply('Base ou paramètres serveur non configurés',503)
 const body=await req.json().catch(()=>null);if(!body||typeof body!=='object')return reply('Requête invalide')
 try{
 if(body.action==='logout'){await endSession();return NextResponse.json({ok:true})}
 if(body.action==='bootstrap'){
  const secret=process.env.MP_BOOTSTRAP_TOKEN
  if(!secret||secret.length<32||typeof body.token!=='string'||body.token.length>512)return reply('Initialisation non disponible',403)
  if(!emailOK(body.email)||!validPassword(body.password)||typeof body.display_name!=='string'||!body.display_name.trim()||body.display_name.length>120)return reply('Nom, e-mail ou mot de passe invalide')
  const email=body.email.trim().toLowerCase()
  if(!await rateAuth(req,email,'bootstrap'))return reply('Trop de tentatives',429)
  if(!secretEquals(body.token,secret))return reply('Code d’initialisation incorrect',403)
  const hash=await passwordHash(body.password),id=randomUUID()
  const created=await tx(async db=>{
   if(!await one('SELECT name FROM mp_install WHERE name=? FOR UPDATE',['schema-v1'],db))return false
   if(await one('SELECT user_id FROM mp_staff WHERE role=? LIMIT 1',['owner'],db))return false
   await exec('INSERT INTO mp_staff(user_id,display_name,email,role,active,password_hash) VALUES(?,?,?,?,1,?)',[id,body.display_name.trim(),email,'owner',hash],db)
   await audit(db,id,'staff',id,'bootstrap',{role:'owner'})
   return true
  })
  if(!created)return reply('Un super-administrateur existe déjà ou le schéma manque',409)
  await startSession(id);return NextResponse.json({ok:true})
 }
 if(body.action==='activate'){
  if(!validToken(body.token)||!validPassword(body.password))return reply('Invitation ou mot de passe invalide')
  if(!await rateAuth(req,hashToken(body.token),'activate'))return reply('Trop de tentatives',429)
  const hash=await passwordHash(body.password),tokenHash=hashToken(body.token)
  const id=await tx(async db=>{
   const invite=await one<{user_id:string}>('SELECT user_id FROM mp_invites WHERE token_hash=? AND expires_at>UTC_TIMESTAMP(3) FOR UPDATE',[tokenHash],db)
   if(!invite)return null
   const staff=await one<{active:number;password_hash:string|null}>('SELECT active,password_hash FROM mp_staff WHERE user_id=? FOR UPDATE',[invite.user_id],db)
   if(!staff||staff.active||staff.password_hash)return null
   await exec('UPDATE mp_staff SET password_hash=?,active=1 WHERE user_id=?',[hash,invite.user_id],db)
   await exec('DELETE FROM mp_invites WHERE user_id=?',[invite.user_id],db)
   await audit(db,invite.user_id,'staff',invite.user_id,'activate')
   return invite.user_id
  })
  if(!id)return reply('Invitation expirée ou déjà utilisée',403)
  await startSession(id);return NextResponse.json({ok:true})
 }
 if(body.action==='password'){
  const ctx=await currentStaff();if(!ctx)return reply('Authentification requise',401)
  if(typeof body.current!=='string'||body.current.length>128||!validPassword(body.password))return reply('Mot de passe invalide')
  if(!await rateAuth(req,ctx.profile.email,'password'))return reply('Trop de tentatives',429)
  const old=await one<{password_hash:string}>('SELECT password_hash FROM mp_staff WHERE user_id=?',[ctx.profile.user_id])
  if(!old||!await checkPassword(body.current,old.password_hash))return reply('Mot de passe actuel incorrect',401)
  const hash=await passwordHash(body.password)
  const updated=await tx(async db=>{
   const r=await exec('UPDATE mp_staff SET password_hash=? WHERE user_id=? AND active=1 AND password_hash=?',[hash,ctx.profile.user_id,old.password_hash],db)
   if(!r.affectedRows)return false
   await exec('DELETE FROM mp_sessions WHERE user_id=?',[ctx.profile.user_id],db)
   await audit(db,ctx.profile.user_id,'staff',ctx.profile.user_id,'password_change')
   return true
  })
  if(!updated)return reply('Compte modifié, reconnectez-vous',409)
  await startSession(ctx.profile.user_id);return NextResponse.json({ok:true})
 }
 if(body.action&&body.action!=='login')return reply('Action inconnue')
 if(!emailOK(body.email)||typeof body.password!=='string'||body.password.length>128||Buffer.byteLength(body.password)>512)return reply('Identifiants invalides')
 const email=body.email.trim().toLowerCase()
 if(!await rateAuth(req,email))return reply('Trop de tentatives. Réessayez dans quelques minutes.',429)
 const row=await one<Staff&{password_hash:string|null}>('SELECT '+STAFF_COLUMNS+',s.password_hash FROM mp_staff s WHERE s.email=?',[email])
 const valid=await checkPassword(body.password,row?.password_hash)
 if(!row||!row.active||!valid)return reply('Identifiants incorrects ou compte indisponible',401)
 await startSession(row.user_id)
 return NextResponse.json({ok:true})
 }catch(e){console.error('MP auth',e instanceof Error?e.name:'error');return reply('Service indisponible : vérifier la configuration et le schéma',503)}
}

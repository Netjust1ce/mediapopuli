import 'server-only'
import {cookies} from 'next/headers'
import {createHmac} from 'node:crypto'
import {configured,one,exec,publicEnabled,takeSlot} from './db'
import {hashToken,newToken,validToken} from './password'
import type {Staff} from '@/crm/model'
export const STAFF_COLUMNS='s.user_id,s.display_name,s.email,s.role,s.active,s.created_at'
const cookieName=()=>process.env.NODE_ENV==='production'?'__Host-mp_session':'mp_session'
export async function sessionToken(){const value=(await cookies()).get(cookieName())?.value;return validToken(value)?value:null}
export async function currentStaff(){
 if(!configured())return null
 const token=await sessionToken();if(!token)return null
 const profile=await one<Staff>('SELECT '+STAFF_COLUMNS+' FROM mp_sessions t JOIN mp_staff s ON s.user_id=t.user_id WHERE t.token_hash=? AND t.expires_at>UTC_TIMESTAMP(3) AND s.active=1 AND s.password_hash IS NOT NULL',[hashToken(token)])
 return profile?{profile:{...profile,active:!!profile.active},token}:null
}
export function sameOrigin(req:Request){
 const origin=req.headers.get('origin');if(!origin)return false
 try{const target=process.env.MP_PUBLIC_ORIGIN|| (process.env.NODE_ENV!=='production'?req.url:'');return !!target&&new URL(origin).origin===new URL(target).origin}catch{return false}
}
export function rateKey(prefix:string,value:string){const secret=process.env.MP_SUBMISSION_HMAC_KEY;if(!publicEnabled()||!secret)throw Error('Service non configuré');return createHmac('sha256',secret).update(prefix+':'+value).digest('hex')}
export function requestIP(req:Request){return (req.headers.get('x-forwarded-for')||req.headers.get('x-real-ip')||'unknown').split(',').at(-1)!.trim().slice(0,100)}
export async function rateAuth(req:Request,email:string,scope='login'){return await takeSlot(rateKey('auth-'+scope+'-ip',requestIP(req)),30,900)&&await takeSlot(rateKey('auth-'+scope+'-email',email),8,900)}
export async function startSession(user:string){
 const raw=newToken(),old=await sessionToken()
 if(old)await exec('DELETE FROM mp_sessions WHERE token_hash=?',[hashToken(old)])
 await exec('DELETE FROM mp_sessions WHERE expires_at<=UTC_TIMESTAMP(3)')
 await exec('INSERT INTO mp_sessions(token_hash,user_id,expires_at) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(3),INTERVAL 12 HOUR))',[hashToken(raw),user])
 ;(await cookies()).set(cookieName(),raw,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:43200})
}
export async function endSession(){const raw=await sessionToken();if(raw)await exec('DELETE FROM mp_sessions WHERE token_hash=?',[hashToken(raw)]);(await cookies()).set(cookieName(),'',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:0})}

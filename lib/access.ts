import 'server-only'
import {configured,sessionClient} from './supabase'
import type {Staff} from '@/crm/model'
export async function currentStaff(){
 if(!configured())return null
 const db=await sessionClient()
 const {data:{user},error}=await db.auth.getUser()
 if(error||!user)return null
 const {data:profile}=await db.from('mp_staff').select('user_id,display_name,email,role,active,created_at').eq('user_id',user.id).maybeSingle()
 if(!profile||!profile.active)return null
 return {db,profile:profile as Staff}
}
export function sameOrigin(req:Request){const origin=req.headers.get('origin');if(!origin)return false;try{return new URL(origin).host===new URL(req.url).host}catch{return false}}

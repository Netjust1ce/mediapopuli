import {NextResponse} from 'next/server'
import {configured,publicClient} from '@/lib/supabase'
export const dynamic='force-dynamic'
export async function GET(){
 if(!configured())return NextResponse.json({mode:'preview',items:[],applications:false})
 const {data,error}=await publicClient().from('mp_public_content').select('kind,slug,payload,position,published_at').order('position').order('slug')
 if(error)return NextResponse.json({mode:'unavailable',error:'Contenus temporairement indisponibles'},{status:503})
 return NextResponse.json({mode:'connected',items:data??[],contacts:process.env.MP_ENABLE_CONTACT_FORMS==='true'&&!!process.env.SUPABASE_SERVICE_ROLE_KEY&&!!process.env.MP_SUBMISSION_HMAC_KEY,applications:process.env.MP_ENABLE_APPLICATIONS==='true'&&!!process.env.SUPABASE_SERVICE_ROLE_KEY&&!!process.env.MP_SUBMISSION_HMAC_KEY})
}

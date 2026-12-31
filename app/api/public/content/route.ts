import {NextResponse} from 'next/server'
import {configured,rows,publicEnabled} from '@/lib/db'
export const dynamic='force-dynamic'
export async function GET(){
 if(!configured())return NextResponse.json({mode:'preview',items:[],applications:false})
 try{
 const items=await rows('SELECT kind,slug,payload,position,published_at FROM mp_public_content ORDER BY position,slug')
 return NextResponse.json({mode:'connected',items,contacts:process.env.MP_ENABLE_CONTACT_FORMS==='true'&&publicEnabled(),applications:process.env.MP_ENABLE_APPLICATIONS==='true'&&publicEnabled()})
 }catch{return NextResponse.json({mode:'unavailable',error:'Contenus temporairement indisponibles'},{status:503})}
}

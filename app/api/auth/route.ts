import {NextResponse} from 'next/server'
import {configured,sessionClient} from '@/lib/supabase'
import {sameOrigin} from '@/lib/access'
export async function POST(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:'Requête non autorisée'},{status:403})
 if(!configured())return NextResponse.json({error:'Base non configurée'},{status:503})
 const body=await req.json().catch(()=>null)
 if(!body)return NextResponse.json({error:'Requête invalide'},{status:400})
 const db=await sessionClient()
 if(body.action==='logout'){await db.auth.signOut();return NextResponse.json({ok:true})}
 if(typeof body.email!=='string'||typeof body.password!=='string'||body.email.length>254||body.password.length>1024)return NextResponse.json({error:'Identifiants invalides'},{status:400})
 const {data,error}=await db.auth.signInWithPassword({email:body.email.trim(),password:body.password})
 if(error||!data.user)return NextResponse.json({error:'Identifiants incorrects ou compte indisponible'},{status:401})
 const {data:p}=await db.from('mp_staff').select('active').eq('user_id',data.user.id).maybeSingle()
 if(!p?.active){await db.auth.signOut();return NextResponse.json({error:'Compte non autorisé dans MediaPopuli'},{status:403})}
 return NextResponse.json({ok:true})
}

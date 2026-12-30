import {createServerClient} from '@supabase/ssr'
import {NextResponse,type NextRequest} from 'next/server'
export async function proxy(req:NextRequest){
 const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 let res=NextResponse.next({request:req});
 if(!u||!k)return res;
 const supabase=createServerClient(u,k,{cookies:{getAll:()=>req.cookies.getAll(),setAll:(values)=>{values.forEach(({name,value})=>req.cookies.set(name,value));res=NextResponse.next({request:req});values.forEach(({name,value,options})=>res.cookies.set(name,value,options))}}});
 await supabase.auth.getClaims();
 return res;
}
export const config={matcher:['/admin/:path*','/api/admin/:path*','/api/auth/:path*']}

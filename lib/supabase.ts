import 'server-only'
import {createServerClient} from '@supabase/ssr'
import {createClient} from '@supabase/supabase-js'
import {cookies} from 'next/headers'
export const configured = () => !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
function config(){if(!configured())throw new Error('Supabase non configuré');return {url:process.env.NEXT_PUBLIC_SUPABASE_URL!,key:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!}}
export async function sessionClient(){const {url,key}=config();const jar=await cookies();return createServerClient(url,key,{cookies:{getAll:()=>jar.getAll(),setAll:(values)=>{try{values.forEach(({name,value,options})=>jar.set(name,value,options))}catch{ /* readonly server component */ }}}})}
export function publicClient(){const {url,key}=config();return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})}
export function privilegedClient(){const {url}=config();const key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!key)throw new Error('Clé serveur non configurée');return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})}

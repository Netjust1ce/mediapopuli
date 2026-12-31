import './crm.css'
import {currentStaff} from '@/lib/access'
import {configured} from '@/lib/db'
import {Crm} from './workspace'
import {Login} from './login'
export const dynamic='force-dynamic'
export default async function Admin({searchParams}:{searchParams:Promise<{demo?:string}>}){
 const {demo}=await searchParams
 if(process.env.NODE_ENV==='development'&&demo==='1')return <Crm demo/>
 const ctx=await currentStaff().catch(()=>null)
 if(!ctx)return <Login configured={configured()}/>
 return <Crm profile={ctx.profile}/>
}

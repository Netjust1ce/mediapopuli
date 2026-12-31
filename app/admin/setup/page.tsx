import {configured,one} from '@/lib/db'
import {Setup} from './setup'
import '../crm.css'
export const dynamic='force-dynamic'
export default async function Page(){
 let available=false
 if(configured()&&process.env.MP_BOOTSTRAP_TOKEN&&process.env.MP_BOOTSTRAP_TOKEN.length>=32){
  try{available=!!await one('SELECT name FROM mp_install WHERE name=?',['schema-v1'])&&!await one('SELECT user_id FROM mp_staff WHERE role=? LIMIT 1',['owner'])}catch{}
 }
 return <Setup available={available}/>
}

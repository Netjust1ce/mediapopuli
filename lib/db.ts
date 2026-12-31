import 'server-only'
import mysql,{type Pool,type PoolConnection,type RowDataPacket,type ResultSetHeader} from 'mysql2/promise'
type DB=Pool|PoolConnection
let pool:Pool|undefined
export const configured=()=>!!(process.env.DATABASE_URL||(process.env.DB_NAME&&process.env.DB_USER&&process.env.DB_PASSWORD))
export function database():Pool{
 if(!configured())throw Error('Base MariaDB non configurée')
 if(pool)return pool
 const common={connectionLimit:5,waitForConnections:true,queueLimit:30,connectTimeout:10000,timezone:'Z',charset:'utf8mb4',multipleStatements:false}
 if(process.env.DATABASE_URL){
 const u=new URL(process.env.DATABASE_URL);if(!['mysql:','mariadb:'].includes(u.protocol))throw Error('URL MariaDB invalide')
 pool=mysql.createPool({...common,host:u.hostname,port:Number(u.port||3306),user:decodeURIComponent(u.username),password:decodeURIComponent(u.password),database:decodeURIComponent(u.pathname.slice(1))})
 }else pool=mysql.createPool({...common,host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME})
 return pool
}
type Param=string|number|boolean|null|Buffer|Date
export async function rows<T>(sql:string,p:Param[]=[],db:DB=database()):Promise<T[]>{
 const [r]=await db.execute<RowDataPacket[]>(sql,p)
 return r.map(row=>{for(const k of ['payload','details'])if(typeof row[k]==='string')row[k]=JSON.parse(row[k]);return row as T})
}
export async function one<T>(sql:string,p:Param[]=[],db:DB=database()):Promise<T|null>{return (await rows<T>(sql,p,db))[0]??null}
export async function exec(sql:string,p:Param[]=[],db:DB=database()){const [r]=await db.execute<ResultSetHeader>(sql,p);return r}
export async function tx<T>(fn:(db:PoolConnection)=>Promise<T>){
 const c=await database().getConnection()
 try{await c.beginTransaction();const r=await fn(c);await c.commit();return r}catch(e){await c.rollback();throw e}finally{c.release()}
}
export async function audit(db:DB,actor:string|null,entity:string,id:string,action:string,details:unknown={}){
 await exec('INSERT INTO mp_audit(actor,entity,entity_id,action,details) VALUES(?,?,?,?,?)',[actor,entity,id,action,JSON.stringify(details)],db)
}
export async function takeSlot(hash:string,limit=8,seconds=3600){
 if(!/^[a-f0-9]{64}$/.test(hash))return false
 const bucket=Math.floor(Date.now()/1000/seconds)*seconds
 if(Math.random()<0.02)await exec('DELETE FROM mp_limits WHERE bucket<? LIMIT 1000',[bucket-86400])
 return tx(async db=>{
  await exec('INSERT INTO mp_limits(key_hash,bucket,attempts) VALUES(?,?,1) ON DUPLICATE KEY UPDATE attempts=LEAST(attempts+1,100000)',[hash,bucket],db)
  const row=await one<{attempts:number}>('SELECT attempts FROM mp_limits WHERE key_hash=? AND bucket=?',[hash,bucket],db)
  return !!row&&row.attempts<=limit
 })
}
export const publicEnabled=()=>!!process.env.MP_PUBLIC_ORIGIN&&!!process.env.MP_SUBMISSION_HMAC_KEY&&process.env.MP_SUBMISSION_HMAC_KEY.length>=32
export async function published(kind:string,slug:string){return one<{payload:Record<string,unknown>}>('SELECT payload FROM mp_public_content WHERE kind=? AND slug=?',[kind,slug])}

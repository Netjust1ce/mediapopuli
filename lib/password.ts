import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto'
const N=32768,r=8,p=1,L=64
const derive=(password:string,salt:Buffer)=>new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,L,{N,r,p,maxmem:64*1024*1024},(e,key)=>e?reject(e):resolve(key)))
export const hashToken=(token:string)=>createHash('sha256').update(token).digest('hex')
export const newToken=()=>randomBytes(32).toString('base64url')
export const validPassword=(p:unknown):p is string=>typeof p==='string'&&p.length>=12&&p.length<=128&&Buffer.byteLength(p)<=512
export async function passwordHash(password:string){if(!validPassword(password))throw Error('Mot de passe : 12 à 128 caractères');const salt=randomBytes(16);return 'scrypt-v1$'+salt.toString('hex')+'$'+(await derive(password,salt)).toString('hex')}
export async function checkPassword(password:string,stored:string|null|undefined){
 const parts=stored?.split('$')||[];const valid=parts[0]==='scrypt-v1'&&/^[a-f0-9]{32}$/.test(parts[1]||'')&&/^[a-f0-9]{128}$/.test(parts[2]||'')
 const salt=valid?Buffer.from(parts[1],'hex'):Buffer.alloc(16),expected=valid?Buffer.from(parts[2],'hex'):Buffer.alloc(L)
 const actual=await derive(password,salt)
 return timingSafeEqual(actual,expected)&&valid
}
export const validToken=(s:unknown):s is string=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s)

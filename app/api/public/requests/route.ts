import {NextResponse} from 'next/server'
import {createHmac,randomUUID} from 'node:crypto'
import {configured,publicClient,privilegedClient} from '@/lib/supabase'
import {sameOrigin} from '@/lib/access'
const fail=(error:string,status=400)=>NextResponse.json({error},{status})
const definitions={
 production:{required:['organization','email','theme','region','format','days','languages'],optional:['notes']},
 advertising:{required:['organization','email','title','pack'],optional:['url','paymentPreference']},
 radio_question:{required:['message'],optional:[]},
 download:{required:['firstName','lastName','email','interest','themes','scope'],optional:[]},
 donation:{required:['email','amount'],optional:['paymentPreference']}
} as const
export async function POST(req:Request){
 const secret=process.env.MP_SUBMISSION_HMAC_KEY
 if(!configured()||process.env.MP_ENABLE_CONTACT_FORMS!=='true'||!process.env.SUPABASE_SERVICE_ROLE_KEY||!secret||secret.length<32)return fail('Les demandes en ligne ne sont pas encore activées.',503)
 if(!sameOrigin(req))return fail('Requête non autorisée',403)
 const length=Number(req.headers.get('content-length')||0);if(length<1||length>20000)return fail('Taille invalide',413)
 const b=await req.json().catch(()=>null);if(!b||!Object.hasOwn(definitions,b.kind)||b.consent!==true||b.website)return fail('Formulaire invalide')
 const kind=b.kind as keyof typeof definitions
 const def=definitions[kind], payload:Record<string,unknown>={}
 for(const k of [...def.required,...def.optional]){
  const v=b[k];const s=typeof v==='string'?v.trim():''
  if((def.required as readonly string[]).includes(k)&&!s)return fail('Champ obligatoire : '+k)
  if(s.length>(k==='notes'||k==='message'?3000:500))return fail('Champ trop long : '+k)
  payload[k]=s
 }
 const email=typeof payload.email==='string'?payload.email.toLowerCase():null
 if(email&&!/^\S+@\S+\.\S+$/.test(email))return fail('Adresse e-mail invalide')
 let subject:string
 if(kind==='production'){
  const days=Number(payload.days),langs=Number(payload.languages)
  if(!Number.isInteger(days)||days<1||days>15||!Number.isInteger(langs)||langs<1||langs>4||!['pack','av','ecrit'].includes(String(payload.format)))return fail('Paramètres du devis invalides')
  const {data}=await publicClient().from('mp_public_content').select('payload').eq('kind','rates').eq('slug','production').maybeSingle()
  if(!data)return fail('Barème indisponible',503)
  const p=data.payload,rate=Number(p[payload.format==='ecrit'?'written':String(payload.format)]),base=Number(p.base),extra=Number(p.langExtra)
  if(![rate,base,extra].every(x=>Number.isFinite(x)&&x>=0))return fail('Barème indisponible',503)
  payload.estimateEUR=Math.round(base+days*rate+(langs-1)*extra);subject=String(payload.organization)+' — Demande de reportage'
 }else if(kind==='advertising'){
  if(payload.url&&!/^https:\/\/[^\s"'<>]+$/i.test(String(payload.url)))return fail('Lien HTTPS invalide')
  if(!['295 000 FCFA','787 000 FCFA'].includes(String(payload.pack)))return fail('Forfait invalide')
  subject=String(payload.organization)+' — '+String(payload.title)
 }else if(kind==='radio_question'){subject='Question à la radio'}
 else if(kind==='download'){subject=String(payload.firstName)+' '+String(payload.lastName)+' — Demande de données'}
 else{
  const amount=Number(payload.amount);if(!Number.isInteger(amount)||amount<500||amount>100000000)return fail('Montant indicatif invalide');subject='Intention de soutien (aucun paiement)'
 }
 const service=privilegedClient(), hash=(v:string)=>createHmac('sha256',secret).update(v).digest('hex')
 const ip=req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown'
 for(const key of [hash('request-ip:'+ip),...(email?[hash('request-email:'+email)]:[])]){
  const {data,error}=await service.rpc('mp_take_submission_slot',{p_key:key});if(error)return fail('Service indisponible',503);if(!data)return fail('Trop de demandes. Réessayez plus tard.',429)
 }
 const id=randomUUID()
 const {error}=await service.from('mp_inbox').insert({id,kind,subject:subject.slice(0,300),email,payload:{...payload,consentAt:new Date().toISOString()}})
 if(error)return fail('Demande non enregistrée. Réessayez plus tard.',503)
 return NextResponse.json({ok:true,reference:id.slice(0,8)},{status:201})
}

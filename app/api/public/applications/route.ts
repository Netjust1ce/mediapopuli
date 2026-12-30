import {NextResponse} from 'next/server'
import {createHmac,randomUUID} from 'node:crypto'
import {configured,publicClient,privilegedClient} from '@/lib/supabase'
import {sameOrigin} from '@/lib/access'
export const runtime='nodejs'
const fail=(error:string,status=400)=>NextResponse.json({error},{status})
export async function POST(req:Request){
 const secret=process.env.MP_SUBMISSION_HMAC_KEY
 if(!configured()||process.env.MP_ENABLE_APPLICATIONS!=='true'||!process.env.SUPABASE_SERVICE_ROLE_KEY||!secret||secret.length<32)return fail('Les candidatures en ligne ne sont pas encore activées.',503)
 if(!sameOrigin(req))return fail('Requête non autorisée',403)
 const length=Number(req.headers.get('content-length')||0)
 if(length<1||length>12*1024*1024)return fail('Taille de la demande non autorisée',413)
 let form:FormData;try{form=await req.formData()}catch{return fail('Formulaire invalide')}
 const read=(k:string,max:number,required=false)=>{const v=form.get(k);if(typeof v!=='string'){if(required)throw Error(k+' est obligatoire');return ''}const t=v.trim();if((required&&!t)||t.length>max)throw Error('Valeur invalide : '+k);return t}
 let cvPath:string|null=null
 const service=privilegedClient()
 try{
  const jobId=read('jobId',100,true),firstName=read('firstName',100,true),lastName=read('lastName',100,true),email=read('email',254,true).toLowerCase(),region=read('region',120,true),phone=read('phone',40),profile=read('profile',160),message=read('message',3000)
  if(!/^\S+@\S+\.\S+$/.test(email)||form.get('consent')!=='yes'||form.get('website'))return fail('Vérifiez votre adresse e-mail et votre consentement.')
  const {data:job,error:jobError}=await publicClient().from('mp_public_content').select('payload').eq('kind','jobs').eq('slug',jobId).maybeSingle()
  if(jobError||!job)return fail('Cette offre n’est plus disponible',404)
  // Ne pas collecter de candidatures pour les exemples de la maquette.
  if(String(job.payload.org||'').includes('(Modèle)')||job.payload.deadline==='À définir')return fail('Cette offre de démonstration n’accepte pas de candidatures.',409)
  const hash=(v:string)=>createHmac('sha256',secret).update(v).digest('hex')
  const forwarded=req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown'
  for(const key of [hash('email:'+email),hash('ip:'+forwarded)]){
    const {data:allowed,error}=await service.rpc('mp_take_submission_slot',{p_key:key});if(error)return fail('Service momentanément indisponible',503);if(!allowed)return fail('Trop de tentatives. Réessayez plus tard.',429)
  }
  const id=randomUUID(),file=form.get('cv')
  let cvName:string|null=null
  if(file instanceof File&&file.size>0){
   if(file.size>10*1024*1024)return fail('Le CV dépasse 10 Mo.')
   const bytes=new Uint8Array(await file.arrayBuffer()), name=file.name.toLowerCase(),sig=Buffer.from(bytes.slice(0,8))
   let mime='',extension=''
   if(name.endsWith('.pdf')&&sig.subarray(0,5).toString()==='%PDF-'){mime='application/pdf';extension='pdf'}
   else if(name.endsWith('.doc')&&sig.equals(Buffer.from('d0cf11e0a1b11ae1','hex'))){mime='application/msword';extension='doc'}
   else if(name.endsWith('.docx')&&sig.subarray(0,4).equals(Buffer.from('504b0304','hex'))&&Buffer.from(bytes).includes(Buffer.from('word/document.xml'))&&Buffer.from(bytes).includes(Buffer.from('[Content_Types].xml'))){mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document';extension='docx'}
   else return fail('Format de CV invalide. Formats autorisés : PDF, DOC, DOCX.')
   cvPath=id+'/cv.'+extension;cvName='CV-'+id.slice(0,8)+'.'+extension
   const {error}=await service.storage.from('mp-cv').upload(cvPath,bytes,{contentType:mime,upsert:false})
   if(error)return fail('Dépôt du CV impossible, réessayez.',503)
  }
  const {error}=await service.from('mp_inbox').insert({id,kind:'application',subject:firstName+' '+lastName+' — '+String(job.payload.title).slice(0,200),email,payload:{jobId,jobTitle:job.payload.title,firstName,lastName,email,region,phone,profile,message,consentAt:new Date().toISOString()},cv_path:cvPath,cv_name:cvName})
  if(error){if(cvPath)await service.storage.from('mp-cv').remove([cvPath]);return fail('Candidature non enregistrée, réessayez.',503)}
  return NextResponse.json({reference:id.slice(0,8),ok:true},{status:201})
 }catch(e){if(cvPath)await service.storage.from('mp-cv').remove([cvPath]);return fail('Formulaire invalide ou service momentanément indisponible.')}
}

import {NextResponse} from 'next/server'
import {randomUUID} from 'node:crypto'
import {configured,publicEnabled,published,takeSlot,tx,exec,audit} from '@/lib/db'
import {sameOrigin,rateKey,requestIP} from '@/lib/access'
export const runtime='nodejs'
const fail=(error:string,status=400)=>NextResponse.json({error},{status})
export async function POST(req:Request){
 if(!configured()||process.env.MP_ENABLE_APPLICATIONS!=='true'||!publicEnabled())return fail('Les candidatures en ligne ne sont pas encore activées.',503)
 if(!sameOrigin(req))return fail('Requête non autorisée',403)
 const length=Number(req.headers.get('content-length')||0)
 if(length<1||length>12*1024*1024)return fail('Taille de la demande non autorisée',413)
 let form:FormData;try{form=await req.formData()}catch{return fail('Formulaire invalide')}
 const read=(k:string,max:number,required=false)=>{const v=form.get(k);if(typeof v!=='string'){if(required)throw Error(k+' est obligatoire');return ''}const t=v.trim();if((required&&!t)||t.length>max)throw Error('Valeur invalide : '+k);return t}
 let cvPath:string|null=null
 try{
  const jobId=read('jobId',100,true),firstName=read('firstName',100,true),lastName=read('lastName',100,true),email=read('email',254,true).toLowerCase(),region=read('region',120,true),phone=read('phone',40),profile=read('profile',160),message=read('message',3000)
  if(!/^\S+@\S+\.\S+$/.test(email)||form.get('consent')!=='yes'||form.get('website'))return fail('Vérifiez votre adresse e-mail et votre consentement.')
  const job=await published('jobs',jobId)
  if(!job)return fail('Cette offre n’est plus disponible',404)
  // Ne pas collecter de candidatures pour les exemples de la maquette.
  if(String(job.payload.org||'').includes('(Modèle)')||job.payload.deadline==='À définir')return fail('Cette offre de démonstration n’accepte pas de candidatures.',409)
  for(const key of [rateKey('application-email',email),rateKey('application-ip',requestIP(req))]){
    if(!await takeSlot(key))return fail('Trop de tentatives. Réessayez plus tard.',429)
  }
  const id=randomUUID(),file=form.get('cv')
  let cvName:string|null=null,cvBytes:Buffer|null=null,cvMime:string|null=null
  if(file instanceof File&&file.size>0){
   if(file.size>10*1024*1024)return fail('Le CV dépasse 10 Mo.')
   const bytes=new Uint8Array(await file.arrayBuffer()), name=file.name.toLowerCase(),sig=Buffer.from(bytes.slice(0,8))
   let mime='',extension=''
   if(name.endsWith('.pdf')&&sig.subarray(0,5).toString()==='%PDF-'){mime='application/pdf';extension='pdf'}
   else if(name.endsWith('.doc')&&sig.equals(Buffer.from('d0cf11e0a1b11ae1','hex'))){mime='application/msword';extension='doc'}
   else if(name.endsWith('.docx')&&sig.subarray(0,4).equals(Buffer.from('504b0304','hex'))&&Buffer.from(bytes).includes(Buffer.from('word/document.xml'))&&Buffer.from(bytes).includes(Buffer.from('[Content_Types].xml'))){mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document';extension='docx'}
   else return fail('Format de CV invalide. Formats autorisés : PDF, DOC, DOCX.')
   cvPath=id+'/cv.'+extension;cvName='CV-'+id.slice(0,8)+'.'+extension
   cvBytes=Buffer.from(bytes);cvMime=mime
  }
  await tx(async db=>{
   await exec('INSERT INTO mp_inbox(id,kind,subject,email,payload,cv_path,cv_name) VALUES(?,?,?,?,?,?,?)',[id,'application',(firstName+' '+lastName+' — '+String(job.payload.title)).slice(0,300),email,JSON.stringify({jobId,jobTitle:job.payload.title,firstName,lastName,email,region,phone,profile,message,consentAt:new Date().toISOString()}),cvPath,cvName],db)
   if(cvBytes&&cvName&&cvMime)await exec('INSERT INTO mp_cv(inbox_id,filename,mime,bytes) VALUES(?,?,?,?)',[id,cvName,cvMime,cvBytes],db)
   await audit(db,null,'inbox',id,'create',{kind:'application'})
  })
  return NextResponse.json({reference:id.slice(0,8),ok:true},{status:201})
 }catch{return fail('Formulaire invalide ou service momentanément indisponible.',503)}
}

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
const compile=async(file)=>import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(fs.readFileSync(new URL(file,import.meta.url),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText).toString('base64'))
test('hachage des mots de passe et jetons',async()=>{
 const {passwordHash,checkPassword,newToken,hashToken,validToken}=await compile('../lib/password.ts')
 const p='test-only-passphrase-42!',a=await passwordHash(p),b=await passwordHash(p)
 assert.notEqual(a,b);assert(await checkPassword(p,a));assert(!await checkPassword('wrong',a));assert(!await checkPassword(p,null))
 assert(validToken(newToken()));assert.equal(hashToken(newToken()).length,64)
})
const base=process.env.MP_TEST_URL,token=process.env.MP_TEST_BOOTSTRAP_TOKEN
test('MariaDB réelle via API : comptes, rôles, états, publication, confidentialité', {skip:!base||!token},async()=>{
 const pass='Fictitious-only-42!long'
 const request=async(path,{body,cookie,form,origin=base}={})=>{
  const r=await fetch(base+path,{method:body||form?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{}),...(body||form?{Origin:origin}:{})},...(body?{body:JSON.stringify(body)}:form?{body:form}:{})})
  const ct=r.headers.get('content-type')||''
  return {status:r.status,body:ct.includes('application/json')?await r.json():Buffer.from(await r.arrayBuffer()),cookie:r.headers.get('set-cookie')?.split(';')[0]}
 }
 const auth=(body,cookie)=>request('/api/auth',{body,cookie}),admin=(body,cookie)=>request('/api/admin',{body,cookie}),get=(cookie,suffix='')=>request('/api/admin'+suffix,{cookie}),pub=()=>request('/api/public/content')
 assert.equal((await get()).status,401)
 const first=await pub();assert.equal(first.status,200);assert.equal(first.body.items.length,40)
 const owner=await auth({action:'bootstrap',display_name:'Propriétaire test',email:'owner@example.invalid',password:pass,token});assert.equal(owner.status,200,JSON.stringify(owner.body))
 assert.equal((await auth({action:'bootstrap',display_name:'Autre',email:'bad@example.invalid',password:pass,token})).status,409)
 const create=async(role)=>{
  const result=await admin({action:'invite',role,email:role+'@example.invalid',display_name:role},owner.cookie)
  assert.equal(result.status,200,JSON.stringify(result.body))
  const activation=new URL(result.body.invitation).hash.slice(1)
  const account=await auth({action:'activate',token:activation,password:pass});assert.equal(account.status,200,JSON.stringify(account.body));assert(account.cookie)
  assert.equal((await auth({action:'activate',token:activation,password:pass})).status,403)
  return account.cookie
 }
 const editor=await create('editor'),reviewer=await create('reviewer'),reader=await create('reader'),recruiter=await create('recruiter')
 const ed=await get(editor);assert.equal(ed.status,200,JSON.stringify(ed.body));assert.equal(ed.body.content.length,0);assert.equal(ed.body.inbox.length,0);assert.equal(ed.body.staff.length,1)
 assert(!Object.hasOwn(ed.body.staff[0],'password_hash'))
 // An original published item must be editable without deleting its live version.
 const imported=(await get(owner.cookie)).body.content.find(x=>x.kind==='reports'&&x.status==='published')
 assert(imported)
 const editBody={action:'save',kind:'reports',id:imported.id,version:imported.version,position:imported.position,payload:{...imported.payload,title:'Titre corrigé du contenu initial'}}
 const draft=await admin(editBody,owner.cookie);assert.equal(draft.status,200,JSON.stringify(draft.body));assert.equal(draft.body.record.status,'draft')
 assert.equal((await pub()).body.items.find(x=>x.slug===imported.slug).payload.title,imported.payload.title)
 const live=await admin({...editBody,version:draft.body.record.version,publish:true},reviewer);assert.equal(live.status,200,JSON.stringify(live.body));assert.equal(live.body.record.status,'published')
 assert.equal((await pub()).body.items.find(x=>x.slug===imported.slug).payload.title,editBody.payload.title)
 assert.equal((await pub()).body.items.length,40)
 const editorId=(await get(editor)).body.profile.user_id
 const assigned=await admin({action:'assign',kind:'reports',id:imported.id,version:live.body.record.version,owner_id:editorId},reviewer)
 assert.equal(assigned.status,200,JSON.stringify(assigned.body));assert.equal((await pub()).body.items.find(x=>x.slug===imported.slug).payload.title,editBody.payload.title)
 assert.equal((await admin({...editBody,version:assigned.body.record.version,publish:true},editor)).status,403)
 const editorDraft=await admin({...editBody,version:assigned.body.record.version,payload:{...editBody.payload,title:'Proposition privée du rédacteur'}},editor)
 assert.equal(editorDraft.status,200,JSON.stringify(editorDraft.body));assert.equal(editorDraft.body.record.status,'draft')
 assert.equal((await pub()).body.items.find(x=>x.slug===imported.slug).payload.title,editBody.payload.title)
 const payload={title:'Reportage de test',theme:'Santé',format:'Écrit',region:'Dakar',readTime:'5 min',excerpt:'Fiche fictive',body:['Test'],image:'',videoUrl:''}
 const save=await admin({action:'save',kind:'reports',payload,position:123},editor);assert.equal(save.status,200,JSON.stringify(save.body))
 let c=save.body.record
 assert.equal((await pub()).body.items.length,40)
 assert.equal((await admin({action:'transition',kind:c.kind,id:c.id,version:c.version,status:'published'},editor)).status,409)
 assert.equal((await admin({action:'save',kind:'reports',payload,position:0},reader)).status,403)
 assert.equal((await admin({action:'save',kind:'jobs',payload,position:0},editor)).status,403)
 const advance=async(status,cookie)=>{const r=await admin({action:'transition',kind:c.kind,id:c.id,version:c.version,status},cookie);assert.equal(r.status,200,JSON.stringify(r.body));c=r.body.record}
 await advance('review',editor)
 await advance('published',reviewer)
 let feed=await pub();assert.equal(feed.body.items.length,41);assert(feed.body.items.some(x=>x.payload.title==='Reportage de test'))
 await advance('draft',reviewer)
 const updated=await admin({action:'save',kind:c.kind,id:c.id,version:c.version,payload:{...payload,title:'Modification privée'},position:1},reviewer);assert.equal(updated.status,200,JSON.stringify(updated.body));c=updated.body.record
 assert.equal((await admin({action:'save',kind:c.kind,id:c.id,version:c.version-1,payload,position:1},reviewer)).status,409)
 feed=await pub();assert(feed.body.items.some(x=>x.payload.title==='Reportage de test'));assert(!feed.body.items.some(x=>x.payload.title==='Modification privée'))
 await advance('review',reviewer);await advance('published',reviewer);await advance('archived',reviewer)
 assert.equal((await pub()).body.items.length,40)
 const hist=await get(editor,'?revisions='+c.id);assert.equal(hist.status,200);assert(hist.body.revisions.length>=7)
 const job=await admin({action:'save',kind:'jobs',payload:{title:'Emploi test',org:'Organisation de test',region:'Dakar',theme:'Santé',contract:'CDD',deadline:'31/12/2029',description:'Fictif',applyUrl:''},position:99},recruiter)
 assert.equal(job.status,200,JSON.stringify(job.body));c=job.body.record
 await advance('review',recruiter);await advance('published',recruiter)
 const form=new FormData();for(const [k,v] of Object.entries({jobId:c.slug,firstName:'Prénom',lastName:'Test',email:'candidat@example.invalid',region:'Dakar',consent:'yes'}))form.append(k,v)
 form.append('cv',new Blob(['%PDF-1.7\nFICHIER FICTIF DE TEST'],{type:'application/pdf'}),'test.pdf')
 const application=await request('/api/public/applications',{form});assert.equal(application.status,201,JSON.stringify(application.body))
 const hr=await get(recruiter);assert.equal(hr.status,200);assert.equal(hr.body.inbox.length,1);const i=hr.body.inbox[0]
 assert.equal((await get(editor,'?cv='+i.id)).status,404);assert.equal((await get(reader,'?download='+i.id)).status,404)
 assert.equal((await get(recruiter,'?download='+i.id)).status,200)
 assert.equal((await get(undefined,'?download='+i.id)).status,401)
 const contact=await request('/api/public/requests',{body:{kind:'radio_question',message:'Question fictive',consent:true}});assert.equal(contact.status,201,JSON.stringify(contact.body))
 assert.equal((await get(recruiter)).body.inbox.length,1)
 const members=await get(owner.cookie),e=members.body.staff.find(x=>x.role==='editor')
 assert.equal((await admin({action:'staff',id:e.user_id,role:'editor',active:false,display_name:e.display_name},owner.cookie)).status,200)
 assert.equal((await get(editor)).status,401)
 assert.equal((await request('/api/admin',{cookie:owner.cookie,origin:'https://external.invalid',body:{action:'staff'}})).status,403)
 // Editing an existing static translation creates exactly one override.
 const translation={action:'save',kind:'translations',payload:{title:'Titre accueil',lang:'fr',key:'hero_title',value:'Titre de test traduit'},position:0,publish:true}
 const tr=await admin(translation,owner.cookie);assert.equal(tr.status,200,JSON.stringify(tr.body));assert.equal(tr.body.record.status,'published')
 assert.equal((await pub()).body.items.find(x=>x.kind==='translations'&&x.payload.key==='hero_title').payload.value,'Titre de test traduit')
 assert.equal((await admin(translation,owner.cookie)).status,409)
 const tr2=await admin({...translation,id:tr.body.record.id,version:tr.body.record.version,payload:{...translation.payload,value:'Titre modifié'}},owner.cookie);assert.equal(tr2.status,200,JSON.stringify(tr2.body))
 assert.equal((await pub()).body.items.find(x=>x.kind==='translations'&&x.payload.key==='hero_title').payload.value,'Titre modifié')
 const login=await auth({email:'owner@example.invalid',password:pass});assert.equal(login.status,200)
 const change=await auth({action:'password',current:pass,password:'Different-fictitious-passphrase-42!'},login.cookie);assert.equal(change.status,200);assert.equal((await get(login.cookie)).status,401);assert.equal((await get(owner.cookie)).status,401);assert.equal((await get(change.cookie)).status,200);assert.equal((await auth({action:'logout'},change.cookie)).status,200);assert.equal((await get(change.cookie)).status,401)
})

import fs from 'node:fs'
import vm from 'node:vm'
const source=fs.readFileSync(new URL('../public/js/app.js',import.meta.url),'utf8')
const start=source.indexOf('const I18N = {'),end=source.indexOf('const state =',start)
if(start<0||end<0)throw Error('Dictionnaires introuvables')
const dict=vm.runInNewContext(source.slice(start,end)+'\nI18N;',Object.create(null),{timeout:1000})
const catalog=Object.fromEntries(Object.entries(dict).map(([lang,values])=>[lang,Object.fromEntries(Object.entries(values).filter(([key,value])=>key!=='dir'&&typeof value==='string'))]))
fs.writeFileSync(new URL('../crm/translations.json',import.meta.url),JSON.stringify(catalog,null,2)+'\n')
console.log(Object.values(catalog).reduce((n,v)=>n+Object.keys(v).length,0)+' libellés')

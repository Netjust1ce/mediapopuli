import fs from 'node:fs'
import vm from 'node:vm'
const js=fs.readFileSync(new URL('../public/js/app.js',import.meta.url),'utf8');
const extract=(marker,end='\n];')=>{const i=js.indexOf(marker); if(i<0)throw new Error(marker);const start=js.indexOf('[',i),stop=js.indexOf(end,start)+end.length-1;return vm.runInNewContext('('+js.slice(start,stop)+')',Object.create(null),{timeout:1000})};
const records=[];
const add=(kind,items)=>items.forEach((p,i)=>records.push({kind,slug:p.id||kind+'-'+(i+1),payload:p,position:i,status:'published'}));
add('reports',extract('const DEFAULT_REPORTS'));
add('jobs',extract('const DEFAULT_JOBS'));
add('regions',extract('const SENEGAL_REGIONS'));
add('social',extract('const DEFAULT_SOCIAL_POSTS'));
add('tweets',extract('state.tweets ='));
add('radio',extract('radioPrograms:', '\n  ],'));
add('campaigns',extract('adCampaigns:', '\n  ],'));
records.push({kind:'rates',slug:'production',payload:{title:'Barème de production',base:800,written:350,av:500,pack:650,langExtra:350},position:0,status:'published'});
records.push({kind:'settings',slug:'website',payload:{title:'Paramètres du site',heroTitle:'Reportages audiovisuels & écrits ancrés dans les réalités locales du Sénégal.',heroDescription:'Mediapopuli produit des contenus éditoriaux pour les institutions de développement international, les ONG et les organismes étatiques, en intégrant les données socio-économiques, environnementales, sanitaires, éducatives, démographiques, agricoles et de politique & gouvernance locale.',heroVideo:'https://www.youtube.com/embed/FoQDtAmiMmM?autoplay=1&rel=0',facebook:'https://www.facebook.com/share/v/1A2N9XRL4Q/',instagram:'https://instagram.com',twitter:'https://twitter.com',youtube:'https://youtu.be/FoQDtAmiMmM?feature=shared',contactEmail:'redactionmediapopuli@gmail.com',mapUpdated:'À confirmer'},position:0,status:'published'});
fs.writeFileSync(new URL('../crm/seed.json',import.meta.url),JSON.stringify(records,null,2)+'\n');
const quote=s=>"'"+String(s).replaceAll("'","''")+"'";
fs.writeFileSync(new URL('../supabase/seed.sql',import.meta.url),'-- Données de démonstration de la maquette, à vérifier avant publication. À appliquer une seule fois après le schema.\nBEGIN;\n'+records.map(r=>`INSERT INTO public.mp_content(kind,slug,payload,position,status) VALUES (${quote(r.kind)},${quote(r.slug)},${quote(JSON.stringify(r.payload))}::jsonb,${r.position},'published') ON CONFLICT (kind,slug) DO NOTHING;`).join('\n')+'\nCOMMIT;\n');
console.log(records.length,'fiches importées');

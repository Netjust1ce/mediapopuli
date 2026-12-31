import fs from 'node:fs'
const seed=JSON.parse(fs.readFileSync(new URL('../crm/seed.json',import.meta.url),'utf8'))
const keys={reports:'title theme format region readTime excerpt body image videoUrl',jobs:'title org region theme contract deadline description applyUrl',regions:'name lat lng caseStudy orgs',campaigns:'title org url image',social:'title type icon url image',tweets:'text date url image',radio:'title audioUrl',rates:'title base written av pack langExtra',settings:'title heroTitle heroDescription heroVideo facebook instagram twitter youtube contactEmail mapUpdated',translations:'title lang key value',seo:'title description'}
const sql=v=>"CONVERT(0x"+Buffer.from(String(v),'utf8').toString('hex')+" USING utf8mb4)"
const rows=seed.map(r=>{
 const payload=Object.fromEntries(Object.entries(r.payload).filter(([k])=>keys[r.kind].split(' ').includes(k)))
 return `SELECT UUID(),${sql(r.kind)},${sql(r.slug)},${sql(JSON.stringify(payload))},${r.position},'published' WHERE NOT EXISTS (SELECT 1 FROM mp_install WHERE name='seed-v1') AND NOT EXISTS (SELECT 1 FROM mp_content WHERE kind=${sql(r.kind)} AND slug=${sql(r.slug)})`
})
const seedSQL=`-- Exemples de la maquette, à vérifier avant collecte de données réelles.
START TRANSACTION;
SELECT name FROM mp_install WHERE name='schema-v1' FOR UPDATE;
INSERT INTO mp_content(id,kind,slug,payload,position,status)
${rows.join(' UNION ALL\n')};
INSERT INTO mp_public_content(content_id,kind,slug,payload,position)
 SELECT id,kind,slug,payload,position FROM mp_content c WHERE c.status='published' AND NOT EXISTS(SELECT 1 FROM mp_install WHERE name='seed-v1') AND NOT EXISTS(SELECT 1 FROM mp_public_content p WHERE p.content_id=c.id);
INSERT INTO mp_revisions(content_id,version,payload,status,actor)
 SELECT id,version,payload,status,NULL FROM mp_content c WHERE NOT EXISTS(SELECT 1 FROM mp_install WHERE name='seed-v1') AND NOT EXISTS(SELECT 1 FROM mp_revisions r WHERE r.content_id=c.id AND r.version=c.version);
INSERT IGNORE INTO mp_install(name) VALUES ('seed-v1');
COMMIT;
`
fs.writeFileSync(new URL('../database/install.sql',import.meta.url),fs.readFileSync(new URL('../database/schema.sql',import.meta.url),'utf8')+'\n'+seedSQL)
console.log(seed.length+' fiches intégrées.')

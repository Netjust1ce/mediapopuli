import translations from './translations.json'
import {isMediaUrl} from './team-model'
export const ROLES=['owner','admin','editor','reviewer','recruiter','commercial','data_manager','technician','reader'] as const
export type Role=typeof ROLES[number]
export const ROLE_LABELS:Record<Role,string>={owner:'Super-administrateur',admin:'Administrateur',editor:'Rédacteur / éditeur',reviewer:'Rédacteur en chef',recruiter:'Responsable recrutement',commercial:'Responsable commercial',data_manager:'Gestionnaire des données',technician:'Technicien web / radio',reader:'Observateur'}
export const ROLE_DESCRIPTIONS:Record<Role,string>={owner:'Contrôle complet, équipe et droits d’accès.',admin:'Pilotage des contenus, publication, demandes et journal.',editor:'Crée et édite ses propres contenus, y compris publiés, puis soumet à validation.',reviewer:'Valide, publie et archive les contenus éditoriaux.',recruiter:'Offres d’emploi et candidatures privées.',commercial:'Campagnes, devis, commandes et demandes de don.',data_manager:'Cartographie, données territoriales et demandes de téléchargement.',technician:'Radio et paramètres techniques du site.',reader:'Consultation des contenus uniquement.'}
export const STATUSES=['draft','review','published','archived'] as const
export type Status=typeof STATUSES[number]
export const STATUS_LABELS:Record<Status,string>={draft:'Brouillon',review:'À valider',published:'Publié',archived:'Archivé'}
export type Field={key:string;label:string;type?:'text'|'textarea'|'number'|'select'|'url'|'image'|'paragraphs'|'json';required?:boolean;options?:string[];max?:number;hint?:string}
export const themes=['Genre','Agriculture & Économie sociale','Santé','Éducation et Formation','Droits humains','Handicap','Gouvernance locale',"Accès à l'eau",'Conflits et post-conflit','Tourisme & Culture','Tourisme et culture']
const f=(key:string,label:string,type:Field['type']='text',required=false,options?:string[]):Field=>({key,label,type,required,options})
export const MODULES={
 reports:{label:'Reportages',singular:'reportage',group:'Éditorial',description:'Articles, vidéos, images et actualité éditoriale.',fields:[f('title','Titre','text',true),f('theme','Thématique','select',true,themes),f('format','Format','select',true,['Écrit','Audiovisuel']),f('region','Lieu / région','text',true),f('readTime','Durée ou temps de lecture'),f('excerpt','Chapô','textarea',true),f('body','Corps du reportage','paragraphs',true),f('image','Image de couverture','image'),f('videoUrl','Vidéo (URL HTTPS directe)','url')]},
 jobs:{label:'Offres d’emploi',singular:'offre',group:'Recrutement',description:'Publiez les opportunités et gérez les offres.',fields:[f('title','Intitulé','text',true),f('org','Organisation','text',true),f('region','Région','text',true),f('theme','Thématique','select',true,themes),f('contract','Contrat','select',true,['CDD','CDI','Consultant','Stage','Freelance','Autre']),f('deadline','Échéance','text',true),f('description','Description','textarea'),f('applyUrl','Lien vers l’annonce officielle','url'),f('image','Image de l’offre','image')]},
 regions:{label:'Cartographie & ONG',singular:'région',group:'Données',description:'Les 14 régions, organismes, réalisations et indicateurs.',fields:[f('name','Région','text',true),f('lat','Latitude','number',true),f('lng','Longitude','number',true),f('caseStudy','Étude de cas','textarea'),f('image','Photo de la région','image'),f('orgs','Organisations et projets','json',true)]},
 campaigns:{label:'Campagnes',singular:'campagne',group:'Commercial',description:'Bannières des partenaires et liens de destination.',fields:[f('title','Titre','text',true),f('org','Partenaire','text',true),f('url','Lien','url',true),f('image','Image','image',true)]},
 social:{label:'Réseaux sociaux',singular:'publication',group:'Éditorial',description:'Sélection et liens des publications sociales.',fields:[f('title','Titre','text',true),f('type','Réseau','text',true),f('icon','Icône','select',true,['facebook','youtube','video','instagram','twitter']),f('url','Lien','url',true),f('image','Image','image',true)]},
 tweets:{label:'Fil d’actualités',singular:'actualité',group:'Éditorial',description:'Brèves et actualités mises en avant.',fields:[f('text','Contenu','textarea',true),f('date','Date affichée','text',true),f('url','Lien','url',true),f('image','Image','image',true)]},
 radio:{label:'Radio communautaire',singular:'émission',group:'Paramètres',description:'Émissions et sources audio autorisées.',fields:[f('title','Nom de l’émission','text',true),f('audioUrl','URL du flux HTTPS','url'),f('image','Image de l’émission','image')]},
 rates:{label:'Tarifs & devis',singular:'barème',group:'Commercial',description:'Paramètres du calculateur de production, en euros.',fields:[f('title','Nom','text',true),f('base','Base (€)','number',true),f('written','Écrit / jour (€)','number',true),f('av','Audiovisuel / jour (€)','number',true),f('pack','Pack / jour (€)','number',true),f('langExtra','Langue supplémentaire (€)','number',true)]},
 settings:{label:'Site & identité',singular:'paramètre',group:'Paramètres',description:'Introduction, médias de présentation, liens et paramètres.',fields:[f('title','Nom de configuration','text',true),f('heroTitle','Titre d’accueil','textarea',true),f('heroDescription','Description d’accueil','textarea',true),f('heroVideo','URL vidéo YouTube intégrée','url'),f('heroImage','Visuel d’accueil','image'),f('logo','Logo principal','image'),f('logoIcon','Icône & favicon','image'),f('facebook','Facebook','url'),f('instagram','Instagram','url'),f('twitter','Twitter / X','url'),f('youtube','YouTube','url'),f('contactEmail','Adresse publique'),f('mapUpdated','Date de validation des données')]},
 translations:{label:'Traductions',singular:'traduction',group:'Éditorial',description:'Surcharge manuelle des libellés de l’interface (FR, EN, AR, ES).',fields:[f('title','Nom','text',true),f('lang','Langue','select',true,['fr','en','ar','es']),f('key','Clé de traduction','text',true),f('value','Texte traduit','textarea',true)]},
 seo:{label:'Référencement',singular:'métadonnée',group:'Éditorial',description:'Métadonnées de l’accueil ; l’indexation de la maquette reste désactivée.',fields:[f('title','Titre SEO','text',true),f('description','Méta description','textarea',true)]},
} as const satisfies Record<string,{label:string;singular:string;group:string;description:string;fields:Field[]}>
export const TRANSLATIONS:Record<string,Record<string,string>>=translations
export const TRANSLATION_LANGUAGES:Record<string,string>={fr:'Français',en:'English',ar:'العربية',es:'Español'}
export const FIXED_SLUGS:Partial<Record<keyof typeof MODULES,string>>={settings:'website',rates:'production',seo:'home'}
export const DEFAULT_SEO={title:'Mediapopuli — Développement Local au Sénégal | Reportages & Radio Communautaire',description:'MediaPopuli : reportages, données territoriales et radio communautaire pour le développement local au Sénégal.'}
export type Kind=keyof typeof MODULES
export const KINDS=Object.keys(MODULES) as Kind[]
export type Payload=Record<string,unknown>
export type Content={id:string;kind:Kind;slug:string;payload:Payload;position:number;status:Status;owner_id:string|null;version:number;updated_at:string;created_at:string}
export type Staff={user_id:string;display_name:string;email:string;role:Role;active:boolean;created_at:string}
export const INBOX_LABELS={application:'Candidatures',production:'Commandes de reportages',advertising:'Demandes publicitaires',radio_question:'Questions à la radio',download:'Demandes de données',donation:'Demandes de soutien'} as const
export type InboxKind=keyof typeof INBOX_LABELS
export type Inbox={id:string;kind:InboxKind;subject:string;email:string|null;payload:Payload;status:'new'|'in_progress'|'processed'|'closed';cv_path:string|null;cv_name:string|null;created_at:string}
export type Audit={id:number;actor:string|null;entity:string;entity_id:string;action:string;details:Payload;created_at:string}
export type Revision={id:number;content_id:string;version:number;payload:Payload;status:Status;actor:string|null;created_at:string}
const editorial:Kind[]=['reports','social','tweets','translations','seo']
export const allowedKind=(r:Role,k:Kind)=>['owner','admin','reader'].includes(r)||((r==='editor'||r==='reviewer')&&editorial.includes(k))||(r==='recruiter'&&k==='jobs')||(r==='commercial'&&['campaigns','rates'].includes(k))||(r==='data_manager'&&k==='regions')||(r==='technician'&&['radio','settings'].includes(k))
export const canPublish=(r:Role,k:Kind)=>allowedKind(r,k)&&r!=='editor'&&r!=='reader'
export const canEdit=(r:Role,k:Kind)=>allowedKind(r,k)&&r!=='reader'
export const canInbox=(r:Role,k:InboxKind)=>r==='owner'||r==='admin'||(r==='recruiter'&&k==='application')||(r==='commercial'&&['production','advertising','donation'].includes(k))||(r==='technician'&&k==='radio_question')||(r==='data_manager'&&k==='download')
export const titleOf=(p:Payload)=>String(p.title||p.name||p.text||'Sans titre')
export function safeURL(v:string){return !v||/^https:\/\/[^\s"'<>]+$/i.test(v)||/^\/?assets\/[a-zA-Z0-9._/-]+$/.test(v)||/^#[a-zA-Z0-9/_-]+$/.test(v)}
export function safeImage(v:string){return !v||isMediaUrl(v)||(/^https:\/\/[^\s"'<>]+$/i.test(v)||/^\/?assets\/[a-zA-Z0-9._/-]+$/.test(v))}
export function validatePayload(kind:Kind, input:unknown):Payload {
 if(typeof input!=='object'||!input||Array.isArray(input))throw Error('Contenu invalide')
 const p=input as Payload, result:Payload={}
 for(const field of MODULES[kind].fields){
   const v=p[field.key]
   if(field.type==='number'){
     if(typeof v!=='number'||!Number.isFinite(v)||((kind!=='regions')&&(v<0||v>10000000)))throw Error(field.label+' : nombre invalide')
     if(kind==='regions'&&((field.key==='lat'&&(v<12||v>17))||(field.key==='lng'&&(v< -18||v> -11))))throw Error('Coordonnées hors du Sénégal')
     result[field.key]=v
   }else if(field.type==='paragraphs'){
     if(!Array.isArray(v)||!v.every(x=>typeof x==='string'&&x.length<=20000)||v.length>100||!v.some(x=>x.trim()))throw Error(field.label+' : au moins un paragraphe')
     result[field.key]=v.map(x=>x.trim()).filter(Boolean)
   }else if(field.type==='json'){
     if(!Array.isArray(v)||v.length>100)throw Error('Organisations : liste invalide')
     const ids=new Set<string>()
     result[field.key]=v.map(o=>{
       if(!o||typeof o!=='object'||typeof o.id!=='string'||!/^[a-z0-9-]{1,100}$/.test(o.id)||ids.has(o.id)||typeof o.name!=='string'||!o.name.trim()||!themes.includes(o.theme))throw Error('Organisation : identifiant, nom ou thème invalide')
       ids.add(o.id);const row:Payload={id:o.id,name:o.name.slice(0,200),theme:o.theme}
       for(const k of ['ongoing','done','prep']){if(!Number.isInteger(o[k])||o[k]<0||o[k]>1000000)throw Error('Nombre de projets invalide');row[k]=o[k]}
       for(const k of ['analysis','beneficiaries','impacts','challenges'])row[k]=String(o[k]??'').slice(0,4000)
       if(o.image){if(typeof o.image!=='string'||!safeImage(o.image))throw Error('Image d’organisation invalide');row.image=o.image}
       return row
     })
   }else{
     const s=typeof v==='string'?v.trim():'';
     if(field.required&&!s)throw Error(field.label+' est obligatoire')
     if(s.length>(field.type==='textarea'?20000:1000))throw Error(field.label+' est trop long')
     if(field.type==='image'&&!safeImage(s))throw Error(field.label+' : image non autorisée')
     if(field.type==='url'&&!safeURL(s))throw Error(field.label+' : URL non autorisée')
     if(field.type==='select'&&s&&!field.options?.includes(s))throw Error(field.label+' : option invalide')
     result[field.key]=s
   }
 }
 if(kind==='translations'&&(!Object.hasOwn(TRANSLATIONS,String(result.lang))||!Object.hasOwn(TRANSLATIONS[String(result.lang)],String(result.key))))throw Error('Ce libellé n’existe pas dans cette langue.')
 return result
}
export function slugify(value:string){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,85)||'fiche'}

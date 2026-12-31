// Protection des contenus pilotés depuis le CRM.
function mpEscape(value) { return String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function mpSafeUrl(value) { const v=String(value??''); return (/^https:\/\/[^\s"'<>]+$/i.test(v)||/^\/?assets\/[a-zA-Z0-9._/-]+$/.test(v)||/^#[a-zA-Z0-9/_-]+$/.test(v))?v:''; }
function mpImageUrl(value) { const v=String(value??'');return /^\/api\/media\/[a-f0-9-]{36}$/i.test(v)?v:mpSafeUrl(v); }
function mpImageAttr(value){return mpEscape(mpImageUrl(value));}
function mpOptionalImage(anchor,id,url,alt){if(!anchor)return;let img=document.getElementById(id);if(!img){img=document.createElement('img');img.id=id;img.className='mp-optional-image';img.loading='lazy';anchor.insertAdjacentElement('afterend',img);}const src=mpImageUrl(url);img.hidden=!src;if(src){img.src=src;img.alt=alt||'';}else img.removeAttribute('src');}
function mpAttr(value) { return mpEscape(mpSafeUrl(value)); }
let mpApplicationsEnabled=false;
let mpContactsEnabled=false;
const DEFAULT_REPORTS = [
  {
    id: 'mp-1',
    theme: 'Agriculture & Économie sociale',
    format: 'Audiovisuel',
    region: 'Casamance, Sénégal',
    readTime: '04:15 vidéo',
    image: 'assets/watermarked_img_732413173860198343.webp',
    videoUrl: '',
    title: 'Coopératives maraîchères et pompage solaire en Casamance',
    excerpt: 'Reportage audiovisuel sur les potentiels socio-économiques et l\'adaptation agricole.',
    body: ['En Casamance, plusieurs groupements de productrices mutualisent l\'irrigation solaire pour sécuriser les récoltes et dynamiser l\'économie sociale locale.']
  },
  {
    id: 'mp-2',
    theme: 'Santé',
    format: 'Écrit',
    region: 'Matam & Saint-Louis, Sénégal',
    readTime: '5 min',
    image: 'assets/watermarked_img_2092023143138876546.webp',
    videoUrl: '',
    title: 'Système sanitaire local : le rôle clé des relais communautaires',
    excerpt: 'Enquête écrite sur la santé maternelle, la démographie rurale et l\'accès aux soins primaires.',
    body: ['Dans les zones rurales du nord du Sénégal, les relais communautaires assurent la prévention et l\'orientation vers les postes de santé.']
  },
  {
    id: 'mp-3',
    theme: 'Éducation et Formation',
    format: 'Écrit',
    region: 'Tambacounda, Sénégal',
    readTime: '6 min',
    image: 'assets/watermarked_img_1768430805900277614.webp',
    videoUrl: '',
    title: 'Éducation et formation professionnelle des jeunes en milieu rural',
    excerpt: 'Reportage sur l\'insertion économique des jeunes et le maintien scolaire dans les régions de l\'Est.',
    body: ['Les centres de formation adaptés aux réalités agro-écologiques locales ouvrent de nouvelles perspectives d\'emploi.']
  },
  {
    id: 'mp-4',
    theme: 'Genre',
    format: 'Écrit',
    region: 'Kaolack & Fatick, Sénégal',
    readTime: '5 min',
    image: 'assets/watermarked_img_2092023143138876546.webp',
    videoUrl: '',
    title: 'Accès des femmes au foncier et leadership local',
    excerpt: 'Comment les médiations communales sécurisent l\'activité économique des femmes rurales.',
    body: ['En croisant données foncières et témoignages, ce dossier éclaire les progrès concrets de l\'équité territoriale.']
  },
  {
    id: 'mp-5',
    theme: 'Droits humains',
    format: 'Audiovisuel',
    region: 'Ziguinchor, Sénégal',
    readTime: '04:05 vidéo',
    image: 'assets/watermarked_img_9480269819384230893.webp',
    videoUrl: '',
    title: 'État civil et cliniques juridiques mobiles de proximité',
    excerpt: 'Reportage audiovisuel sur l\'accès aux actes de naissance et aux droits fondamentaux.',
    body: ['Les audiences foraines mobiles rapprochent l\'état civil et l\'assistance juridique des familles rurales.']
  },
  {
    id: 'mp-handicap',
    theme: 'Handicap',
    format: 'Écrit',
    region: 'Thiès & Dakar, Sénégal',
    readTime: '5 min',
    image: 'assets/watermarked_img_1768430805900277614.webp',
    videoUrl: '',
    title: 'Inclusion des personnes en situation de handicap dans la formation locale',
    excerpt: 'Enquête sur l\'accessibilité des centres de formation professionnelle et des services publics au Sénégal.',
    body: ['Des collectivités pilotes adaptent leurs infrastructures et programmes de formation pour garantir l\'autonomie professionnelle des personnes en situation de handicap.']
  },
  {
    id: 'mp-6',
    theme: 'Gouvernance locale',
    format: 'Écrit',
    region: 'Dakar & Thiès, Sénégal',
    readTime: '5 min',
    image: 'assets/watermarked_img_9480269819384230893.webp',
    videoUrl: '',
    title: 'Gouvernance locale et budgets participatifs communaux',
    excerpt: 'Analyse des mécanismes de transparence budgétaire et de participation citoyenne.',
    body: ['La restitution publique des budgets communaux renforce la confiance entre élus locaux et citoyens.']
  }
];

const DEFAULT_SOCIAL_POSTS = [
  {
    id: 'soc-1',
    type: 'TikTok',
    icon: 'video',
    title: 'TikTok Mediapopuli — Reportage terrain & développement local',
    url: 'https://www.facebook.com/share/v/1A2N9XRL4Q/',
    image: 'assets/watermarked_img_2092023143138876546.webp'
  },
  {
    id: 'soc-2',
    type: 'Facebook et Instagram',
    icon: 'facebook',
    title: 'Facebook & Instagram Mediapopuli — Production audiovisuelle',
    url: 'https://www.facebook.com/share/v/154Ss7Jhytk/',
    image: 'assets/watermarked_img_732413173860198343.webp'
  },
  {
    id: 'soc-3',
    type: 'Chaîne YouTube',
    icon: 'youtube',
    title: 'Chaîne YouTube Mediapopuli — Enquête de terrain au Sénégal',
    url: 'https://youtu.be/FoQDtAmiMmM?feature=shared',
    image: 'assets/watermarked_img_9480269819384230893.webp'
  }
];

const I18N = {
  fr: {
    dir: 'ltr',
    brand_sub: 'Développement local • Sénégal',
    nav_reports: 'Reportages', nav_data: 'Données Sénégal', nav_map: 'Cartographie', map_tag: '14 régions du Sénégal • Projets & Territoires', map_title: 'Cartographie des projets ONG, impacts & défis', map_sub: 'Cliquez sur une région pour consulter les organisations actives, les réalisations documentées et les défis locaux.', map_edit_btn: 'Modifier via Webmaster', map_region_lbl: 'Région sélectionnée', map_ngos_lbl: 'ONG & Programmes actifs', map_benef_lbl: 'Bénéficiaires du programme', map_impacts_lbl: 'Impacts & Réalisations', map_challenges_lbl: 'Défis locaux identifiés', map_case_lbl: 'Étude de cas • Bonne pratique', map_dl_db: 'Télécharger la base de données (CSV)', db_modal_title: 'Télécharger la base de données', db_modal_sub: 'Renseignez votre identité pour accéder au fichier CSV complet des 14 régions du Sénégal.', lbl_firstname: 'Prénom', lbl_lastname: 'Nom', lbl_email: 'E-mail', lbl_interest: 'Votre intérêt', db_btn_submit: 'Valider & Télécharger (CSV)', map_kpi_total: 'Projets recensés', map_kpi_ongoing: 'En cours', map_kpi_done: 'Déjà exécutés', map_cnt_total: 'Total', map_cnt_ongoing: 'En cours', map_cnt_done: 'Achevés', map_kpi_prep: 'En préparation', map_cnt_prep: 'Préparation', map_dl_pdf: 'Étude de cas (PDF)', map_updated_lbl: 'Mis à jour', map_orgs_lbl: 'Structures & thématiques dans la zone', status_all: 'Tous les statuts', status_ongoing: 'En cours', status_done: 'Achevés', status_prep: 'En préparation', db_interests_lbl: "Centres d'intérêt thématiques", map_note: 'Données de démonstration à confirmer avant publication.', nav_jobs: 'Emplois', nav_social: 'Actualités Réseaux', sec_jobs_tag: 'Opportunités • Sénégal', sec_jobs_title: "Offres d'emploi par thématique", sec_jobs_sub: 'Postes et missions en lien avec le développement local au Sénégal (exemples à titre indicatif).', job_apply_btn: 'Postuler', d_agri: 'Agriculture', d_water: "Accès à l'eau", d_handicap: 'Handicap & Droits humains', d_tourism: 'Tourisme & Culture', nav_prod: 'Commander',
    btn_donate_discreet: 'Soutenir', btn_webmaster: 'Webmaster',
    hero_badge: 'Sénégal • Territoires & Développement Local',
    hero_title: 'Reportages audiovisuels & écrits ancrés dans les réalités locales du Sénégal.',
    hero_vid_caption: 'Vidéo de présentation • Coulisses & projets réalisés', pil_core_t: 'Cœur de métier', pil_core_d: 'Reportages audiovisuels et écrits et collecte de données territoriales au Sénégal.', pil_miss_t: 'Mission', pil_miss_d: 'Éclairer le développement local en relayant la voix des communautés et des acteurs terrain.', pil_vis_t: 'Vision & Valeurs', pil_vis_d: 'Rigueur des données, indépendance éditoriale, inclusion et utilité publique.', pil_imp_t: 'Impact social', pil_imp_d: 'Des productions conçues comme outils de communication sociale pour la décision et le plaidoyer.', t_water: "Accès à l'eau", t_conflict: 'Conflits & post-conflit', hero_cta_prod: 'Commander un reportage', hero_cta_reports: 'Explorer les reportages',
    stat_regions: 'Régions du Sénégal', stat_themes: 'Thématiques ONG', stat_formats: 'Formats terrain',
    ad_badge: 'Campagne Partenaire', ad_learn: 'Visiter', ad_book: 'Promouvoir', ad_modal_title: 'Diffuser une campagne publicitaire',
    sec_reports_tag: 'Contenus écrits & audiovisuels', sec_reports_title: 'Reportages sur le développement local',
    fmt_all: 'Tous', fmt_written: 'Écrit', fmt_av: 'Audiovisuel',
    filter_all: 'Toutes', t_genre: 'Genre', t_agri: 'Agriculture & Économie sociale', t_health: 'Santé', t_edu: 'Éducation et Formation', t_rights: 'Droits humains', t_handicap: 'Handicap', t_gov: 'Gouvernance locale', ad_contact_cta: 'Contactez notre service commercial : redactionmediapopuli@gmail.com',
    sec_data_tag: 'Base éditoriale • Sénégal', sec_data_title: 'Axes de données pris en compte dans nos enquêtes',
    d_socio: 'Potentiels socio-économiques', d_env: 'Défis environnementaux', d_edu: 'Éducation & Formation', d_health: 'Système sanitaire', d_demo: 'Démographie', d_gov: 'Agriculture & Gouvernance',
    sec_social_title: 'Actualités Réseaux Sociaux',
    sec_prod_title: 'Commander une production de reportage',
    sec_prod_desc: 'Commandez des reportages audiovisuels ou écrits documentés sur vos thématiques d\'intervention au Sénégal.',
    btn_submit_brief: 'Demander une proposition',
    mob_social: 'Réseaux', tw_feed_title: 'Twitter • 3 derniers tweets',
    radio_live: 'RADIO', radio_title: 'Radio Communautaire', radio_popup_head: 'Radio Communautaire • Mediapopuli',
    radio_prog_label: 'Émissions', radio_listen: 'Écouter', radio_pause: 'Pause', radio_send: 'Envoyer', radio_q_ph: 'Poser une question à l\'antenne...',
    don_modal_title: 'Soutenir Mediapopuli', don_modal_sub: 'Contribution libre et confidentielle en faveur du journalisme local.', don_confirm: 'Vérifier ma contribution'
  },
  en: {
    dir: 'ltr',
    brand_sub: 'Local development • Senegal',
    nav_reports: 'Reports', nav_data: 'Senegal Data', nav_map: 'Mapping', map_tag: '14 regions of Senegal • Projects & Territories', map_title: 'NGO projects map, impacts & challenges', map_sub: 'Click a region to explore active organizations, documented achievements, and local challenges.', map_edit_btn: 'Edit in Webmaster', map_region_lbl: 'Selected region', map_ngos_lbl: 'Active NGOs & Programs', map_benef_lbl: 'Program beneficiaries', map_impacts_lbl: 'Impacts & Achievements', map_challenges_lbl: 'Identified local challenges', map_case_lbl: 'Case study • Best practice', map_dl_db: 'Download database (CSV)', db_modal_title: 'Download the database', db_modal_sub: 'Enter your details to download the full CSV dataset for Senegal\'s 14 regions.', lbl_firstname: 'First name', lbl_lastname: 'Last name', lbl_email: 'Email', lbl_interest: 'Your interest', db_btn_submit: 'Submit & Download (CSV)', map_kpi_total: 'Projects tracked', map_kpi_ongoing: 'Ongoing', map_kpi_done: 'Completed', map_cnt_total: 'Total', map_cnt_ongoing: 'Ongoing', map_cnt_done: 'Completed', map_kpi_prep: 'In preparation', map_cnt_prep: 'Prep', map_dl_pdf: 'Case Study (PDF)', map_updated_lbl: 'Updated', map_orgs_lbl: 'Organizations & themes in this zone', status_all: 'All statuses', status_ongoing: 'Ongoing', status_done: 'Completed', status_prep: 'In preparation', db_interests_lbl: 'Thematic interests', map_note: 'Demonstration data to be verified before publication.', nav_jobs: 'Jobs', nav_social: 'Social News', sec_jobs_tag: 'Opportunities • Senegal', sec_jobs_title: 'Job openings by theme', sec_jobs_sub: 'Roles aligned with local development in Senegal (illustrative examples).', job_apply_btn: 'Apply', d_agri: 'Agriculture', d_water: 'Water access', d_handicap: 'Disability & Human Rights', d_tourism: 'Tourism & Culture', nav_prod: 'Commission',
    btn_donate_discreet: 'Support', btn_webmaster: 'Webmaster',
    hero_badge: 'Senegal • Territories & Local Development',
    hero_title: 'Audiovisual & written reporting rooted in Senegal\'s local realities.',
    hero_vid_caption: 'Intro video • Behind the scenes & projects', pil_core_t: 'Core business', pil_core_d: 'Audiovisual & written reporting and local field data collection in Senegal.', pil_miss_t: 'Mission', pil_miss_d: 'Illuminate local development by amplifying community and field voices.', pil_vis_t: 'Vision & Values', pil_vis_d: 'Data rigor, editorial independence, inclusion, and public interest.', pil_imp_t: 'Social impact', pil_imp_d: 'Productions built as social communication tools for decisions and advocacy.', t_water: 'Water access', t_conflict: 'Conflict & post-conflict', hero_cta_prod: 'Commission a report', hero_cta_reports: 'Explore reports',
    stat_regions: 'Senegal regions', stat_themes: 'NGO themes', stat_formats: 'Field formats',
    ad_badge: 'Partner Campaign', ad_learn: 'Visit', ad_book: 'Promote', ad_modal_title: 'Book an ad campaign',
    sec_reports_tag: 'Written & audiovisual content', sec_reports_title: 'Local development reports',
    fmt_all: 'All', fmt_written: 'Written', fmt_av: 'Audiovisual',
    filter_all: 'All', t_genre: 'Gender', t_agri: 'Agriculture & Social Economy', t_health: 'Health', t_edu: 'Education & Training', t_rights: 'Human Rights', t_handicap: 'Disability', t_gov: 'Local Governance', ad_contact_cta: 'Contact our sales team: redactionmediapopuli@gmail.com',
    sec_data_tag: 'Editorial base • Senegal', sec_data_title: 'Data dimensions integrated into our reporting',
    d_socio: 'Socio-economic potential', d_env: 'Environmental challenges', d_edu: 'Education & Training', d_health: 'Health system', d_demo: 'Demographics', d_gov: 'Agriculture & Governance',
    sec_social_title: 'Social Media News',
    sec_prod_title: 'Commission a report production',
    sec_prod_desc: 'Order documented audiovisual or written reports on your intervention themes across Senegal.',
    btn_submit_brief: 'Request a proposal',
    mob_social: 'Social', tw_feed_title: 'Twitter • Latest 3 tweets',
    radio_live: 'RADIO', radio_title: 'Community Radio', radio_popup_head: 'Community Radio • Mediapopuli',
    radio_prog_label: 'Programmes', radio_listen: 'Listen', radio_pause: 'Pause', radio_send: 'Send', radio_q_ph: 'Ask a question on air...',
    don_modal_title: 'Support Mediapopuli', don_modal_sub: 'Discreet, confidential contribution for local journalism.', don_confirm: 'Confirm contribution'
  },
  ar: {
    dir: 'rtl',
    brand_sub: 'التنمية المحلية • السنغال',
    nav_reports: 'التقارير', nav_data: 'بيانات السنغال', nav_map: 'الخريطة', map_tag: '14 إقليماً في السنغال • المشاريع والأقاليم', map_title: 'خريطة مشاريع المنظمات والنتائج والتحديات', map_sub: 'انقر على أي إقليم للاطلاع على المنظمات النشطة والإنجازات والتحديات المحلية.', map_edit_btn: 'تعديل عبر المشرف', map_region_lbl: 'الإقليم المختار', map_ngos_lbl: 'المنظمات والبرامج النشطة', map_benef_lbl: 'المستفيدون من البرنامج', map_impacts_lbl: 'الأثر والإنجازات', map_challenges_lbl: 'التحديات المحلية', map_case_lbl: 'دراسة حالة • ممارسة فضلى', map_dl_db: 'تحميل قاعدة البيانات (CSV)', db_modal_title: 'تحميل قاعدة البيانات', db_modal_sub: 'أدخل بياناتك لتحميل ملف CSV الكامل للأقاليم الـ14 في السنغال.', lbl_firstname: 'الاسم الأول', lbl_lastname: 'اللقب', lbl_email: 'البريد الإلكتروني', lbl_interest: 'مجال اهتمامك', db_btn_submit: 'تأكيد وتحميل (CSV)', map_kpi_total: 'إجمالي المشاريع', map_kpi_ongoing: 'قيد التنفيذ', map_kpi_done: 'منفذة', map_cnt_total: 'المجموع', map_cnt_ongoing: 'جاري', map_cnt_done: 'مكتملة', map_kpi_prep: 'قيد التحضير', map_cnt_prep: 'تحضير', map_dl_pdf: 'دراسة حالة (PDF)', map_updated_lbl: 'آخر تحديث', map_orgs_lbl: 'المنظمات والمحاور في الإقليم', status_all: 'جميع الحالات', status_ongoing: 'قيد التنفيذ', status_done: 'مكتملة', status_prep: 'قيد التحضير', db_interests_lbl: 'مجالات الاهتمام', map_note: 'أعداد المشاريع الإقليمية قابلة للتعديل مباشرة عبر المشرف لتحديث الأرقام الفعلية لكل إقليم.', nav_jobs: 'الوظائف', nav_social: 'أخبار الشبكات', sec_jobs_tag: 'فرص • السنغال', sec_jobs_title: 'عروض العمل حسب المحاور', sec_jobs_sub: 'فرص عمل مرتبطة بالتنمية المحلية في السنغال (قابلة للتعديل عبر المشرف).', job_apply_btn: 'تقديم', d_agri: 'الزراعة', d_water: 'الوصول إلى المياه', d_handicap: 'الإعاقة وحقوق الإنسان', d_tourism: 'السياحة والثقافة', nav_prod: 'اطلب تقريراً',
    btn_donate_discreet: 'دعم', btn_webmaster: 'المشرف',
    hero_badge: 'السنغال • الأقاليم والتنمية المحلية',
    hero_title: 'تقارير سمعية بصرية ومكتوبة متجذرة في الواقع المحلي للسنغال.',
    hero_vid_caption: 'فيديو تعريفي • كواليس ومشاريع ميدانية', pil_core_t: 'جوهر العمل', pil_core_d: 'تقارير سمعية بصرية ومكتوبة وجمع بيانات محلية في السنغال.', pil_miss_t: 'الرسالة', pil_miss_d: 'إبراز التنمية المحلية عبر إيصال صوت المجتمعات والفاعلين الميدانيين.', pil_vis_t: 'الرؤية والقيم', pil_vis_d: 'دقة البيانات والاستقلالية التحريرية والشمول والمنفعة العامة.', pil_imp_t: 'الأثر الاجتماعي', pil_imp_d: 'إنتاجات إعلامية كأدوات تواصل اجتماعي لدعم القرار والمناصرة.', t_water: 'الوصول إلى المياه', t_conflict: 'النزاعات وما بعد النزاع', hero_cta_prod: 'اطلب إنتاج تقرير', hero_cta_reports: 'تصفح التقارير',
    stat_regions: 'أقاليم السنغال', stat_themes: 'محاور المنظمات', stat_formats: 'محتوى مكتوب ومرئي',
    ad_badge: 'حملة شريك', ad_learn: 'زيارة', ad_book: 'ترويج', ad_modal_title: 'حجز مساحة إعلانية',
    sec_reports_tag: 'محتوى مكتوب وسمعي بصري', sec_reports_title: 'تقارير التنمية المحلية',
    fmt_all: 'الكل', fmt_written: 'مكتوب', fmt_av: 'سمعي بصري',
    filter_all: 'الكل', t_genre: 'النوع الاجتماعي', t_agri: 'الزراعة والاقتصاد الاجتماعي', t_health: 'الصحة', t_edu: 'التعليم والتكوين', t_rights: 'حقوق الإنسان', t_handicap: 'الإعاقة', t_gov: 'الحوكمة المحلية', ad_contact_cta: 'اتصل بالقسم التجاري: redactionmediapopuli@gmail.com',
    sec_data_tag: 'قاعدة التحرير • السنغال', sec_data_title: 'محاور البيانات المعتمدة في تحقيقاتنا',
    d_socio: 'الإمكانات الاجتماعية والاقتصادية', d_env: 'التحديات البيئية', d_edu: 'التعليم والتكوين', d_health: 'النظام الصحي', d_demo: 'الديموغرافيا', d_gov: 'الزراعة والحوكمة',
    sec_social_title: 'أخبار الشبكات الاجتماعية',
    sec_prod_title: 'اطلب إنتاج تقرير ميداني',
    sec_prod_desc: 'اطلب تقارير سمعية بصرية أو مكتوبة موثقة حول محاور عملكم في السنغال.',
    btn_submit_brief: 'اطلب عرضاً',
    mob_social: 'الشبكات', tw_feed_title: 'تويتر • آخر 3 تغريدات',
    radio_live: 'إذاعة', radio_title: 'الإذاعة المجتمعية', radio_popup_head: 'الإذاعة المجتمعية • Mediapopuli',
    radio_prog_label: 'البرامج', radio_listen: 'استمع', radio_pause: 'إيقاف', radio_send: 'إرسال', radio_q_ph: 'اطرح سؤالاً على الهواء...',
    don_modal_title: 'ادعم Mediapopuli', don_modal_sub: 'مساهمة سرية لدعم الصحافة المحلية.', don_confirm: 'تأكيد المساهمة'
  },
  es: {
    dir: 'ltr',
    brand_sub: 'Desarrollo local • Senegal',
    nav_reports: 'Reportajes', nav_data: 'Datos Senegal', nav_map: 'Mapa', map_tag: '14 regiones de Senegal • Proyectos y Territorios', map_title: 'Mapa de proyectos de ONG, impactos y desafíos', map_sub: 'Haz clic en una región para consultar las organizaciones activas, los logros y los desafíos locales.', map_edit_btn: 'Editar en Webmaster', map_region_lbl: 'Región seleccionada', map_ngos_lbl: 'ONG y Programas activos', map_benef_lbl: 'Beneficiarios del programa', map_impacts_lbl: 'Impactos y Logros', map_challenges_lbl: 'Desafíos locales identificados', map_case_lbl: 'Estudio de caso • Buena práctica', map_dl_db: 'Descargar base de datos (CSV)', db_modal_title: 'Descargar la base de datos', db_modal_sub: 'Ingresa tus datos para descargar el archivo CSV completo de las 14 regiones de Senegal.', lbl_firstname: 'Nombre', lbl_lastname: 'Apellido', lbl_email: 'Correo electrónico', lbl_interest: 'Tu interés', db_btn_submit: 'Confirmar y Descargar (CSV)', map_kpi_total: 'Proyectos registrados', map_kpi_ongoing: 'En curso', map_kpi_done: 'Ejecutados', map_cnt_total: 'Total', map_cnt_ongoing: 'En curso', map_cnt_done: 'Finalizados', map_kpi_prep: 'En preparación', map_cnt_prep: 'Preparación', map_dl_pdf: 'Estudio de caso (PDF)', map_updated_lbl: 'Actualizado', map_orgs_lbl: 'Organizaciones y temáticas en la zona', status_all: 'Todos los estados', status_ongoing: 'En curso', status_done: 'Finalizados', status_prep: 'En preparación', db_interests_lbl: 'Centros de interés temáticos', map_note: 'Las cifras regionales son referencias editables (ej. 249 proyectos PNDL Pdc en Casamance); el webmaster puede actualizar los datos exactos.', nav_jobs: 'Empleos', nav_social: 'Redes Sociales', sec_jobs_tag: 'Oportunidades • Senegal', sec_jobs_title: 'Ofertas de empleo por temática', sec_jobs_sub: 'Puestos vinculados al desarrollo local en Senegal (plantillas editables en Webmaster Studio).', job_apply_btn: 'Postular', d_agri: 'Agricultura', d_water: 'Acceso al agua', d_handicap: 'Discapacidad y Derechos Humanos', d_tourism: 'Turismo y Cultura', nav_prod: 'Encargar',
    btn_donate_discreet: 'Apoyar', btn_webmaster: 'Webmaster',
    hero_badge: 'Senegal • Territorios y Desarrollo Local',
    hero_title: 'Reportajes audiovisuales y escritos arraigados en la realidad local de Senegal.',
    hero_vid_caption: 'Video de presentación • Detrás de cámaras y proyectos', pil_core_t: 'Actividad principal', pil_core_d: 'Reportajes audiovisuales y escritos y datos locales en Senegal.', pil_miss_t: 'Misión', pil_miss_d: 'Iluminar el desarrollo local dando voz a las comunidades.', pil_vis_t: 'Visión y Valores', pil_vis_d: 'Rigor de datos, independencia editorial, inclusión y utilidad pública.', pil_imp_t: 'Impacto social', pil_imp_d: 'Producciones concebidas como herramientas de comunicación social.', t_water: 'Acceso al agua', t_conflict: 'Conflictos y posconflicto', hero_cta_prod: 'Encargar reportaje', hero_cta_reports: 'Explorar reportajes',
    stat_regions: 'Regiones de Senegal', stat_themes: 'Temáticas ONG', stat_formats: 'Escrito y AV',
    ad_badge: 'Campaña Asociada', ad_learn: 'Visitar', ad_book: 'Promover', ad_modal_title: 'Contratar espacio publicitario',
    sec_reports_tag: 'Contenido escrito y audiovisual', sec_reports_title: 'Reportajes de desarrollo local',
    fmt_all: 'Todos', fmt_written: 'Escrito', fmt_av: 'Audiovisual',
    filter_all: 'Todas', t_genre: 'Género', t_agri: 'Agricultura y Economía social', t_health: 'Salud', t_edu: 'Educación y Formación', t_rights: 'Derechos humanos', t_handicap: 'Discapacidad', t_gov: 'Gobernanza local', ad_contact_cta: 'Contacte nuestro servicio comercial: redactionmediapopuli@gmail.com',
    sec_data_tag: 'Base editorial • Senegal', sec_data_title: 'Ejes de datos integrados en nuestras investigaciones',
    d_socio: 'Potenciales socioeconómicos', d_env: 'Desafíos ambientales', d_edu: 'Educación y Formación', d_health: 'Sistema sanitario', d_demo: 'Demografía', d_gov: 'Agricultura y Gobernanza',
    sec_social_title: 'Noticias en Redes Sociales',
    sec_prod_title: 'Encargar producción de reportaje',
    sec_prod_desc: 'Encarga reportajes audiovisuales o escritos documentados sobre tus temáticas en Senegal.',
    btn_submit_brief: 'Solicitar propuesta',
    mob_social: 'Redes', tw_feed_title: 'Twitter • Últimos 3 tuits',
    radio_live: 'RADIO', radio_title: 'Radio Comunitaria', radio_popup_head: 'Radio Comunitaria • Mediapopuli',
    radio_prog_label: 'Programas', radio_listen: 'Escuchar', radio_pause: 'Pausa', radio_send: 'Enviar', radio_q_ph: 'Haz una pregunta al aire...',
    don_modal_title: 'Apoyar a Mediapopuli', don_modal_sub: 'Contribución discreta y confidencial para el periodismo local.', don_confirm: 'Confirmar contribución'
  }
};

I18N.fr.nav_admin = 'Administration';
Object.assign(I18N.fr, {hero_desc: "Mediapopuli produit des contenus éditoriaux pour les institutions de développement international, les ONG et les organismes étatiques, en intégrant les données socio-économiques, environnementales, sanitaires, éducatives, démographiques, agricoles et de politique & gouvernance locale."});
I18N.en.nav_admin = 'Administration';
Object.assign(I18N.en, {hero_desc: "Mediapopuli produces editorial content for international development institutions, NGOs and government bodies, integrating socioeconomic, environmental, health, education, demographic, agricultural, policy and local governance data."});
I18N.ar.nav_admin = 'الإدارة';
Object.assign(I18N.ar, {hero_desc: "تنتج ميديا بوبولي محتوى تحريرياً لمؤسسات التنمية الدولية والمنظمات غير الحكومية والهيئات الحكومية، مع دمج البيانات الاجتماعية والاقتصادية والبيئية والصحية والتعليمية والديموغرافية والزراعية وبيانات السياسات والحوكمة المحلية."});
I18N.es.nav_admin = 'Administración';
Object.assign(I18N.es, {hero_desc: "Mediapopuli produce contenidos editoriales para instituciones de desarrollo internacional, ONG y organismos estatales, integrando datos socioeconómicos, ambientales, sanitarios, educativos, demográficos, agrícolas, de políticas y de gobernanza local."});
Object.assign(I18N.fr, {"job_cv_choose": "Choisir un fichier", "detail_home": "Accueil", "detail_video_missing": "La vidéo de ce reportage n'est pas encore disponible.", "detail_back_reports": "Tous les reportages", "detail_missing": "Cette page n'est pas disponible.", "job_apply_title": "Candidature", "job_summary": "L'offre d'emploi", "job_location": "Lieu", "job_contract": "Type de contrat", "job_sector": "Thématique", "job_deadline": "Échéance", "job_original": "Voir l’annonce originale", "job_back": "Toutes les offres", "job_form_title": "Votre candidature", "job_required": "Les champs marqués d'un * sont obligatoires.", "job_phone": "Téléphone", "job_region": "Ville / Région de résidence", "job_profile": "Profil / domaine professionnel", "job_message": "Motivations / message", "job_cv": "Curriculum vitae (CV)", "job_optional": "facultatif", "job_cv_help": "Formats PDF, DOC et DOCX. 10 Mo maximum.", "job_cv_remove": "Retirer", "job_cancel": "Annuler", "job_send": "Envoyer ma candidature", "job_cv_type": "Format non accepté. Choisissez un fichier PDF, DOC ou DOCX.", "job_cv_size": "Ce fichier dépasse 10 Mo. Sélectionnez un fichier plus léger.", "job_cv_empty": "Le fichier est vide.", "job_demo_ok": "Formulaire vérifié en mode maquette : aucune candidature, donnée ou pièce jointe n'a été envoyée."});
Object.assign(I18N.en, {"job_cv_choose": "Choose a file", "detail_home": "Home", "detail_video_missing": "The video for this report is not yet available.", "detail_back_reports": "All reports", "detail_missing": "This page is not available.", "job_apply_title": "Application", "job_summary": "Job opportunity", "job_location": "Location", "job_contract": "Contract type", "job_sector": "Topic", "job_deadline": "Deadline", "job_original": "View original listing", "job_back": "All vacancies", "job_form_title": "Your application", "job_required": "Fields marked * are required.", "job_phone": "Phone", "job_region": "City / region of residence", "job_profile": "Professional profile / field", "job_message": "Motivation / message", "job_cv": "CV / résumé", "job_optional": "optional", "job_cv_help": "PDF, DOC and DOCX formats. Maximum 10 MB.", "job_cv_remove": "Remove", "job_cancel": "Cancel", "job_send": "Submit my application", "job_cv_type": "Unsupported type. Choose a PDF, DOC or DOCX file.", "job_cv_size": "This file exceeds 10 MB. Choose a smaller file.", "job_cv_empty": "The file is empty.", "job_demo_ok": "Preview form validated: no application, information or attachment was sent."});
Object.assign(I18N.ar, {"job_cv_choose": "اختر ملفاً", "detail_home": "الرئيسية", "detail_video_missing": "فيديو هذا التقرير غير متاح بعد.", "detail_back_reports": "جميع التقارير", "detail_missing": "هذه الصفحة غير متاحة.", "job_apply_title": "طلب التوظيف", "job_summary": "عرض العمل", "job_location": "الموقع", "job_contract": "نوع العقد", "job_sector": "المجال", "job_deadline": "الموعد النهائي", "job_original": "عرض الإعلان الأصلي", "job_back": "جميع الوظائف", "job_form_title": "طلب التوظيف الخاص بك", "job_required": "الحقول المميزة بعلامة * إلزامية.", "job_phone": "الهاتف", "job_region": "المدينة / منطقة الإقامة", "job_profile": "الملف / المجال المهني", "job_message": "الدوافع / رسالة", "job_cv": "السيرة الذاتية", "job_optional": "اختياري", "job_cv_help": "PDF أو DOC أو DOCX، بحد أقصى 10 ميغابايت.", "job_cv_remove": "إزالة", "job_cancel": "إلغاء", "job_send": "إرسال طلب التوظيف", "job_cv_type": "نوع ملف غير مدعوم. اختر PDF أو DOC أو DOCX.", "job_cv_size": "يتجاوز الملف 10 ميغابايت. اختر ملفاً أصغر.", "job_cv_empty": "الملف فارغ.", "job_demo_ok": "تم التحقق من النموذج التجريبي: لم يتم إرسال أي بيانات أو مرفقات."});
Object.assign(I18N.es, {"job_cv_choose": "Elegir un archivo", "detail_home": "Inicio", "detail_video_missing": "El vídeo de este reportaje todavía no está disponible.", "detail_back_reports": "Todos los reportajes", "detail_missing": "Esta página no está disponible.", "job_apply_title": "Candidatura", "job_summary": "Oferta de empleo", "job_location": "Ubicación", "job_contract": "Tipo de contrato", "job_sector": "Temática", "job_deadline": "Fecha límite", "job_original": "Ver la oferta original", "job_back": "Todas las ofertas", "job_form_title": "Tu candidatura", "job_required": "Los campos con * son obligatorios.", "job_phone": "Teléfono", "job_region": "Ciudad / región de residencia", "job_profile": "Perfil / ámbito profesional", "job_message": "Motivación / mensaje", "job_cv": "Currículum (CV)", "job_optional": "opcional", "job_cv_help": "Formatos PDF, DOC y DOCX. Máximo 10 MB.", "job_cv_remove": "Quitar", "job_cancel": "Cancelar", "job_send": "Enviar mi candidatura", "job_cv_type": "Formato no admitido. Elige PDF, DOC o DOCX.", "job_cv_size": "El archivo supera los 10 MB. Elige uno más pequeño.", "job_cv_empty": "El archivo está vacío.", "job_demo_ok": "Formulario validado en la vista previa: no se ha enviado ninguna candidatura, dato ni archivo adjunto."});
const state = {
  lang: 'fr',
  themeFilter: 'all',
  formatFilter: 'all',
  searchQuery: '',
  reportsPage: 1,
  reportsPageSize: window.matchMedia('(min-width: 1024px)').matches ? 6 : window.matchMedia('(min-width: 640px)').matches ? 4 : 2,
  reports: [...DEFAULT_REPORTS],
  socialPosts: [...DEFAULT_SOCIAL_POSTS],
  radioPrograms: [
    { title: 'Sénégal — Voix du Développement Local', audioUrl: '' },
    { title: 'Casamance — Agriculture & Économie Sociale', audioUrl: '' },
    { title: 'Santé, Éducation & Gouvernance Locale', audioUrl: '' }
  ],
  adCampaigns: [
    {
      org: 'Programme Agroécologie & Femmes Rurales',
      title: 'Résilience climatique et économie sociale dans les territoires du Sénégal',
      url: '#production',
      image: 'assets/watermarked_img_732413173860198343.webp'
    },
    {
      org: 'Initiative Éducation & Formation',
      title: 'Insertion des jeunes et maintien scolaire dans les régions du Sénégal',
      url: '#reportages',
      image: 'assets/watermarked_img_1768430805900277614.webp'
    }
  ],
  adIdx: 0,
  donAmount: 15000
};

function formatNumber(n) {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function showToast(msg) {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'pointer-events-auto px-4 py-3 rounded-xl bg-un-900 text-white border border-un-700 shadow-lg text-sm font-medium flex items-center gap-2';
  el.innerHTML = `<i data-lucide="info" class="w-4 h-4 text-un-200 shrink-0"></i><span></span>`;
  el.querySelector("span").textContent = msg;
  container.appendChild(el);
  if (window.lucide) lucide.createIcons();
  setTimeout(() => el.remove(), 5500);
}

function applyLanguage(lang) {
  state.lang = lang;
  const dict = I18N[lang] || I18N.fr;
  document.documentElement.lang = lang;
  document.documentElement.dir = dict.dir;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    if (dict[k]) el.textContent = dict[k];
  });
  document.querySelectorAll('[data-preview-note]').forEach(el => el.textContent = mpText(el.dataset.previewNote));
  document.getElementById('report-search').placeholder = mpText('search');
  const rq = document.getElementById('radio-question-input');
  if (rq && dict.radio_q_ph) rq.placeholder = dict.radio_q_ph;
  document.querySelectorAll('.lang-btn').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.lang===lang));
    b.className = b.dataset.lang === lang
      ? 'lang-btn px-2 py-1 rounded-md bg-un-500 text-white transition-colors'
      : 'lang-btn px-2 py-1 rounded-md text-slate-600 hover:text-un-900 transition-colors';
  });
  renderReports();
  renderJobs();
  document.dispatchEvent(new Event("mp-language-change"));
}

document.querySelectorAll('.lang-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    applyLanguage(btn.dataset.lang);
    try { localStorage.setItem('mp-language', btn.dataset.lang); } catch {}
    showToast({ fr: 'Français', en: 'English', ar: 'العربية', es: 'Español' }[btn.dataset.lang]);
  });
});

// Ad Banner
function renderAdBanner() {
  const item = state.adCampaigns[state.adIdx];
  document.getElementById('banniere').classList.toggle('hidden',!item);
  if (!item) return;
  document.getElementById('ad-org').textContent = item.org;
  document.getElementById('ad-title').textContent = item.title;
  document.getElementById('ad-img').src = mpImageUrl(item.image);
  const link = document.getElementById('ad-cta-link');
  link.href = mpSafeUrl(item.url)||'#production';
  if (item.url.startsWith('http')) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
  else { link.removeAttribute('target'); }

  document.getElementById('ad-dots').innerHTML = state.adCampaigns.map((_, i) => `
    <button type="button" data-ad-i="${i}" aria-label="Campagne ${i+1}" class="ad-dot h-1.5 rounded-full transition-all ${i === state.adIdx ? 'w-6 bg-white' : 'w-2 bg-white/40'}"></button>
  `).join('');
  document.querySelectorAll('.ad-dot').forEach(b => b.addEventListener('click', () => {
    state.adIdx = Number(b.dataset.adI);
    renderAdBanner();
  }));
}

setInterval(() => {
  if(!state.adCampaigns.length)return;
  state.adIdx = (state.adIdx + 1) % state.adCampaigns.length;
  renderAdBanner();
}, 6000);

document.getElementById('open-ad-modal-btn').addEventListener('click', () => {
  document.getElementById('ad-modal').classList.remove('hidden');
});
document.getElementById('close-ad-modal').addEventListener('click', () => {
  document.getElementById('ad-modal').classList.add('hidden');
});
document.getElementById('ad-booking-form').addEventListener('submit', previewSubmit);

// Reports
const REPORTS_PAGE_I18N = {
  fr: { navigation:'Pages de reportages', previous:'Précédent', next:'Suivant', page:'Page', range:(a,b,n)=>`Reportages ${a}–${b} sur ${n}` },
  en: { navigation:'Report pages', previous:'Previous', next:'Next', page:'Page', range:(a,b,n)=>`Reports ${a}–${b} of ${n}` },
  ar: { navigation:'صفحات التقارير', previous:'السابق', next:'التالي', page:'صفحة', range:(a,b,n)=>`التقارير ${a}–${b} من ${n}` },
  es: { navigation:'Páginas de reportajes', previous:'Anterior', next:'Siguiente', page:'Página', range:(a,b,n)=>`Reportajes ${a}–${b} de ${n}` }
};

function renderReportsPagination(total) {
  const nav = document.getElementById('reports-pagination');
  const buttons = document.getElementById('reports-page-buttons');
  const range = document.getElementById('reports-range');
  const pages = Math.ceil(total / state.reportsPageSize);
  const current = state.reportsPage;
  const t = REPORTS_PAGE_I18N[state.lang] || REPORTS_PAGE_I18N.fr;
  nav.setAttribute('aria-label', t.navigation);
  nav.classList.toggle('hidden', pages <= 1);
  buttons.replaceChildren();
  range.textContent = total ? t.range((current-1)*state.reportsPageSize+1, Math.min(current*state.reportsPageSize,total), total) : '';
  if (pages <= 1) return;

  const changePage = (page) => {
    if (page === current || page < 1 || page > pages) return;
    state.reportsPage = page;
    renderReports();
    const section = document.getElementById('reportages');
    const heading = section.querySelector('h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    }
    section.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  };
  function addButton(page,label,options={}) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mp-page-btn' + (options.arrow ? ' mp-page-arrow' : '') + (options.active ? ' mp-page-active' : '');
    button.disabled = !!options.disabled;
    button.setAttribute('aria-label',options.ariaLabel || label);
    button.setAttribute('aria-controls','reports-grid');
    if (options.active) button.setAttribute('aria-current','page');
    button.dataset.reportsPage = page;
    if (options.arrow === 'previous' || options.arrow === 'next') {
      const icon = document.createElement('i');
      icon.dataset.lucide = options.arrow === 'previous' ? 'chevron-left' : 'chevron-right';
      icon.setAttribute('aria-hidden','true');
      icon.className = 'mp-page-chevron';
      const span = document.createElement('span');
      span.className = 'mp-page-arrow-label';
      span.textContent = label;
      if (options.arrow === 'previous') button.append(icon,span);
      else button.append(span,icon);
    } else {
      button.textContent = label;
    }
    button.addEventListener('click',()=>changePage(page));
    buttons.appendChild(button);
  }
  addButton(current-1,t.previous,{arrow:'previous',disabled:current===1});
  // For a long catalogue, keep the page links compact and always show first/last.
  const displayed = pages <= 7 ? Array.from({length:pages},(_,i)=>i+1) : [...new Set([1,pages,current-1,current,current+1].filter(p=>p>=1&&p<=pages))].sort((a,b)=>a-b);
  let last = 0;
  displayed.forEach(page=>{
    if (last && page-last>1) {
      const dots = document.createElement('span');
      dots.className='mp-page-dots'; dots.textContent='…'; dots.setAttribute('aria-hidden','true');
      buttons.appendChild(dots);
    }
    addButton(page,String(page),{ariaLabel:`${t.page} ${page}`,active:current===page});
    last=page;
  });
  addButton(current+1,t.next,{arrow:'next',disabled:current===pages});
  if (window.lucide) lucide.createIcons();
}

function renderReports() {
  const grid = document.getElementById('reports-grid');
  const empty = document.getElementById('reports-empty');
  const normalize = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const q = normalize(state.searchQuery.trim());

  const list = state.reports.filter(r => {
    const mTheme = state.themeFilter === 'all' || r.theme === state.themeFilter;
    const mFmt = state.formatFilter === 'all' || r.format === state.formatFilter;
    const mQ = !q || normalize(r.title).includes(q) || normalize(r.region).includes(q) || normalize(r.theme).includes(q);
    return mTheme && mFmt && mQ;
  });

  if (!list.length) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    state.reportsPage = 1;
    renderReportsPagination(0);
    return;
  }
  empty.classList.add('hidden');
  const pageCount = Math.ceil(list.length/state.reportsPageSize);
  state.reportsPage = Math.max(1,Math.min(state.reportsPage,pageCount));
  const start = (state.reportsPage-1)*state.reportsPageSize;
  const visibleReports = list.slice(start,start+state.reportsPageSize);

  grid.innerHTML = visibleReports.map(r => {
    const isAV = r.format === 'Audiovisuel';
    return `
      <article class="bg-white rounded-2xl border border-un-100 overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow">
        <div>
          <div class="relative">
            <img src="${mpImageAttr(r.image)}" alt="${mpEscape(r.title)}" loading="lazy" decoding="async" class="w-full h-44 object-cover" />
            <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-un-900 text-[11px] font-semibold shadow-sm">${mpEscape(r.theme)}</span>
            <span class="absolute bottom-3 left-3 px-2.5 py-1 rounded-full ${isAV ? 'bg-un-500 text-white' : 'bg-un-900/85 text-white'} text-[11px] font-semibold flex items-center gap-1">
              <i data-lucide="${isAV ? 'video' : 'file-text'}" class="w-3 h-3"></i>${mpEscape(r.format)}
            </span>
          </div>
          <div class="p-5 space-y-2">
            <div class="text-xs text-slate-500">${mpEscape(r.region)} • ${mpEscape(r.readTime)}</div>
            <h3 class="font-editorial font-bold text-lg text-un-900 leading-snug">${mpEscape(r.title)}</h3>
            <p class="text-sm text-slate-600 line-clamp-2">${mpEscape(r.excerpt)}</p>
          </div>
        </div>
        <div class="px-5 pb-4 pt-2 border-t border-un-50 flex justify-end">
          <a href="#/reportage/${encodeURIComponent(r.id)}" data-read-id="${mpEscape(r.id)}" class="read-report-btn inline-flex items-center gap-1 text-xs font-semibold text-un-600 hover:text-un-800">
            <span>${isAV ? ({fr:'Regarder / Lire',en:'Watch / Read',ar:'شاهد / اقرأ',es:'Ver / Leer'}[state.lang]) : ({fr:'Lire le reportage',en:'Read the report',ar:'اقرأ التقرير',es:'Leer el reportaje'}[state.lang])}</span>
            <i data-lucide="arrow-right" class="w-3.5 h-3.5" aria-hidden="true"></i>
          </a>
        </div>
      </article>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
  renderReportsPagination(list.length);
}

// Two rows on every screen size: 3 columns desktop, 2 tablet, 1 mobile.
const reportsDesktop = window.matchMedia('(min-width: 1024px)');
const reportsTablet = window.matchMedia('(min-width: 640px)');
function resizeReportPagination() {
  const perPage = reportsDesktop.matches ? 6 : reportsTablet.matches ? 4 : 2;
  if (perPage===state.reportsPageSize) return;
  const firstIndex = (state.reportsPage-1)*state.reportsPageSize;
  state.reportsPageSize = perPage;
  state.reportsPage = Math.floor(firstIndex/perPage)+1;
  renderReports();
}
reportsDesktop.addEventListener('change', resizeReportPagination);
reportsTablet.addEventListener('change', resizeReportPagination);


function renderSocialFeed() {
  const grid = document.getElementById('social-feed-grid');
  grid.innerHTML = state.socialPosts.map(p => `
    <a href="${mpAttr(p.url)}" target="_blank" rel="noopener noreferrer" class="group bg-white rounded-2xl border border-un-200 overflow-hidden hover:shadow-md transition-all flex flex-col justify-between">
      <div>
        <div class="relative">
          <img src="${mpImageAttr(p.image)}" alt="${mpEscape(p.title)}" loading="lazy" decoding="async" class="w-full h-44 object-cover group-hover:scale-[1.02] transition-transform duration-300" />
          <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-un-500 text-white text-[11px] font-semibold flex items-center gap-1 shadow">
            <i data-lucide="${mpEscape(p.icon || 'facebook')}" class="w-3 h-3"></i>${mpEscape(p.type)}
          </span>
          <span class="absolute inset-0 flex items-center justify-center">
            <span class="w-12 h-12 rounded-full bg-un-900/75 text-white flex items-center justify-center group-hover:bg-un-500 transition-colors">
              <i data-lucide="play" class="w-5 h-5"></i>
            </span>
          </span>
        </div>
        <div class="p-4">
          <h3 class="font-semibold text-un-900 text-sm sm:text-base leading-snug group-hover:text-un-600 transition-colors">${mpEscape(p.title)}</h3>
        </div>
      </div>
      <div class="px-4 pb-4 flex items-center justify-between text-xs font-semibold text-un-600">
        <span>Ouvrir la vidéo</span>
        <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
      </div>
    </a>
  `).join('');
  if (window.lucide) lucide.createIcons();
}

document.querySelectorAll('.theme-filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.themeFilter = btn.dataset.theme;
    state.reportsPage = 1;
    document.querySelectorAll('.theme-filter-btn').forEach(b => {
      b.className = b.dataset.theme === state.themeFilter
        ? 'theme-filter-btn px-3.5 py-1.5 rounded-full text-xs font-semibold bg-un-500 text-white transition-colors'
        : 'theme-filter-btn px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-un-200 text-slate-700 hover:bg-un-50 transition-colors';
    });
    renderReports();
  });
});

document.querySelectorAll('.fmt-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.formatFilter = btn.dataset.fmt;
    state.reportsPage = 1;
    document.querySelectorAll('.fmt-btn').forEach(b => {
      b.className = b.dataset.fmt === state.formatFilter
        ? 'fmt-btn px-3 py-1.5 rounded-lg bg-un-500 text-white'
        : 'fmt-btn px-3 py-1.5 rounded-lg text-slate-600';
    });
    renderReports();
  });
});

document.getElementById('report-search').addEventListener('input', e => {
  state.searchQuery = e.target.value;
  state.reportsPage = 1;
  renderReports();
});

document.getElementById('reset-filters-btn').addEventListener('click', () => {
  state.themeFilter = 'all';
  state.reportsPage = 1;
  state.formatFilter = 'all';
  state.searchQuery = '';
  document.getElementById('report-search').value = '';
  document.querySelector('.theme-filter-btn[data-theme="all"]').click();
  document.querySelector('.fmt-btn[data-fmt="all"]').click();
});

// Radio Communautaire
let radioPlaying = false;
let audioCtx = null;
let customAudioEl = null;

function updateRadioCover(){const p=state.radioPrograms[Number(document.getElementById('radio-station').value)||0];mpOptionalImage(document.getElementById('radio-station'),'mp-radio-cover',p?.image,p?.title);}
function renderRadioStations() {
  const sel = document.getElementById('radio-station');
  sel.innerHTML = state.radioPrograms.map((p, idx) => `<option value="${idx}">${mpEscape(p.title)}</option>`).join('');
  updateRadioCover();
}

function toggleRadioPopup(show) {
  const pop = document.getElementById('radio-popup');
  pop.classList.toggle('hidden', !show);
  document.getElementById('radio-launcher-btn').setAttribute('aria-expanded', String(show));
}

document.getElementById('radio-launcher-btn').addEventListener('click', () => {
  const pop = document.getElementById('radio-popup');
  toggleRadioPopup(pop.classList.contains('hidden'));
});
document.getElementById('close-radio-popup').addEventListener('click', () => toggleRadioPopup(false));

function stopRadio() {
  radioPlaying = false;
  if (customAudioEl) { customAudioEl.pause(); customAudioEl = null; }
  document.getElementById('radio-play-label').textContent = I18N[state.lang].radio_listen || 'Écouter';
  document.getElementById('radio-eq').classList.add('hidden');
  document.getElementById('radio-eq').classList.remove('flex');
}
document.getElementById('radio-play-btn').addEventListener('click', async () => {
  if (radioPlaying) { stopRadio(); return; }
  const prog = state.radioPrograms[Number(document.getElementById('radio-station').value) || 0];
  if (!prog?.audioUrl) { showToast(mpText('radioUnavailable')); return; }
  const audio = new Audio(mpSafeUrl(prog.audioUrl));
  customAudioEl = audio;
  try {
    await audio.play();
    if (customAudioEl !== audio) return;
    radioPlaying = true;
    document.getElementById('radio-play-label').textContent = I18N[state.lang].radio_pause || 'Pause';
    document.getElementById('radio-eq').classList.remove('hidden');
    document.getElementById('radio-eq').classList.add('flex');
    audio.addEventListener('ended', stopRadio, {once:true});
  } catch { stopRadio(); showToast(mpText('radioUnavailable')); }
});
document.getElementById('radio-station').addEventListener('change', ()=>{stopRadio();updateRadioCover();});
document.getElementById('radio-question-form').addEventListener('submit', previewSubmit);

let heroVideoUrl = 'https://www.youtube.com/embed/FoQDtAmiMmM?autoplay=1&rel=0';
let heroLocalVideoData = null;

function playHeroPresentationVideo() {
  const wrap = document.getElementById('hero-video-wrap');
  if (!wrap) return;
  if (heroLocalVideoData) {
    wrap.innerHTML = `<video src="${heroLocalVideoData}" controls autoplay playsinline class="w-full h-full object-cover bg-black"></video>`;
  } else {
    wrap.innerHTML = `<iframe src="${heroVideoUrl}" title="Présentation MediaPopuli" class="w-full h-full border-0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  }
}
const heroPlayBtn = document.getElementById('hero-play-btn');
if (heroPlayBtn) heroPlayBtn.addEventListener('click', playHeroPresentationVideo);

// Production Configurator (tarifs pilotables par le Webmaster)
const quoteRates = { base: 800, written: 350, av: 500, pack: 650, langExtra: 350 };
function updateQuote() {
  const fmt = document.getElementById('prod-format').value;
  const days = Number(document.getElementById('prod-days').value);
  const langs = Number(document.getElementById('prod-langs').value);
  const region = document.getElementById('prod-region').value;
  const dayRate = fmt === 'pack' ? quoteRates.pack : fmt === 'av' ? quoteRates.av : quoteRates.written;
  const eur = Math.round(quoteRates.base + days * dayRate + (langs - 1) * quoteRates.langExtra);
  const fcfa = Math.round(eur * 655.957);

  document.getElementById('prod-days-val').textContent = `${days} jour${days > 1 ? 's' : ''}`;
  document.getElementById('prod-langs-val').textContent = `${langs} langue${langs > 1 ? 's' : ''}`;
  document.getElementById('quote-eur').textContent = `${formatNumber(eur)} €`;
  document.getElementById('quote-fcfa').textContent = `(≈ ${formatNumber(fcfa)} FCFA)`;
  document.getElementById('quote-region').textContent = region;
  document.getElementById('quote-duration').textContent = `${Math.max(1, Math.ceil(days / 2))} semaine${days > 2 ? 's' : ''}`;
}

['prod-theme', 'prod-region', 'prod-format', 'prod-days', 'prod-langs'].forEach(id => {
  document.getElementById(id).addEventListener('input', updateQuote);
  document.getElementById(id).addEventListener('change', updateQuote);
});

document.getElementById('open-brief-modal-btn').addEventListener('click', () => {
  document.getElementById('brief-summary-box').innerHTML = `
    <div><strong>Thématique :</strong> ${document.getElementById('prod-theme').value}</div>
    <div><strong>Zone :</strong> ${document.getElementById('prod-region').value} • ${document.getElementById('prod-days-val').textContent}</div>
    <div><strong>Budget estimatif :</strong> ${document.getElementById('quote-eur').textContent}</div>
  `;
  document.getElementById('brief-modal').classList.remove('hidden');
});
document.getElementById('close-brief-modal').addEventListener('click', () => {
  document.getElementById('brief-modal').classList.add('hidden');
});
document.getElementById('brief-form').addEventListener('submit', previewSubmit);

// Discreet Donation Modal (amounts never displayed publicly)
function openDonateModal() {
  document.getElementById('donate-modal').classList.remove('hidden');
}
document.getElementById('open-donate-btn').addEventListener('click', openDonateModal);
document.getElementById('mob-donate-btn').addEventListener('click', openDonateModal);
document.getElementById('close-donate-modal').addEventListener('click', () => {
  document.getElementById('donate-modal').classList.add('hidden');
});
document.querySelectorAll('.don-amt-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.donAmount = Number(btn.dataset.amt);
    document.getElementById('don-custom').value = '';
    document.querySelectorAll('.don-amt-btn').forEach(b => {
      b.className = Number(b.dataset.amt) === state.donAmount
        ? 'don-amt-btn py-2 rounded-xl border border-un-500 bg-un-500 text-white text-xs font-semibold'
        : 'don-amt-btn py-2 rounded-xl border border-un-200 text-xs font-semibold text-un-900 hover:bg-un-50';
    });
  });
});
document.getElementById('donate-form').addEventListener('submit', previewSubmit);

document.getElementById('mobile-menu-btn').addEventListener('click', () => {
  const hidden = document.getElementById('mobile-menu').classList.toggle('hidden');
  document.getElementById('mobile-menu-btn').setAttribute('aria-expanded', String(!hidden));
});
document.querySelectorAll('#mobile-menu a').forEach(a => a.addEventListener('click', () => {
  document.getElementById('mobile-menu').classList.add('hidden');
  document.getElementById('mobile-menu-btn').setAttribute('aria-expanded', 'false');
}));


state.tweets = [
  {
    text: 'Nouveau reportage en Casamance sur l\'irrigation solaire et les coopératives féminines.',
    date: 'Il y a 2 h',
    url: 'https://www.facebook.com/share/v/1A2N9XRL4Q/',
    image: 'assets/watermarked_img_732413173860198343.webp'
  },
  {
    text: 'Santé communautaire : nos équipes à la rencontre des relais ruraux au nord du Sénégal.',
    date: 'Hier',
    url: 'https://www.facebook.com/share/v/154Ss7Jhytk/',
    image: 'assets/watermarked_img_2092023143138876546.webp'
  },
  {
    text: 'Éducation & Formation : comment les centres locaux favorisent l\'insertion des jeunes.',
    date: 'Il y a 2 j',
    url: 'https://youtu.be/FoQDtAmiMmM?feature=shared',
    image: 'assets/watermarked_img_1768430805900277614.webp'
  }
];

function renderTweets() {
  const box = document.getElementById('twitter-feed-list');
  box.innerHTML = state.tweets.slice(0, 3).map(t => `
    <a href="${mpAttr(t.url)}" target="_blank" rel="noopener noreferrer" class="group bg-white rounded-xl border border-un-100 overflow-hidden hover:border-un-400 hover:shadow-sm transition-all flex flex-col justify-between">
      <div>
        <div class="relative overflow-hidden">
          <img src="${mpImageAttr(t.image)}" alt="Tweet Mediapopuli" loading="lazy" decoding="async" class="w-full h-36 object-cover group-hover:scale-[1.03] transition-transform duration-300" />
          <span class="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/95 text-un-500 flex items-center justify-center shadow-sm">
            <i data-lucide="twitter" class="w-3.5 h-3.5"></i>
          </span>
        </div>
        <p class="p-3 text-xs text-slate-700 leading-relaxed line-clamp-3">${mpEscape(t.text)}</p>
      </div>
      <div class="px-3 pb-3 flex items-center justify-between text-[10px] font-semibold text-un-600">
        <span>@mediapopuli</span>
        <span>${mpEscape(t.date)}</span>
      </div>
    </a>
  `).join('');
  if (window.lucide) lucide.createIcons();
}

renderTweets();


// --- Cartographie Interactive des 14 Régions du Sénégal (Multi-structures, 3 statuts, PDF & CSV) ---
let mapLastUpdated = 'À confirmer';

const SENEGAL_REGIONS = [
  {
    id: 'dakar', name: 'Dakar', lat: 14.6726, lng: -17.4320,
    caseStudy: 'Budgets participatifs communaux digitalisés permettant aux citoyens de suivre et prioriser les investissements locaux.',
    orgs: [
      {
        id: 'dakar-pndl', name: 'PNDL', theme: 'Gouvernance locale',
        ongoing: 14, done: 22, prep: 5,
        analysis: 'Appui institutionnel et financement de projets communaux prioritaires dans les collectivités métropolitaines.',
        beneficiaries: 'Collectivités territoriales, comités de quartier et citoyens urbains.',
        impacts: 'Renforcement de la redevabilité locale et participation citoyenne aux choix budgétaires.',
        challenges: 'Forte pression démographique et coordination multi-acteurs en zone urbaine.'
      },
      {
        id: 'dakar-plan', name: 'Plan International Sénégal', theme: 'Éducation et Formation',
        ongoing: 12, done: 16, prep: 4,
        analysis: 'Bureau national à Cité Keur Gorgui ; programmes éducatifs, leadership des jeunes et égalité de genre.',
        beneficiaries: 'Jeunes urbains, adolescentes et écoles inclusives.',
        impacts: 'Accompagnement du leadership juvénile et de la protection de l\'enfance.',
        challenges: 'Inégalités d\'accès à la formation professionnelle qualifiante.'
      },
      {
        id: 'dakar-caritas', name: 'Caritas Sénégal', theme: 'Handicap',
        ongoing: 8, done: 10, prep: 3,
        analysis: 'Interventions de solidarité urbaine, inclusion sociale et appui sanitaire aux personnes vulnérables.',
        beneficiaries: 'Personnes en situation de handicap et ménages précaires.',
        impacts: 'Meilleur accès aux services sociaux de base et insertion communautaire.',
        challenges: 'Accessibilité limitée des infrastructures publiques.'
      }
    ]
  },
  {
    id: 'thies', name: 'Thiès', lat: 14.7916, lng: -16.9249,
    caseStudy: 'Réseaux de centres de formation professionnelle inclusifs articulés avec les filières artisanales et agricoles locales.',
    orgs: [
      {
        id: 'thies-plan', name: 'Plan International Sénégal', theme: 'Éducation et Formation',
        ongoing: 16, done: 21, prep: 4,
        analysis: 'Bureau régional actif sur l\'éducation inclusive et l\'insertion socio-professionnelle des jeunes.',
        beneficiaries: 'Élèves, jeunes en apprentissage et filles scolarisées.',
        impacts: 'Développement de parcours qualifiants adaptés au tissu économique local.',
        challenges: 'Décrochage scolaire et adéquation formation-emploi.'
      },
      {
        id: 'thies-caritas', name: 'Caritas Sénégal', theme: 'Agriculture & Économie sociale',
        ongoing: 12, done: 18, prep: 3,
        analysis: 'Antenne appuyant la sécurité alimentaire, les filières maraîchères et la résilience côtière.',
        beneficiaries: 'Femmes entrepreneures, maraîchers et pêcheurs artisanaux.',
        impacts: 'Consolidation de coopératives locales et circuits courts.',
        challenges: 'Érosion côtière (Petite Côte) et stress hydrique.'
      }
    ]
  },
  {
    id: 'saint-louis', name: 'Saint-Louis', lat: 16.0333, lng: -16.5000,
    caseStudy: 'Périmètres irrigués collectifs et sensibilisation communautaire à l\'adaptation côtière dans le delta.',
    orgs: [
      {
        id: 'sl-pndl', name: 'PNDL', theme: 'Agriculture & Économie sociale',
        ongoing: 14, done: 19, prep: 4,
        analysis: 'Investissements locaux dans les aménagements hydro-agricoles et infrastructures productives.',
        beneficiaries: 'Producteurs rizicoles et groupements villageois.',
        impacts: 'Renforcement des capacités de production et d\'équipement rural.',
        challenges: 'Salinisation des sols et variation des crues.'
      },
      {
        id: 'sl-tourisme', name: 'Collectif Patrimoine & Culture', theme: 'Tourisme et culture',
        ongoing: 3, done: 6, prep: 1,
        analysis: 'Suivi de l\'impact du tourisme culturel et préservation du patrimoine.',
        beneficiaries: 'Acteurs culturels, artisans et jeunes guides.',
        impacts: 'Dynamisation de l\'économie créative locale.',
        challenges: 'Érosion côtière menaçant les sites historiques.'
      },
      {
        id: 'sl-plan', name: 'Plan International Sénégal', theme: 'Genre',
        ongoing: 10, done: 14, prep: 3,
        analysis: 'Bureau régional ciblant la résilience communautaire et l\'autonomisation des jeunes femmes.',
        beneficiaries: 'Jeunes femmes, pêcheurs artisanaux et communautés côtières.',
        impacts: 'Participation accrue des femmes aux instances locales de décision.',
        challenges: 'Érosion côtière sévère et chocs climatiques.'
      }
    ]
  },
  {
    id: 'ziguinchor', name: 'Ziguinchor', lat: 12.5861, lng: -16.2707,
    caseStudy: 'Coopératives féminines de maraîchage équipées en pompage solaire pour sécuriser la production de contre-saison.',
    orgs: [
      {
        id: 'zig-pndl', name: 'PNDL (Programme Pdc)', theme: 'Agriculture & Économie sociale',
        ongoing: 18, done: 34, prep: 5,
        analysis: 'Volet Ziguinchor du portefeuille consolidé Pdc (249 projets en Casamance avec Kolda et Sédhiou).',
        beneficiaries: 'Groupements féminins maraîchers et ménages agricoles.',
        impacts: 'Désenclavement rural, équipements de transformation et revenus agricoles consolidés.',
        challenges: 'Valorisation post-récolte et accès aux marchés.'
      },
      {
        id: 'zig-conflits', name: 'Observatoire Cohésion Sud', theme: 'Conflits et post-conflit',
        ongoing: 3, done: 5, prep: 2,
        analysis: 'Suivi des répercussions socio-économiques locales et médiation communautaire.',
        beneficiaries: 'Communautés affectées, jeunes et comités de paix.',
        impacts: 'Appui au dialogue inclusif et au relèvement local.',
        challenges: 'Reconstruction durable des moyens de subsistance.'
      },
      {
        id: 'zig-caritas', name: 'Caritas Sénégal', theme: 'Droits humains',
        ongoing: 13, done: 24, prep: 3,
        analysis: 'Programmes de cohésion sociale, paix communautaire et résilience écologique des mangroves.',
        beneficiaries: 'Jeunes ruraux, comités de paix et populations locales.',
        impacts: 'Renforcement du dialogue communautaire et de la protection des écosystèmes.',
        challenges: 'Préservation durable des zones de mangrove.'
      }
    ]
  },
  {
    id: 'kolda', name: 'Kolda', lat: 12.8958, lng: -14.9408,
    caseStudy: 'Mentorat scolaire et cantines approvisionnées localement pour favoriser le maintien des filles au secondaire.',
    orgs: [
      {
        id: 'kolda-caritas', name: 'Caritas Sénégal', theme: 'Genre',
        ongoing: 15, done: 27, prep: 4,
        analysis: 'Actions ciblées sur l\'autonomisation économique des femmes rurales et la nutrition scolaire.',
        beneficiaries: 'Femmes rurales et jeunes filles scolarisées.',
        impacts: 'Meilleur taux de rétention scolaire et renforcement du leadership féminin.',
        challenges: 'Maintien des filles au secondaire et accès aux soins maternels.'
      },
      {
        id: 'kolda-conflits', name: 'Réseau Paix & Territoires', theme: 'Conflits et post-conflit',
        ongoing: 2, done: 4, prep: 1,
        analysis: 'Prévention des tensions foncières et pastorales locales.',
        beneficiaries: 'Éleveurs, agriculteurs et médiateurs locaux.',
        impacts: 'Mécanismes locaux de conciliation renforcés.',
        challenges: 'Pression sur les ressources naturelles.'
      },
      {
        id: 'kolda-pndl', name: 'PNDL (Programme Pdc)', theme: 'Gouvernance locale',
        ongoing: 14, done: 28, prep: 4,
        analysis: 'Portefeuille Pdc Haute-Casamance appuyant les collectivités territoriales et les infrastructures.',
        beneficiaries: 'Communes rurales et exploitants familiaux.',
        impacts: 'Renforcement des services publics de proximité.',
        challenges: 'Praticabilité des pistes rurales en hivernage.'
      }
    ]
  },
  {
    id: 'sedhiou', name: 'Sédhiou', lat: 12.7081, lng: -15.5569,
    caseStudy: 'Relais communautaires de santé formés en langues locales pour renforcer le suivi maternel et infantile.',
    orgs: [
      {
        id: 'sed-caritas', name: 'Caritas Sénégal', theme: 'Santé',
        ongoing: 13, done: 25, prep: 3,
        analysis: 'Appui aux relais de santé communautaire et à la prévention maternelle et infantile.',
        beneficiaries: 'Mères, enfants de moins de 5 ans et relais communautaires.',
        impacts: 'Suivi prénatal de proximité et sensibilisation en langues locales.',
        challenges: 'Éloignement de certains postes de santé.'
      },
      {
        id: 'sed-pndl', name: 'PNDL (Programme Pdc)', theme: 'Éducation et Formation',
        ongoing: 12, done: 26, prep: 4,
        analysis: 'Portefeuille Pdc Moyenne-Casamance centré sur les services sociaux de base.',
        beneficiaries: 'Élèves, ménages et communes rurales.',
        impacts: 'Réhabilitation d\'infrastructures scolaires et accès à l\'eau potable.',
        challenges: 'Enclavement de plusieurs communes rurales.'
      }
    ]
  },
  {
    id: 'kaolack', name: 'Kaolack', lat: 14.1389, lng: -16.0764,
    caseStudy: 'Mutuelles villageoises d\'épargne et de crédit appuyant la transformation locale des céréales et produits agricoles.',
    orgs: [
      {
        id: 'kao-plan', name: 'Plan International Sénégal', theme: 'Droits humains',
        ongoing: 11, done: 16, prep: 3,
        analysis: 'Bureau régional dédié à la protection de l\'enfance et à la participation des jeunes.',
        beneficiaries: 'Enfants, adolescents et familles vulnérables.',
        impacts: 'Sensibilisation communautaire et protection juridique renforcée.',
        challenges: 'Vulnérabilité socio-économique des ménages.'
      },
      {
        id: 'kao-caritas', name: 'Caritas Sénégal', theme: 'Agriculture & Économie sociale',
        ongoing: 11, done: 15, prep: 4,
        analysis: 'Réseau local d\'économie sociale et solidaire dans le bassin arachidier.',
        beneficiaries: 'Productrices agricoles et mutuelles villageoises.',
        impacts: 'Création de valeur ajoutée locale sur les céréales.',
        challenges: 'Salinisation des terres et variabilité pluviométrique.'
      }
    ]
  },
  {
    id: 'fatick', name: 'Fatick', lat: 14.3393, lng: -16.4104,
    caseStudy: 'Gouvernance participative des aires marines et reboisement communautaire de mangroves dans le Sine-Saloum.',
    orgs: [
      {
        id: 'fat-caritas', name: 'Caritas Sénégal', theme: 'Genre',
        ongoing: 10, done: 16, prep: 2,
        analysis: 'Appui aux groupements féminins de transformation halieutique et agricole.',
        beneficiaries: 'Femmes transformatrices et communautés insulaires.',
        impacts: 'Amélioration de la conservation et de la commercialisation des produits.',
        challenges: 'Avancée des eaux salées sur les terres cultivables.'
      },
      {
        id: 'fat-tourisme', name: 'Alliance Écotourisme Saloum', theme: 'Tourisme et culture',
        ongoing: 4, done: 5, prep: 2,
        analysis: 'Valorisation culturelle et écotouristique du Sine-Saloum.',
        beneficiaries: 'Artisans, guides locaux et campements villageois.',
        impacts: 'Revenus touristiques locaux mieux répartis.',
        challenges: 'Saisonnalité et préservation du patrimoine naturel.'
      },
      {
        id: 'fat-pndl', name: 'PNDL', theme: 'Gouvernance locale',
        ongoing: 8, done: 13, prep: 3,
        analysis: 'Soutien à la gouvernance participative des collectivités du Sine-Saloum.',
        beneficiaries: 'Pêcheurs, élus locaux et associations de jeunesse.',
        impacts: 'Meilleure gestion concertée des ressources côtières.',
        challenges: 'Vulnérabilité climatique des îles.'
      }
    ]
  },
  {
    id: 'kaffrine', name: 'Kaffrine', lat: 14.1033, lng: -15.5461,
    caseStudy: 'Banques de céréales autogérées et pratiques agroécologiques pour amortir la variabilité pluviométrique.',
    orgs: [
      {
        id: 'kaf-pndl', name: 'PNDL', theme: 'Agriculture & Économie sociale',
        ongoing: 10, done: 12, prep: 3,
        analysis: 'Infrastructures rurales de proximité pour la sécurité alimentaire.',
        beneficiaries: 'Exploitations familiales et comités villageois.',
        impacts: 'Stockage céréalier sécurisé pendant la période de soudure.',
        challenges: 'Stress hydrique en saison sèche.'
      },
      {
        id: 'kaf-eau', name: 'Collectif Hydraulique Rurale', theme: "Accès à l'eau",
        ongoing: 5, done: 7, prep: 2,
        analysis: 'Forages solaires et comités de gestion de l\'eau.',
        beneficiaries: 'Ménages ruraux, écoles et éleveurs.',
        impacts: 'Accès sécurisé à l\'eau potable en saison sèche.',
        challenges: 'Stress hydrique et maintenance des réseaux.'
      },
      {
        id: 'kaf-caritas', name: 'Caritas Sénégal', theme: 'Santé',
        ongoing: 6, done: 9, prep: 2,
        analysis: 'Sensibilisation à la nutrition infantile et accès à l\'eau saine.',
        beneficiaries: 'Mères, enfants et éleveurs ruraux.',
        impacts: 'Prévention nutritionnelle communautaire renforcée.',
        challenges: 'Accès limité au crédit et à l\'hydraulique rurale.'
      }
    ]
  },
  {
    id: 'diourbel', name: 'Diourbel', lat: 14.6550, lng: -16.2314,
    caseStudy: 'Salles de classe équipées et comités de gestion scolaire associant parents et collectivités locales.',
    orgs: [
      {
        id: 'dio-pndl', name: 'PNDL', theme: 'Éducation et Formation',
        ongoing: 12, done: 16, prep: 3,
        analysis: 'Renforcement des capacités d\'accueil scolaire et équipements sociaux.',
        beneficiaries: 'Élèves du primaire et secondaire, parents d\'élèves.',
        impacts: 'Amélioration des conditions d\'apprentissage.',
        challenges: 'Forte densité démographique et pression scolaire.'
      },
      {
        id: 'dio-plan', name: 'Plan International Sénégal', theme: 'Genre',
        ongoing: 9, done: 12, prep: 2,
        analysis: 'Actions éducatives inclusives et sensibilisation communautaire.',
        beneficiaries: 'Jeunes filles et associations locales.',
        impacts: 'Dialogue accru sur la scolarisation et l\'équité.',
        challenges: 'Assainissement urbain et insertion des jeunes.'
      }
    ]
  },
  {
    id: 'louga', name: 'Louga', lat: 15.6167, lng: -16.2167,
    caseStudy: 'Parcours d\'apprentissage inclusifs et aménagements d\'accessibilité pour les jeunes en situation de handicap.',
    orgs: [
      {
        id: 'lou-plan', name: 'Plan International Sénégal', theme: 'Handicap',
        ongoing: 11, done: 14, prep: 3,
        analysis: 'Bureau régional dédié à l\'inclusion sociale et à l\'éducation de qualité.',
        beneficiaries: 'Personnes en situation de handicap et jeunes.',
        impacts: 'Aménagements inclusifs et sensibilisation communautaire.',
        challenges: 'Insertion professionnelle et accessibilité rurale.'
      },
      {
        id: 'lou-pndl', name: 'PNDL', theme: 'Agriculture & Économie sociale',
        ongoing: 8, done: 11, prep: 2,
        analysis: 'Projets de résilience agro-pastorale dans le corridor du Ferlo.',
        beneficiaries: 'Communautés agro-pastorales.',
        impacts: 'Appui aux points d\'eau et filières locales.',
        challenges: 'Désertification et accès à l\'eau.'
      }
    ]
  },
  {
    id: 'matam', name: 'Matam', lat: 15.6167, lng: -13.3333,
    caseStudy: 'Postes de santé communautaires appuyés par le solaire pour fiabiliser la chaîne du froid vaccinale.',
    orgs: [
      {
        id: 'mat-pndl', name: 'PNDL', theme: 'Santé',
        ongoing: 10, done: 14, prep: 3,
        analysis: 'Investissements dans les équipements sanitaires solaires et hydrauliques.',
        beneficiaries: 'Femmes enceintes, nourrissons et ménages ruraux.',
        impacts: 'Continuité de la chaîne du froid vaccinale.',
        challenges: 'Fortes chaleurs saisonnières et enclavement.'
      },
      {
        id: 'mat-eau', name: 'Initiative Eau & Vallée', theme: "Accès à l'eau",
        ongoing: 4, done: 6, prep: 2,
        analysis: 'Adduction d\'eau villageoise et assainissement communautaire.',
        beneficiaries: 'Villages riverains et femmes.',
        impacts: 'Réduction du temps de corvée d\'eau.',
        challenges: 'Fortes chaleurs et coût de pompage.'
      },
      {
        id: 'mat-caritas', name: 'Caritas Sénégal', theme: 'Agriculture & Économie sociale',
        ongoing: 7, done: 10, prep: 2,
        analysis: 'Soutien aux périmètres irrigués villageois et jeunes ruraux.',
        beneficiaries: 'Groupements irrigants et familles rurales.',
        impacts: 'Diversification des revenus agricoles locaux.',
        challenges: 'Migration économique des jeunes.'
      }
    ]
  },
  {
    id: 'tambacounda', name: 'Tambacounda', lat: 13.7689, lng: -13.6672,
    caseStudy: 'Électrification rurale décentralisée (PNDL) soutenant l\'étude en soirée et les activités économiques locales.',
    orgs: [
      {
        id: 'tam-pndl', name: 'PNDL', theme: 'Gouvernance locale',
        ongoing: 14, done: 19, prep: 4,
        analysis: 'Projets d\'électrification rurale et d\'infrastructures communales dans l\'Est.',
        beneficiaries: 'Populations rurales isolées et conseils municipaux.',
        impacts: 'Accès élargi à l\'électricité rurale et aux équipements collectifs.',
        challenges: 'Vaste étendue territoriale et maintenance des réseaux.'
      },
      {
        id: 'tam-caritas', name: 'Caritas Sénégal', theme: 'Éducation et Formation',
        ongoing: 9, done: 13, prep: 2,
        analysis: 'Accompagnement éducatif et prévention des risques environnementaux.',
        beneficiaries: 'Élèves et jeunes ruraux.',
        impacts: 'Scolarisation soutenue en zones éloignées.',
        challenges: 'Feux de brousse et accès aux services de santé.'
      }
    ]
  },
  {
    id: 'kedougou', name: 'Kédougou', lat: 12.5556, lng: -12.1807,
    caseStudy: 'Cliniques juridiques mobiles et audiences foraines rapprochant l\'état civil des communes rurales enclavées.',
    orgs: [
      {
        id: 'ked-plan', name: 'Plan International Sénégal', theme: 'Droits humains',
        ongoing: 9, done: 11, prep: 3,
        analysis: 'Bureau régional dédié à la protection de l\'enfance et à l\'état civil.',
        beneficiaries: 'Enfants, jeunes et familles rurales en zone minière.',
        impacts: 'Accès facilité aux actes de naissance et au dialogue communautaire.',
        challenges: 'Impact environnemental de l\'orpaillage et enclavement.'
      },
      {
        id: 'ked-pndl', name: 'PNDL', theme: 'Handicap',
        ongoing: 6, done: 8, prep: 2,
        analysis: 'Appui aux infrastructures inclusives et services sociaux décentralisés.',
        beneficiaries: 'Personnes vulnérables et comités locaux.',
        impacts: 'Amélioration de l\'accès aux services de proximité.',
        challenges: 'Relief montagneux limitant la mobilité.'
      }
    ]
  }
];

const THEME_META = {
  'Genre': { color: '#3898ec', icon: 'users', label: 'Genre' },
  'Agriculture & Économie sociale': { color: '#2680d4', icon: 'sprout', label: 'Agriculture & ESS' },
  'Santé': { color: '#1a64ab', icon: 'heart-pulse', label: 'Santé' },
  'Éducation et Formation': { color: '#2c8ae0', icon: 'graduation-cap', label: 'Éducation' },
  'Droits humains': { color: '#12487d', icon: 'scale', label: 'Droits humains' },
  'Handicap': { color: '#1e72c0', icon: 'accessibility', label: 'Handicap' },
  'Gouvernance locale': { color: '#0a2f55', icon: 'landmark', label: 'Gouvernance' },
  "Accès à l'eau": { color: '#2476c4', icon: 'droplets', label: "Accès à l'eau" },
  'Conflits et post-conflit': { color: '#164d84', icon: 'shield-alert', label: 'Conflits & post-conflit' },
  'Tourisme et culture': { color: '#3c8ee0', icon: 'compass', label: 'Tourisme & culture' }
};

function refreshRegionComputedTotals(reg) {
  const orgs = Array.isArray(reg.orgs) ? reg.orgs : [];
  reg.projectsOngoing = orgs.reduce((a, o) => a + (Number(o.ongoing) || 0), 0);
  reg.projectsDone = orgs.reduce((a, o) => a + (Number(o.done) || 0), 0);
  reg.projectsPrep = orgs.reduce((a, o) => a + (Number(o.prep) || 0), 0);
  reg.ngos = orgs.map(o => o.name).join(', ');
  reg.theme = orgs.length ? orgs[0].theme : 'Gouvernance locale';
}
SENEGAL_REGIONS.forEach(refreshRegionComputedTotals);

let senegalMap = null;
let mapMarkers = [];
let selectedRegionId = 'dakar';
let selectedOrgId = 'all';
let mapThemeFilter = 'all';
let mapStatusFilter = 'all';

function updateMapUpdatedBadge() {
  const el = document.getElementById('map-last-updated');
  if (el) el.textContent = mapLastUpdated;
}

function orgMatchesFilters(org) {
  if (mapThemeFilter !== 'all' && org.theme !== mapThemeFilter) return false;
  if (mapStatusFilter === 'ongoing' && (Number(org.ongoing) || 0) <= 0) return false;
  if (mapStatusFilter === 'done' && (Number(org.done) || 0) <= 0) return false;
  if (mapStatusFilter === 'prep' && (Number(org.prep) || 0) <= 0) return false;
  return true;
}

function getMatchingOrgs(reg) {
  return (reg.orgs || []).filter(orgMatchesFilters);
}

function statusSummaryText(ong, don, prep) {
  const parts = [];
  if (ong > 0) parts.push('En cours');
  if (don > 0) parts.push('Achevé');
  if (prep > 0) parts.push('Préparation');
  return parts.length ? parts.join(' • ') : 'À actualiser';
}

function renderMapLegend() {
  const box = document.getElementById('map-legend');
  if (!box) return;
  box.innerHTML = Object.values(THEME_META).map(m =>
    `<span class="inline-flex items-center gap-1"><span class="w-4 h-4 rounded-full inline-flex items-center justify-center text-white" style="background:${m.color}"><i data-lucide="${m.icon}" class="w-2.5 h-2.5"></i></span>${m.label}</span>`
  ).join('');
  if (window.lucide) lucide.createIcons();
}

function renderOrgTabs(reg, matchingOrgs) {
  const box = document.getElementById('map-org-tabs');
  if (!box) return;
  const list = matchingOrgs;
  if (selectedOrgId !== 'all' && !list.some(o => o.id === selectedOrgId)) {
    selectedOrgId = list.length === 1 ? list[0].id : 'all';
  }
  const allBtn = `<button type="button" data-org-id="all" class="org-tab-btn px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${selectedOrgId === 'all' ? 'bg-un-900 text-white border-un-900' : 'bg-white text-un-900 border-un-200 hover:bg-un-50'}">Toutes (${list.length})</button>`;
  const orgBtns = list.map(o => {
    const meta = THEME_META[o.theme] || { icon: 'map-pin' };
    const tot = (Number(o.ongoing) || 0) + (Number(o.done) || 0) + (Number(o.prep) || 0);
    const active = selectedOrgId === o.id;
    return `<button type="button" data-org-id="${mpEscape(o.id)}" class="org-tab-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${active ? 'bg-un-500 text-white border-un-500' : 'bg-white text-un-900 border-un-200 hover:bg-un-50'}"><i data-lucide="${meta.icon}" class="w-3 h-3"></i><span>${mpEscape(o.name)}</span><span class="opacity-75">(${tot})</span></button>`;
  }).join('');
  box.innerHTML = allBtn + orgBtns;
  box.querySelectorAll('.org-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedOrgId = btn.dataset.orgId;
      renderRegionDetail(reg, true);
      renderMapMarkers();
    });
  });
}

function renderRegionDetail(reg, keepOrgSelection) {
  if (!reg) return;
  selectedRegionId = reg.id;
  const matchingOrgs = getMatchingOrgs(reg);
  const displayList = matchingOrgs;
  if (!keepOrgSelection) {
    selectedOrgId = displayList.length === 1 ? displayList[0].id : 'all';
  }
  renderOrgTabs(reg, matchingOrgs);

  const focusedOrg = selectedOrgId !== 'all' ? displayList.find(o => o.id === selectedOrgId) : null;
  const targetOrgs = focusedOrg ? [focusedOrg] : displayList;
  const ong = targetOrgs.reduce((a, o) => a + (Number(o.ongoing) || 0), 0);
  const don = targetOrgs.reduce((a, o) => a + (Number(o.done) || 0), 0);
  const prep = targetOrgs.reduce((a, o) => a + (Number(o.prep) || 0), 0);

  document.getElementById('map-detail-name').textContent = reg.name;
  mpOptionalImage(document.getElementById('map-detail-name'),'mp-region-cover',focusedOrg?.image||reg.image,focusedOrg?.name||reg.name);
  const uniqueThemes = [...new Set(targetOrgs.map(o => o.theme))];
  document.getElementById('map-detail-theme').textContent = uniqueThemes.length === 1 ? uniqueThemes[0] : `${uniqueThemes.length} thématiques`;
  document.getElementById('map-detail-status').textContent = targetOrgs.length ? statusSummaryText(ong, don, prep) : 'Aucun résultat';
  document.getElementById('map-detail-total').textContent = ong + don + prep;
  document.getElementById('map-detail-ongoing').textContent = ong;
  document.getElementById('map-detail-done').textContent = don;
  document.getElementById('map-detail-prep').textContent = prep;

  if (focusedOrg) {
    document.getElementById('map-detail-ngos').textContent = focusedOrg.name;
    document.getElementById('map-detail-ngoinfo').textContent = focusedOrg.analysis || '';
    document.getElementById('map-detail-benef').textContent = focusedOrg.beneficiaries || '';
    document.getElementById('map-detail-impacts').textContent = focusedOrg.impacts || '';
    document.getElementById('map-detail-challenges').textContent = focusedOrg.challenges || '';
  } else {
    document.getElementById('map-detail-ngos').textContent = targetOrgs.map(o => `${o.name} (${o.theme})`).join(' • ');
    document.getElementById('map-detail-ngoinfo').textContent = targetOrgs.map(o => o.analysis).filter(Boolean).join(' ');
    document.getElementById('map-detail-benef').textContent = [...new Set(targetOrgs.map(o => o.beneficiaries).filter(Boolean))].join(' • ');
    document.getElementById('map-detail-impacts').textContent = targetOrgs.map(o => o.impacts).filter(Boolean).join(' ');
    document.getElementById('map-detail-challenges').textContent = targetOrgs.map(o => o.challenges).filter(Boolean).join(' ');
  }
  document.getElementById('map-detail-case').textContent = targetOrgs.length ? (reg.caseStudy || '') : 'Aucun projet ne correspond aux filtres sélectionnés.';
  renderRegionPills();
  if (window.lucide) lucide.createIcons();
}

function renderRegionPills() {
  const box = document.getElementById('map-region-pills');
  if (!box) return;
  const visible = SENEGAL_REGIONS.filter(r => getMatchingOrgs(r).length > 0);
  box.innerHTML = visible.map(r => {
    const active = r.id === selectedRegionId;
    const mOrgs = getMatchingOrgs(r);
    const tot = mOrgs.reduce((a, o) => a + (Number(o.ongoing)||0) + (Number(o.done)||0) + (Number(o.prep)||0), 0);
    return `<button type="button" data-reg-id="${mpEscape(r.id)}" class="reg-pill px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${active ? 'bg-un-500 text-white border-un-500' : 'bg-white text-un-900 border-un-200 hover:bg-un-50'}">${mpEscape(r.name)} <span class="opacity-75">(${tot})</span></button>`;
  }).join('');
  document.querySelectorAll('.reg-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      const reg = SENEGAL_REGIONS.find(x => x.id === btn.dataset.regId);
      if (reg) {
        renderRegionDetail(reg, false);
        renderMapMarkers();
        if (senegalMap) senegalMap.flyTo([reg.lat, reg.lng], 8, { duration: 0.6 });
      }
    });
  });
}

function renderMapMarkers() {
  if (!senegalMap || typeof L === 'undefined') return;
  mapMarkers.forEach(m => senegalMap.removeLayer(m));
  mapMarkers = [];
  let sumOngoing = 0;
  let sumDone = 0;
  let sumPrep = 0;

  SENEGAL_REGIONS.forEach(r => {
    const mOrgs = getMatchingOrgs(r);
    if (!mOrgs.length) return;
    const n = mOrgs.length;
    mOrgs.forEach((org, idx) => {
      const ong = Number(org.ongoing) || 0;
      const don = Number(org.done) || 0;
      const prep = Number(org.prep) || 0;
      const tot = ong + don + prep;
      sumOngoing += ong;
      sumDone += don;
      sumPrep += prep;

      // Subtle radial offset so multiple structures/themes in the same region remain individually clickable
      let lat = r.lat;
      let lng = r.lng;
      if (n > 1) {
        const angle = (2 * Math.PI * idx) / n - Math.PI / 2;
        const radius = 0.22;
        lat = r.lat + Math.sin(angle) * radius * 0.72;
        lng = r.lng + Math.cos(angle) * radius;
      }
      const isSel = r.id === selectedRegionId && (selectedOrgId === 'all' || selectedOrgId === org.id);
      const meta = THEME_META[org.theme] || { color: '#009edb', icon: 'map-pin' };
      const bg = isSel ? '#0a2f55' : meta.color;
      const ring = isSel ? 'box-shadow:0 0 0 3px #bae2f7,0 2px 6px rgba(8,58,84,.35);' : '';
      const icon = L.divIcon({
        className: '',
        html: `<div class="mp-region-badge" style="background:${bg};${ring}"><i data-lucide="${meta.icon}" style="width:11px;height:11px;"></i><span>${tot}</span></div>`,
        iconSize: [44, 22],
        iconAnchor: [22, 11]
      });
      const marker = L.marker([lat, lng], { icon }).addTo(senegalMap);
      marker.bindTooltip(`<strong>${mpEscape(r.name)} • ${mpEscape(org.name)}</strong><br>${mpEscape(org.theme)} (${tot})<br>En cours: ${ong} • Achevés: ${don} • Prép.: ${prep}`, { direction: 'top', offset: [0, -14] });
      marker.on('click', () => {
        selectedOrgId = org.id;
        renderRegionDetail(r, true);
        renderMapMarkers();
      });
      mapMarkers.push(marker);
    });
  });

  const kpiTot = document.getElementById('map-kpi-total');
  const kpiOng = document.getElementById('map-kpi-ongoing');
  const kpiDon = document.getElementById('map-kpi-done');
  const kpiPrep = document.getElementById('map-kpi-prep');
  if (kpiTot) kpiTot.textContent = sumOngoing + sumDone + sumPrep;
  if (kpiOng) kpiOng.textContent = sumOngoing;
  if (kpiDon) kpiDon.textContent = sumDone;
  if (kpiPrep) kpiPrep.textContent = sumPrep;
  if (window.lucide) lucide.createIcons();
}

function initSenegalMap() {
  const container = document.getElementById('senegal-map');
  if (!container || typeof L === 'undefined') return;
  senegalMap = L.map('senegal-map', { scrollWheelZoom: false }).setView([14.4974, -14.4524], 6);
  const fallbackPane = senegalMap.createPane('mpFallback');
  fallbackPane.style.zIndex = 190;
  const outline = L.geoJSON({"type":"FeatureCollection","features":[{"type":"Feature","id":"SEN","properties":{"name":"Senegal"},"geometry":{"type":"Polygon","coordinates":[[[-16.713729,13.594959],[-17.126107,14.373516],[-17.625043,14.729541],[-17.185173,14.919477],[-16.700706,15.621527],[-16.463098,16.135036],[-16.12069,16.455663],[-15.623666,16.369337],[-15.135737,16.587282],[-14.577348,16.598264],[-14.099521,16.304302],[-13.435738,16.039383],[-12.830658,15.303692],[-12.17075,14.616834],[-12.124887,13.994727],[-11.927716,13.422075],[-11.553398,13.141214],[-11.467899,12.754519],[-11.513943,12.442988],[-11.658301,12.386583],[-12.203565,12.465648],[-12.278599,12.35444],[-12.499051,12.33209],[-13.217818,12.575874],[-13.700476,12.586183],[-15.548477,12.62817],[-15.816574,12.515567],[-16.147717,12.547762],[-16.677452,12.384852],[-16.841525,13.151394],[-15.931296,13.130284],[-15.691001,13.270353],[-15.511813,13.27857],[-15.141163,13.509512],[-14.712197,13.298207],[-14.277702,13.280585],[-13.844963,13.505042],[-14.046992,13.794068],[-14.376714,13.62568],[-14.687031,13.630357],[-15.081735,13.876492],[-15.39877,13.860369],[-15.624596,13.623587],[-16.713729,13.594959]]]}}]}, {
    pane:'mpFallback', interactive:false, style:{color:'#7baac8',weight:1.5,fillColor:'#f2f8fc',fillOpacity:1}
  }).addTo(senegalMap);
  const countryView = () => senegalMap.fitBounds(outline.getBounds(), {padding:[28,28],maxZoom:7});
  countryView();
  document.getElementById('map-reset-view').addEventListener('click',countryView);
  senegalMap.attributionControl.addAttribution('Contour : Natural Earth (aperçu)');

  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Esri, HERE, Garmin, © OpenStreetMap',
    maxZoom: 16
  }).addTo(senegalMap);
  updateMapUpdatedBadge();
  renderRegionDetail(SENEGAL_REGIONS[0], false);
  renderMapMarkers();
  renderMapLegend();
}

document.querySelectorAll('.map-filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    mapThemeFilter = btn.dataset.mtheme;
    document.querySelectorAll('.map-filter-btn').forEach(b => {
      const active = b.dataset.mtheme === mapThemeFilter;
      b.className = active
        ? 'map-filter-btn shrink-0 snap-start inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-un-500 text-white transition-colors'
        : 'map-filter-btn shrink-0 snap-start inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-un-200 text-slate-700 hover:bg-un-50 transition-colors';
    });
    const first = SENEGAL_REGIONS.find(r => getMatchingOrgs(r).length > 0);
    renderRegionDetail(first || SENEGAL_REGIONS.find(r => r.id === selectedRegionId) || SENEGAL_REGIONS[0], false);
    renderMapMarkers();
  });
});

document.querySelectorAll('.map-status-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    mapStatusFilter = btn.dataset.mstatus;
    document.querySelectorAll('.map-status-btn').forEach(b => {
      const active = b.dataset.mstatus === mapStatusFilter;
      b.className = active
        ? 'map-status-btn px-3 py-1 rounded-lg text-[11px] font-semibold bg-un-900 text-white transition-colors'
        : 'map-status-btn px-3 py-1 rounded-lg text-[11px] font-semibold bg-white border border-un-200 text-un-800 hover:bg-un-50 transition-colors';
    });
    const first = SENEGAL_REGIONS.find(r => getMatchingOrgs(r).length > 0);
    renderRegionDetail(first || SENEGAL_REGIONS.find(r => r.id === selectedRegionId) || SENEGAL_REGIONS[0], false);
    renderMapMarkers();
  });
});

// --- Étude de cas "Bonne pratique" (PDF filtré par région & thématique + contrepartie formulaire) ---
let downloadMode = 'pdf';

function populateDlPdfRegions() {
  const sel = document.getElementById('dl-pdf-region');
  if (!sel) return;
  sel.innerHTML = `<option value="all">Toutes les 14 régions du Sénégal</option>` +
    SENEGAL_REGIONS.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
}
populateDlPdfRegions();

function openDownloadGate(mode) {
  downloadMode = mode === 'csv' ? 'csv' : 'pdf';
  const modal = document.getElementById('db-dl-modal');
  const scopeBox = document.getElementById('dl-pdf-scope-box');
  const titleEl = modal.querySelector('[data-i18n="db_modal_title"]');
  const subEl = modal.querySelector('[data-i18n="db_modal_sub"]');
  const btnText = modal.querySelector('[data-i18n="db_btn_submit"]');
  document.getElementById('dl-themes-err').classList.add('hidden');
  if (downloadMode === 'pdf') {
    scopeBox.classList.remove('hidden');
    document.getElementById('dl-pdf-region').value = selectedRegionId || 'all';
    document.getElementById('dl-pdf-theme').value = mapThemeFilter || 'all';
    if (titleEl) titleEl.textContent = 'Télécharger le PDF « Bonne pratique »';
    if (subEl) subEl.textContent = 'Renseignez vos informations pour obtenir le document PDF correspondant à la région et à la thématique choisies.';
    if (btnText) btnText.textContent = 'Valider & Télécharger (PDF)';
  } else {
    scopeBox.classList.add('hidden');
    if (titleEl) titleEl.textContent = 'Télécharger la base de données';
    if (subEl) subEl.textContent = 'Renseignez vos informations pour accéder au fichier CSV complet des 14 régions du Sénégal.';
    if (btnText) btnText.textContent = 'Valider & Télécharger (CSV)';
  }
  modal.classList.remove('hidden');
}

function downloadCaseStudyPdf(scopeRegionId, scopeTheme) {
  const targetRegions = (!scopeRegionId || scopeRegionId === 'all')
    ? SENEGAL_REGIONS
    : SENEGAL_REGIONS.filter(r => r.id === scopeRegionId);
  const filteredTheme = scopeTheme && scopeTheme !== 'all' ? scopeTheme : null;

  const entries = [];
  let totOng = 0, totDon = 0, totPrep = 0;
  targetRegions.forEach(r => {
    const orgs = (r.orgs || []).filter(o => !filteredTheme || o.theme === filteredTheme);
    if (!orgs.length) return;
    const rOng = orgs.reduce((a, o) => a + (Number(o.ongoing) || 0), 0);
    const rDon = orgs.reduce((a, o) => a + (Number(o.done) || 0), 0);
    const rPrep = orgs.reduce((a, o) => a + (Number(o.prep) || 0), 0);
    totOng += rOng; totDon += rDon; totPrep += rPrep;
    entries.push({ region: r, orgs, rOng, rDon, rPrep });
  });
  const totAll = totOng + totDon + totPrep;
  const scopeLabel = targetRegions.length === 1 ? `Région : ${targetRegions[0].name}` : 'Toutes les 14 régions du Sénégal';
  const themeLabel = filteredTheme ? `Thématique : ${filteredTheme}` : 'Toutes les thématiques';
  const fileSlug = targetRegions.length === 1 ? targetRegions[0].id : '14_regions_senegal';

  if (window.jspdf && window.jspdf.jsPDF) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.setFillColor(10, 47, 85);
    doc.rect(0, 0, 297, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text(`Mediapopuli — Étude de cas & Bonnes pratiques`, 14, 11);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`${scopeLabel}  •  ${themeLabel}  •  Mis à jour : ${mapLastUpdated}`, 14, 18);
    doc.setFontSize(9);
    doc.text(`Total : ${totAll} projets  |  En cours : ${totOng}  |  Achevés : ${totDon}  |  En préparation : ${totPrep}`, 14, 24);

    const bodyRows = entries.map(e => [
      e.region.name,
      e.orgs.map(o => `${o.name} (${o.theme})`).join('\n'),
      `${e.rOng} / ${e.rDon} / ${e.rPrep}`,
      e.orgs.map(o => `${o.beneficiaries}${o.analysis ? ' — ' + o.analysis : ''}`).join(' '),
      e.orgs.map(o => o.impacts).join(' '),
      e.orgs.map(o => o.challenges).join(' '),
      e.region.caseStudy
    ]);

    if (typeof doc.autoTable === 'function') {
      doc.autoTable({
        startY: 34,
        head: [['Région', 'Structures & Thématiques', 'Cours/Ach./Prép.', 'Bénéficiaires & Analyse', 'Impacts & Réalisations', 'Défis', 'Bonne pratique']],
        body: bodyRows.length ? bodyRows : [['—', 'Aucun projet ne correspond à ce filtre.', '0 / 0 / 0', '—', '—', '—', '—']],
        styles: { fontSize: 7.2, cellPadding: 2.3, textColor: [15, 23, 42], overflow: 'linebreak' },
        headStyles: { fillColor: [56, 152, 236], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [241, 248, 254] },
        columnStyles: {
          0: { cellWidth: 21, fontStyle: 'bold' },
          1: { cellWidth: 42 },
          2: { cellWidth: 22, halign: 'center' },
          3: { cellWidth: 48 },
          4: { cellWidth: 48 },
          5: { cellWidth: 42 },
          6: { cellWidth: 46 }
        }
      });
    }
    doc.save(`mediapopuli_bonne_pratique_${fileSlug}.pdf`);
    return;
  }

  // Fallback printable HTML if jsPDF CDN is unreachable
  const htmlRows = entries.map(e => `
    <tr>
      <td style="font-weight:bold;border:1px solid #bae2f7;padding:6px;">${e.region.name}</td>
      <td style="border:1px solid #bae2f7;padding:6px;">${e.orgs.map(o => `${o.name} (${o.theme})`).join('<br>')}</td>
      <td style="border:1px solid #bae2f7;padding:6px;text-align:center;">${e.rOng} / ${e.rDon} / ${e.rPrep}</td>
      <td style="border:1px solid #bae2f7;padding:6px;">${e.orgs.map(o => o.beneficiaries).join(' • ')}</td>
      <td style="border:1px solid #bae2f7;padding:6px;">${e.orgs.map(o => o.impacts).join(' ')}</td>
      <td style="border:1px solid #bae2f7;padding:6px;">${e.orgs.map(o => o.challenges).join(' ')}</td>
      <td style="border:1px solid #bae2f7;padding:6px;">${e.region.caseStudy}</td>
    </tr>`).join('');
  const w = window.open('', '_blank');
  if (w) {
    w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Mediapopuli - Étude de cas PDF</title></head><body style="font-family:Arial,sans-serif;padding:20px;color:#083a54;"><h1 style="margin:0 0 6px;">Mediapopuli — Étude de cas &amp; Bonnes pratiques</h1><p style="font-size:12px;margin:0 0 14px;">${scopeLabel} • ${themeLabel} • Mis à jour le ${mapLastUpdated} • Total : ${totAll} projets (En cours: ${totOng}, Achevés: ${totDon}, Préparation: ${totPrep})</p><table style="border-collapse:collapse;width:100%;font-size:11px;"><thead><tr style="background:#009edb;color:#fff;"><th style="padding:6px;border:1px solid #009edb;">Région</th><th style="padding:6px;border:1px solid #009edb;">Structures &amp; Thématiques</th><th style="padding:6px;border:1px solid #009edb;">Cours / Ach. / Prép.</th><th style="padding:6px;border:1px solid #009edb;">Bénéficiaires</th><th style="padding:6px;border:1px solid #009edb;">Impacts</th><th style="padding:6px;border:1px solid #009edb;">Défis</th><th style="padding:6px;border:1px solid #009edb;">Bonne pratique</th></tr></thead><tbody>${htmlRows}</tbody></table></body></html>`);
    w.document.close();
    w.print();
  }
}

document.getElementById('download-case-pdf-btn').addEventListener('click', () => openDownloadGate('pdf'));
document.getElementById('card-download-pdf-btn').addEventListener('click', () => openDownloadGate('pdf'));

initSenegalMap();

// --- Base de données téléchargeable CSV & PDF (Contrepartie Prénom, Nom, E-mail & Centres d'intérêt) ---
function downloadSenegalCsv() {
  const headers = ['Region', 'Latitude', 'Longitude', 'Structure_ONG', 'Thematique', 'Projets_En_Cours', 'Projets_Acheves', 'Projets_En_Preparation', 'Total_Projets', 'Statut', 'Beneficiaires', 'Analyse_et_Donnees', 'Impacts_et_Realisations', 'Defis_Locaux', 'Etude_de_cas_Bonne_pratique', 'Derniere_Mise_A_Jour'];
  const esc = v => '"' + String(v || '').replace(/"/g, '""') + '"';
  const rows = [];
  SENEGAL_REGIONS.forEach(r => {
    (r.orgs || []).forEach(o => {
      const ong = Number(o.ongoing) || 0;
      const don = Number(o.done) || 0;
      const prep = Number(o.prep) || 0;
      rows.push([r.name, r.lat, r.lng, o.name, o.theme, ong, don, prep, ong + don + prep, statusSummaryText(ong, don, prep), o.beneficiaries, o.analysis, o.impacts, o.challenges, r.caseStudy, mapLastUpdated].map(esc).join(','));
    });
  });
  const csv = '﻿' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'mediapopuli_base_donnees_14_regions_senegal.csv';
  a.click();
  URL.revokeObjectURL(url);
}

document.getElementById('open-db-dl-btn').addEventListener('click', () => openDownloadGate('csv'));
document.getElementById('close-db-dl-modal').addEventListener('click', () => {
  document.getElementById('db-dl-modal').classList.add('hidden');
});
document.getElementById('db-dl-form').addEventListener('submit', async e => {
  e.preventDefault();
  const firstName = document.getElementById('dl-firstname').value.trim();
  const lastName = document.getElementById('dl-lastname').value.trim();
  const email = document.getElementById('dl-email').value.trim();
  const interest = document.getElementById('dl-interest').value.trim();
  const checkedThemes = [...document.querySelectorAll('input[name="dl_themes"]:checked')].map(el => el.value);
  const errEl = document.getElementById('dl-themes-err');
  if (!checkedThemes.length) {
    errEl.classList.remove('hidden');
    return;
  }
  errEl.classList.add('hidden');

  let scope = '14 régions (CSV)';
  const scopeRegionId = document.getElementById('dl-pdf-region').value;
  const scopeTheme = document.getElementById('dl-pdf-theme').value;
  if (downloadMode === 'pdf') {
    const regName = scopeRegionId === 'all' ? '14 régions' : (SENEGAL_REGIONS.find(r => r.id === scopeRegionId)?.name || scopeRegionId);
    scope = `${regName} • ${scopeTheme === 'all' ? 'Toutes' : scopeTheme}`;
  }

  if(mpContactsEnabled&&!(await mpSendRequest('download',e.currentTarget,{firstName,lastName,email,interest,themes:checkedThemes.join(', '),scope})))return;
  if (downloadMode === 'pdf') {
    downloadCaseStudyPdf(scopeRegionId, scopeTheme);
    showToast(`PDF « Bonne pratique » (${scope}) téléchargé.`);
  } else {
    downloadSenegalCsv();
    showToast(`Base de données CSV téléchargée.`);
  }
  document.getElementById('db-dl-modal').classList.add('hidden');
  e.target.reset();
});


// --- Offres d'emploi ciblées par thématique (trafic & collecte de données) ---
const DEFAULT_JOBS = [
  { id: 'j1', title: 'Chargé(e) de suivi-évaluation & données terrain', org: 'ONG Développement Local (Modèle)', region: 'Dakar', theme: 'Gouvernance locale', contract: 'CDD', deadline: 'À définir' },
  { id: 'j2', title: 'Spécialiste agroécologie & économie sociale', org: 'Programme Rural (Modèle)', region: 'Saint-Louis', theme: 'Agriculture & Économie sociale', contract: 'Consultant', deadline: 'À définir' },
  { id: 'j3', title: 'Coordonnateur(trice) santé communautaire', org: 'Initiative Santé (Modèle)', region: 'Sédhiou', theme: 'Santé', contract: 'CDD', deadline: 'À définir' },
  { id: 'j4', title: 'Consultant(e) accès à l\'eau & résilience', org: 'Réseau Hydraulique (Modèle)', region: 'Kaffrine', theme: "Accès à l'eau", contract: 'Consultant', deadline: 'À définir' },
  { id: 'j5', title: 'Chargé(e) inclusion & droits humains', org: 'Association Citoyenne (Modèle)', region: 'Louga', theme: 'Handicap', contract: 'CDD', deadline: 'À définir' },
  { id: 'j6', title: 'Responsable tourisme durable & patrimoine', org: 'Collectivité & Culture (Modèle)', region: 'Fatick', theme: 'Tourisme & Culture', contract: 'Stage', deadline: 'À définir' }
];
state.jobs = [...DEFAULT_JOBS];
let jobThemeFilter = 'all';

function renderJobs() {
  const grid = document.getElementById('jobs-grid');
  if (!grid) return;
  const list = state.jobs.filter(j => jobThemeFilter === 'all' || j.theme === jobThemeFilter);
  if (!list.length) {
    grid.innerHTML = '<div class="col-span-full text-center py-8 bg-un-50/50 rounded-2xl border border-un-100 text-sm text-slate-500">Aucune offre disponible pour cette thématique.</div>';
    return;
  }
  grid.innerHTML = list.map(j => `
    <article class="bg-un-50/40 rounded-2xl border border-un-100 p-4 flex flex-col justify-between gap-3 hover:border-un-500 transition-colors">
      <div class="space-y-2">
        ${mpImageUrl(j.image)?`<img class="mp-job-cover" src="${mpImageAttr(j.image)}" alt="${mpEscape(j.title)}" loading="lazy"/>`:''}
        <div class="flex items-center justify-between gap-2">
          <span class="px-2 py-0.5 rounded-full bg-un-100 text-un-800 text-[10px] font-bold">${mpEscape(j.theme)}</span>
          <span class="text-[10px] font-bold uppercase text-un-600">${mpEscape(j.contract)}</span>
        </div>
        <h3 class="font-bold text-un-900 text-sm leading-snug">${mpEscape(j.title)}</h3>
        <p class="text-xs text-slate-600">${mpEscape(j.org)} • <strong>${mpEscape(j.region)}</strong></p>
      </div>
      <div class="flex items-center justify-between gap-2 pt-2 border-t border-un-100">
        <span class="text-[10px] text-slate-400">Échéance : ${mpEscape(j.deadline)}</span>
        <a href="#/emploi/${encodeURIComponent(j.id)}" data-job-apply="${mpEscape(j.id)}" class="job-apply-trigger px-3 py-1.5 rounded-lg bg-un-500 hover:bg-un-600 text-white text-xs font-semibold transition-colors">${mpEscape((I18N[state.lang] && I18N[state.lang].job_apply_btn) || 'Postuler')}</a>
      </div>
    </article>
  `).join('');
  if (window.lucide) lucide.createIcons();
}

document.querySelectorAll('.job-filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    jobThemeFilter = btn.dataset.jtheme;
    document.querySelectorAll('.job-filter-btn').forEach(b => {
      const active = b.dataset.jtheme === jobThemeFilter;
      b.className = active
        ? 'job-filter-btn shrink-0 snap-start px-3.5 py-1.5 rounded-full text-xs font-semibold bg-un-500 text-white transition-colors'
        : 'job-filter-btn shrink-0 snap-start px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-un-200 text-slate-700 hover:bg-un-50 transition-colors';
    });
    renderJobs();
  });
});

renderJobs();

// Init
renderAdBanner();
renderReports();
renderSocialFeed();
renderRadioStations();
updateQuote();
if (window.lucide) lucide.createIcons();

const MP_TEXT = {
  fr: { form:'Maquette : les informations ne sont ni envoyées ni enregistrées. Utilisez uniquement des données fictives.', payment:'Le paiement sécurisé sera disponible après intégration du prestataire. Ne saisissez aucune donnée bancaire.', submit:'Aperçu validé. Aucun envoi, paiement ou enregistrement réel : le CRM sera raccordé à la prochaine étape.', radioUnavailable:'Aucun flux audio n’est encore configuré pour cette émission.', search:'Rechercher...', preview:'Maquette' },
  en: { form:'Preview: information is neither sent nor saved. Use fictional data only.',payment:'Secure payment will be available after provider integration. Do not enter bank details.',submit:'Preview validated. Nothing was sent, charged or saved.',radioUnavailable:'No audio stream has been configured for this programme.',search:'Search...', preview:'Preview' },
  ar: {form:'معاينة: لا تُرسل المعلومات ولا تُحفظ. استخدم بيانات وهمية فقط.',payment:'سيكون الدفع متاحاً بعد ربط مزود الخدمة. لا تدخل بياناتك المصرفية.',submit:'تم التحقق من المعاينة. لم يتم إرسال أو حفظ أي بيانات أو إجراء أي دفع.',radioUnavailable:'لم يتم إعداد بث صوتي لهذا البرنامج بعد.',search:'بحث...',preview:'معاينة'},
  es: {form:'Vista previa: los datos no se envían ni se guardan. Utiliza solo datos ficticios.',payment:'El pago estará disponible al integrar el proveedor. No introduzcas datos bancarios.',submit:'Vista previa validada. No se ha enviado, cobrado ni guardado nada.',radioUnavailable:'Aún no hay una fuente de audio configurada para este programa.',search:'Buscar...',preview:'Vista previa'}
};
function mpText(k) { return (MP_TEXT[state.lang] || MP_TEXT.fr)[k] || MP_TEXT.fr[k]; }
function mpField(id){return document.getElementById(id)?.value?.trim()||'';}
async function mpSendRequest(kind,form,payload){
 const button=form.querySelector('button[type=submit]');if(button)button.disabled=true;
 try{
 const res=await fetch('/api/public/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,...payload,consent:form.querySelector('[name=mp-consent]')?.checked===true})});
 const out=await res.json();if(!res.ok)throw Error(out.error||'Envoi impossible');
 showToast('Demande reçue · Réf. '+out.reference);return true;
 }catch(e){showToast(e.message||'Envoi impossible');return false;}finally{if(button)button.disabled=false;}
}
async function previewSubmit(event) {
  event.preventDefault();
  if(!mpContactsEnabled){showToast(mpText('submit'));return;}
  const form=event.currentTarget;let kind,payload;
  if(form.id==='brief-form'){kind='production';payload={organization:mpField('org-name'),email:mpField('org-email'),notes:mpField('org-notes'),theme:mpField('prod-theme'),region:mpField('prod-region'),format:mpField('prod-format'),days:mpField('prod-days'),languages:mpField('prod-langs')};}
  else if(form.id==='ad-booking-form'){kind='advertising';payload={organization:mpField('ad-in-org'),email:mpField('mp-ad-email'),title:mpField('ad-in-title'),url:mpField('ad-in-url'),pack:mpField('ad-in-pack'),paymentPreference:mpField('ad-in-pay')};}
  else if(form.id==='radio-question-form'){kind='radio_question';payload={message:mpField('radio-question-input')};}
  else if(form.id==='donate-form'){kind='donation';payload={email:mpField('don-email'),amount:String(Number(mpField('don-custom'))||state.donAmount),paymentPreference:mpField('don-method')};}
  if(kind&&await mpSendRequest(kind,form,payload)){form.reset();const modal=form.closest('[role=dialog]');if(modal)modal.classList.add('hidden');}
}
function mpEnableContacts(){
  for(const id of ['brief-form','ad-booking-form','radio-question-form','donate-form','db-dl-form']){
   const form=document.getElementById(id);if(!form)continue;
   const note=form.querySelector('[data-preview-note=form]');if(note){note.removeAttribute('data-preview-note');note.textContent='Les informations sont transmises uniquement à l’équipe MediaPopuli pour traiter cette demande. Aucun paiement ni prélèvement n’est effectué.';}
   const label=document.createElement('label');label.className='flex items-start gap-2 text-xs text-slate-600';if(id==='radio-question-form')label.classList.add('shrink-0');
   const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.name='mp-consent';checkbox.required=true;checkbox.style.width='auto';label.append(checkbox,document.createTextNode(id==='radio-question-form'?'J’accepte la transmission.':'J’accepte la transmission de ces informations à MediaPopuli pour traiter ma demande.'));
   const button=form.querySelector('button[type=submit]');if(button)button.before(label);else form.append(label);
  }
  const ad=document.getElementById('ad-booking-form'),email=document.createElement('input');email.id='mp-ad-email';email.type='email';email.required=true;email.maxLength=254;email.placeholder='E-mail de contact';email.className='w-full px-3.5 py-2.5 rounded-xl border border-un-200 text-sm';document.getElementById('ad-in-org').after(email);
  const file=document.getElementById('ad-in-img');file.disabled=true;file.closest('div').insertAdjacentText('beforeend',' Le visuel sera demandé par l’équipe commerciale.');
  ad.querySelector('button[type=submit]').textContent='Envoyer la demande de campagne';
  document.getElementById('donate-form').querySelector('button[type=submit]').textContent='Envoyer une intention de soutien';
}
const modalIds=['donate-modal','ad-modal','db-dl-modal','brief-modal'];
let previousFocus = null;
function closeModal(modal) {
  modal.classList.add('hidden');
}
let currentModal = null;
function syncModals() {
  const next = modalIds.map(id=>document.getElementById(id)).find(el=>!el.classList.contains('hidden')) || null;
  if(next===currentModal) return;
  document.body.classList.toggle('mp-modal-open',!!next);
  if(next) {
    previousFocus = document.activeElement;
    next.querySelector('button')?.focus({preventScroll:true});
  } else if(previousFocus && document.contains(previousFocus)) {
    previousFocus.focus({preventScroll:true});
  }
  currentModal=next;
}
modalIds.forEach(id=>{
  const modal=document.getElementById(id);
  modal.setAttribute('role','dialog');
  modal.setAttribute('aria-modal','true');
  const title=modal.querySelector('h3');
  if(title){if(!title.id)title.id=id+'-title';modal.setAttribute('aria-labelledby',title.id);}
  modal.addEventListener('click',e=>{if(e.target===modal)closeModal(modal);});
  new MutationObserver(syncModals).observe(modal,{attributes:true,attributeFilter:['class']});
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(currentModal)closeModal(currentModal);
    else if(!document.getElementById('radio-popup').classList.contains('hidden'))toggleRadioPopup(false);
    else {document.getElementById('mobile-menu').classList.add('hidden');document.getElementById('mobile-menu-btn').setAttribute('aria-expanded','false');}
  }
  if(e.key==='Tab'&&currentModal){
    const focusables=[...currentModal.querySelectorAll('a[href],button,input,select,textarea,[tabindex="0"]')].filter(x=>!x.disabled && x.getClientRects().length);
    if(focusables.length){const a=focusables[0],b=focusables.at(-1);
      if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus();}
      else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus();}
    }
  }
});
document.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(el=>{
  if(!el.hasAttribute('aria-label') && !document.querySelector('label[for="'+el.id+'"]')) el.setAttribute('aria-label',el.placeholder);
});
document.querySelectorAll('button[id^="close-"]').forEach(el=>{if(!el.hasAttribute('aria-label'))el.setAttribute('aria-label','Fermer');});
document.querySelectorAll('.lang-btn').forEach(el=>el.setAttribute('aria-label',{fr:'Français',en:'English',ar:'العربية',es:'Español'}[el.dataset.lang]));
try { const lang=localStorage.getItem('mp-language'); if(lang&&I18N[lang])applyLanguage(lang); } catch {}


// Dedicated pages in the autonomous preview: each report or offer has a stable hash URL.
const mpHomeMain = document.getElementById('main-content');
const mpDetailMain = document.getElementById('detail-page');
const mpReportDetail = document.getElementById('report-detail');
const mpJobDetail = document.getElementById('job-detail');
const mpNotFoundDetail = document.getElementById('detail-not-found');
let mpOriginalTitle = document.title;
let mpOpenRoute = '';
let mpPreviousHomeScroll = 0;
const jobForm = document.getElementById('job-apply-form');
const cvInput = document.getElementById('ja-cv');
const cvError = document.getElementById('ja-cv-error');
const cvSelection = document.getElementById('ja-cv-selection');
const cvFeedback = document.getElementById('ja-feedback');
let cvErrorKey = '';
const mpDetailText = k => I18N[state.lang]?.[k] || I18N.fr[k] || k;
function setDetailText(id,value){document.getElementById(id).textContent=value || '';}
function hideJobFeedback(){cvFeedback.classList.add('hidden');cvFeedback.textContent='';}
function validateCV(){
  const file=cvInput.files?.[0];
  cvErrorKey='';
  if(file) {
    if(!/\.(pdf|doc|docx)$/i.test(file.name))cvErrorKey='job_cv_type';
    else if(file.size===0)cvErrorKey='job_cv_empty';
    else if(file.size>10*1024*1024)cvErrorKey='job_cv_size';
    // File selection is a preview only. The production CRM must validate content server-side.
  }
  const invalid=!!cvErrorKey;
  const message=invalid?mpDetailText(cvErrorKey):'';
  cvInput.setCustomValidity(message);
  cvInput.setAttribute('aria-invalid',String(invalid));
  cvError.textContent=message;
  cvError.classList.toggle('hidden',!invalid);
  cvSelection.classList.toggle('hidden',!file);
  if(file) {
    const size=file.size>=1024*1024 ? (file.size/(1024*1024)).toFixed(1)+(state.lang==='fr'?' Mo':' MB') : Math.max(1,Math.ceil(file.size/1024))+(state.lang==='fr'?' Ko':' KB');
    setDetailText('ja-cv-name',file.name+' · '+size);
  } else setDetailText('ja-cv-name','');
  return !invalid;
}
cvInput.addEventListener('change',()=>{hideJobFeedback();validateCV();});
document.getElementById('ja-cv-remove').addEventListener('click',()=>{cvInput.value='';validateCV();hideJobFeedback();cvInput.focus();});
jobForm.addEventListener('input',hideJobFeedback);
jobForm.addEventListener('submit',async event=>{
  event.preventDefault();
  if(!validateCV() || !jobForm.checkValidity()) {jobForm.reportValidity();return;}
  if(mpApplicationsEnabled){
    const submit=jobForm.querySelector('button[type=submit]');if(submit)submit.disabled=true;
    try{const res=await fetch('/api/public/applications',{method:'POST',body:new FormData(jobForm)});const out=await res.json();if(!res.ok)throw Error(out.error||'Envoi impossible');cvFeedback.textContent='Candidature reçue. Référence : '+out.reference;jobForm.reset();validateCV();}
    catch(e){cvFeedback.textContent=e.message||'Envoi impossible. Réessayez.';}finally{if(submit)submit.disabled=false;}
  }else cvFeedback.textContent=mpDetailText('job_demo_ok');
  cvFeedback.classList.remove('hidden');
  cvFeedback.focus({preventScroll:true});
});
function updateDetailLanguage(){
  // CV validation, title & persistent notices also follow the active interface language.
  if(!mpJobDetail.classList.contains('hidden')){
    validateCV();
    if(!mpApplicationsEnabled&&!cvFeedback.classList.contains('hidden'))cvFeedback.textContent=mpDetailText('job_demo_ok');
  }
  document.querySelectorAll('.mp-breadcrumb').forEach(nav=>nav.setAttribute('aria-label',{fr:"Fil d'Ariane",en:'Breadcrumb',ar:'مسار التنقل',es:'Ruta de navegación'}[state.lang]||"Fil d'Ariane"));
}
function renderReportPage(report){
  setDetailText('report-breadcrumb-title',report.title);
  setDetailText('report-detail-theme',report.theme);
  setDetailText('report-detail-format',report.format);
  setDetailText('report-detail-title',report.title);
  setDetailText('report-detail-excerpt',report.excerpt);
  setDetailText('report-detail-region',report.region);
  setDetailText('report-detail-time',report.readTime);
  const media=document.getElementById('report-detail-media');
  media.replaceChildren();
  if(report.videoUrl){
    const video=document.createElement('video');video.src=mpSafeUrl(report.videoUrl);video.controls=true;video.playsInline=true;video.poster=mpImageUrl(report.image);video.preload='metadata';media.append(video);
  }else if(report.image){
    const img=document.createElement('img');img.src=mpImageUrl(report.image);img.alt=report.title;img.decoding='async';media.append(img);
  }
  document.getElementById('report-detail-figure').classList.toggle('hidden',!report.image&&!report.videoUrl&&report.format!=='Audiovisuel');
  document.getElementById('report-video-note').classList.toggle('hidden',!(report.format==='Audiovisuel'&&!report.videoUrl));
  const body=document.getElementById('report-detail-body');body.replaceChildren();
  (Array.isArray(report.body)?report.body:[report.body||'']).filter(Boolean).forEach(paragraph=>{const node=document.createElement('p');node.textContent=paragraph;body.append(node);});
  document.title=report.title+' | MediaPopuli';
}
function renderJobPage(job){
  setDetailText('job-detail-title',job.title);
  setDetailText('job-detail-org',job.org);
  setDetailText('job-detail-region',job.region);
  setDetailText('job-detail-contract',job.contract);
  setDetailText('job-detail-theme',job.theme);
  setDetailText('job-detail-deadline',job.deadline);
  mpOptionalImage(document.getElementById('job-detail-org'),'mp-job-detail-cover',job.image,job.title);
  const desc=document.getElementById('job-detail-description');desc.textContent=job.description||'';desc.classList.toggle('hidden',!job.description);
  const source=document.getElementById('job-detail-external');
  const sourceUrl=mpSafeUrl(job.applyUrl||state.defaultJobsRedirectUrl||'');
  source.classList.toggle('hidden',!/^https?:\/\//i.test(sourceUrl));if(/^https?:\/\//i.test(sourceUrl))source.href=sourceUrl;else source.removeAttribute('href');
  jobForm.reset();cvInput.value='';validateCV();hideJobFeedback();
  document.getElementById('ja-job-id').value=job.id;
  document.title=job.title+' | MediaPopuli';
}
function closeDetailMedia(){
  document.querySelectorAll('#report-detail-media video').forEach(video=>{video.pause();video.removeAttribute('src');video.load();});
  document.getElementById('report-detail-media').replaceChildren();
}
function renderDetailRoute(){
  const hash=location.hash;
  const route=hash.match(/^#\/(reportage|emploi)\/([^/?#]+)$/);
  const entering=!!route;
  if(!entering){
    if(!mpOpenRoute)return;
    closeDetailMedia();
    jobForm.reset();cvInput.value='';validateCV();hideJobFeedback();
    mpHomeMain.classList.remove('hidden');
    mpDetailMain.classList.add('hidden');
    mpOpenRoute='';
    document.title=mpOriginalTitle;
    requestAnimationFrame(()=>{
      if(senegalMap)senegalMap.invalidateSize({pan:false});
      const section=document.getElementById(hash.slice(1));
      if(section) section.scrollIntoView({block:'start',behavior:'instant'});
      else window.scrollTo({top:mpPreviousHomeScroll,behavior:'instant'});
    });
    return;
  }
  if(hash===mpOpenRoute)return;
  if(!mpOpenRoute)mpPreviousHomeScroll=window.scrollY;
  closeDetailMedia();
  jobForm.reset();cvInput.value='';validateCV();hideJobFeedback();
  mpOpenRoute=hash;
  mpHomeMain.classList.add('hidden');
  mpDetailMain.classList.remove('hidden');
  mpReportDetail.classList.add('hidden');mpJobDetail.classList.add('hidden');mpNotFoundDetail.classList.add('hidden');
  let id;try{id=decodeURIComponent(route[2]);}catch{id='';}
  const item=(route[1]==='reportage'?state.reports:state.jobs).find(item=>String(item.id)===id);
  let heading;
  if(!item){mpNotFoundDetail.classList.remove('hidden');document.title=mpDetailText('detail_missing')+' | MediaPopuli';heading=document.getElementById('detail-not-found-title');}
  else if(route[1]==='reportage'){mpReportDetail.classList.remove('hidden');renderReportPage(item);heading=document.getElementById('report-detail-title');}
  else {mpJobDetail.classList.remove('hidden');renderJobPage(item);heading=document.getElementById('job-detail-title');}
  document.getElementById('mobile-menu').classList.add('hidden');
  document.getElementById('mobile-menu-btn').setAttribute('aria-expanded','false');
  window.scrollTo({top:0,behavior:'instant'});
  heading?.focus({preventScroll:true});
  updateDetailLanguage();
  if(window.lucide)lucide.createIcons();
}
window.addEventListener('hashchange',renderDetailRoute);
renderDetailRoute();

document.addEventListener("mp-language-change",updateDetailLanguage);
document.querySelector('.skip-link')?.addEventListener('click',event=>{
  if(!mpOpenRoute)return;
  event.preventDefault();
  [mpReportDetail,mpJobDetail,mpNotFoundDetail].find(view=>!view.classList.contains('hidden'))?.querySelector('h1')?.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:'instant'});
});

// Connexion au CRM : un projet non configuré reste explicitement en maquette.
// Les brouillons et données privées ne sont jamais renvoyés par cette API.
async function mpLoadPublished(){
  let res,data;
  try {res=await fetch('/api/public/content',{cache:'no-store'});if(res.status===404)return;data=await res.json();} catch{return;}
  if(data.mode==='preview')return;
  if(!res.ok||data.mode!=='connected'){showToast('Les contenus du CRM sont temporairement indisponibles.');return;}
  const all=Array.isArray(data.items)?data.items:[];
  const items=k=>all.filter(x=>x.kind===k).map(x=>({...x.payload,id:x.slug}));
  state.reports=items('reports');state.jobs=items('jobs');state.socialPosts=items('social');state.tweets=items('tweets');
  state.radioPrograms=items('radio');state.adCampaigns=items('campaigns');state.adIdx=0;state.reportsPage=1;
  const regions=items('regions');SENEGAL_REGIONS.splice(0,SENEGAL_REGIONS.length,...regions);
  SENEGAL_REGIONS.forEach(refreshRegionComputedTotals);
  const defaultRegion=SENEGAL_REGIONS.find(x=>x.id===selectedRegionId)||SENEGAL_REGIONS[0];
  if(defaultRegion)renderRegionDetail(defaultRegion,false);
  else {document.getElementById('map-detail-name').textContent='Aucune région publiée';document.getElementById('map-org-tabs').replaceChildren();['map-detail-total','map-detail-ongoing','map-detail-done','map-detail-prep','map-detail-ngos','map-detail-ngoinfo','map-detail-benef','map-detail-impacts','map-detail-challenges','map-detail-case'].forEach(id=>document.getElementById(id).textContent='—');}
  renderRegionPills();renderMapMarkers();
  const rates=items('rates').find(x=>x.id==='production');if(rates)for(const k of Object.keys(quoteRates))if(Number.isFinite(rates[k])&&rates[k]>=0)quoteRates[k]=rates[k];
  const cfg=items('settings').find(x=>x.id==='website');
  if(cfg){
    if(mpImageUrl(cfg.heroImage))document.getElementById('hero-img-el').src=mpImageUrl(cfg.heroImage);
    if(mpImageUrl(cfg.logo))document.querySelectorAll('[data-mp-logo]').forEach(img=>img.src=mpImageUrl(cfg.logo));
    if(mpImageUrl(cfg.logoIcon)){document.querySelectorAll('[data-mp-logo-icon]').forEach(img=>img.src=mpImageUrl(cfg.logoIcon));document.querySelector('link[rel=icon]')?.setAttribute('href',mpImageUrl(cfg.logoIcon));}
    if(typeof cfg.heroTitle==='string'&&cfg.heroTitle)I18N.fr.hero_title=cfg.heroTitle;
    if(typeof cfg.heroDescription==='string'&&cfg.heroDescription)I18N.fr.hero_desc=cfg.heroDescription;
    if(/^https:\/\/www\.youtube\.com\/embed\//.test(cfg.heroVideo||''))heroVideoUrl=cfg.heroVideo;
    for(const k of ['facebook','instagram','twitter','youtube']){const u=mpSafeUrl(cfg[k]);if(u)document.querySelectorAll('a[aria-label="'+k+'" i]').forEach(a=>a.href=u);}
    if(cfg.mapUpdated){mapLastUpdated=cfg.mapUpdated;updateMapUpdatedBadge();}
    if(cfg.contactEmail)document.getElementById('mp-commercial-email').textContent=cfg.contactEmail;
  }
  items('translations').forEach(o=>{if(Object.hasOwn(I18N,o.lang)&&Object.hasOwn(I18N[o.lang],o.key)&&o.key!=='dir'&&typeof o.value==='string')I18N[o.lang][o.key]=o.value;});
  const seo=items('seo').find(x=>x.id==='home');if(seo&&seo.description)document.querySelector('meta[name=description]')?.setAttribute('content',seo.description);
  if(seo&&seo.title){mpOriginalTitle=seo.title;if(!location.hash.startsWith('#/'))document.title=seo.title;}
  renderAdBanner();renderReports();renderJobs();renderSocialFeed();renderTweets();renderRadioStations();updateQuote();
  if(cfg||items('translations').length)applyLanguage(state.lang);
  // Met à jour la page ouverte si elle dépend d'une fiche publiée.
  if(mpOpenRoute){mpOpenRoute='';renderDetailRoute();}
  mpContactsEnabled=Boolean(data.contacts);if(mpContactsEnabled)mpEnableContacts();
  mpApplicationsEnabled=Boolean(data.applications);
  if(mpApplicationsEnabled){const note=jobForm.querySelector('[data-preview-note]');if(note){note.removeAttribute('data-preview-note');note.textContent='Vos informations et votre CV seront transmis uniquement à l’équipe autorisée à traiter votre candidature. Ne transmettez pas de document d’identité ni de données sensibles non nécessaires.';
    const label=document.createElement('label');label.className='mp-job-field mp-job-field-wide';const check=document.createElement('input');check.type='checkbox';check.name='consent';check.value='yes';check.required=true;check.style.width='auto';label.append(check,document.createTextNode(' J’accepte la transmission de ces informations pour le traitement de cette candidature.'));note.after(label);}}
}
mpLoadPublished();

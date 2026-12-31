# Optional local end-to-end check; run with Playwright and Chromium installed.
import os, time, urllib.request, json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
base=os.environ.get('MP_TEST_URL','http://127.0.0.1:3010')
for i in range(60):
 try:
  urllib.request.urlopen(base+'/api/public/content',timeout=2);break
 except Exception: time.sleep(1)
else: raise RuntimeError('Local server did not start')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH','/tmp/chromium'),args=['--no-sandbox','--ignore-certificate-errors'])
 page=browser.new_page(viewport={'width':1440,'height':900})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/',wait_until='domcontentloaded')
 page.locator('#reports-grid article').first.wait_for()
 assert page.get_by_role('link',name='Administration').get_attribute('href')=='/admin'
 assert page.locator('#reports-grid article').count()==6
 page.get_by_role('button',name='Page 2',exact=True).click()
 assert page.locator('#reports-grid article').count()==1
 page.locator('#reports-grid a').first.click()
 page.locator('#report-detail-title').wait_for()
 assert page.locator('#report-detail-media img').bounding_box()['width']<=310
 page.goto(base+'/#emplois');page.locator('.job-apply-trigger').first.click()
 page.locator('#job-apply-form').wait_for()
 assert page.locator('#ja-cv').count()==1
 assert not page.locator('input[name=consent]').count()
 # Test the actual public adapter using a published feed fixture, no live database.
 items=json.loads((root/'crm/seed.json').read_text())
 report=next(x for x in items if x['kind']=='reports');report['payload']['title']='Titre publié par le CRM <script>test</script>'
 page.route('**/api/public/content',lambda route:route.fulfill(json={'mode':'connected','items':items,'applications':False,'contacts':True}))
 page.goto(base+'/#reportages');page.reload();page.get_by_text('Titre publié par le CRM <script>test</script>',exact=True).wait_for();assert page.locator('#reports-grid script').count()==0
 # Contact request test against a mocked successful server response.
 captured=[]
 page.route('**/api/public/requests',lambda route:(captured.append(route.request.post_data_json),route.fulfill(json={'ok':True,'reference':'TEST1234'},status=201)))
 page.locator('#open-brief-modal-btn').click()
 page.locator('#org-name').fill('Organisation fictive')
 page.locator('#org-email').fill('fiction@example.invalid')
 page.locator('#brief-form input[name=mp-consent]').check()
 page.locator('#brief-form button[type=submit]').click()
 page.wait_for_function("document.querySelector('#brief-form button[type=submit]').disabled===false")
 assert captured and captured[0]['kind']=='production' and captured[0]['consent'] is True
 page.unroute('**/api/public/requests')
 page.unroute('**/api/public/content')
 page.goto(base+'/admin?demo=1',wait_until='networkidle')
 page.wait_for_timeout(1000) # Wait for React hydration before the first click.
 page.get_by_role('heading',name='Bonjour, Responsable').wait_for(timeout=60000)
 page.screenshot(path=str(root.parent/'crm-dashboard.png'))
 # Profile opens like a shopping-cart drawer and is keyboard dismissible.
 page.get_by_role('heading',name='Services du site').wait_for()
 assert page.get_by_role('link',name='Administration').count()==0
 page.get_by_role('button',name='Notifications',exact=True).click()
 page.get_by_role('dialog',name='Notifications').wait_for()
 page.keyboard.press('Escape')
 page.get_by_role('button',name='Messagerie',exact=True).click()
 page.get_by_role('button',name='Nouveau message').click()
 page.get_by_label('Destinataire').select_option('demo-editor')
 page.get_by_label('Objet').fill('Message de test')
 page.get_by_label('Message',exact=True).fill('Texte fictif')
 page.get_by_role('button',name='Envoyer',exact=True).click()
 page.get_by_text('Message de test',exact=True).wait_for()
 page.get_by_role('button',name='Tâches & rédaction',exact=True).click()
 page.get_by_role('button',name='Nouvelle tâche').click()
 page.get_by_label('Titre',exact=True).fill('Tâche de test')
 page.get_by_label('Responsable de la tâche').select_option('demo-editor')
 page.get_by_role('button',name='Créer la tâche').click()
 page.get_by_role('heading',name='Tâche de test').wait_for()
 page.get_by_role('button',name='Médiathèque',exact=True).click()
 page.get_by_role('heading',name='Médiathèque').wait_for()
 page.get_by_role('button',name='Vue d’ensemble',exact=True).click()
 page.get_by_role('button',name='Ouvrir le menu du profil').click()
 drawer=page.get_by_role('dialog',name='Mon compte')
 drawer.wait_for()
 page.wait_for_timeout(350)
 page.screenshot(path=str(root.parent/'crm-profile-drawer.png'))
 page.keyboard.press('Escape')
 assert not drawer.is_visible()
 page.get_by_role('button',name='Ouvrir le menu du profil').click()
 drawer.get_by_role('button',name='Mon profil').click()
 page.get_by_role('heading',name='Mon profil').wait_for()
 page.get_by_role('button',name='Reportages',exact=True).click()
 page.get_by_role('button',name='Modifier',exact=True).first.click()
 page.locator('button',has_text='Importer une image').wait_for()
 page.locator('#field-title').fill('Titre corrigé dans une fiche existante')
 page.get_by_role('button',name='Enregistrer le brouillon').click()
 page.get_by_text('Brouillon enregistré (prévisualisation)').wait_for()
 assert page.get_by_text('Une version est actuellement en ligne',exact=False).count()==1
 page.get_by_role('button',name='Enregistrer et publier').click()
 page.get_by_text('Modifications publiées (prévisualisation)').wait_for()
 page.get_by_role('button',name='Traductions',exact=True).click()
 page.get_by_label('Rechercher un libellé').fill('nav_reports')
 page.get_by_role('button',name='Modifier',exact=True).click()
 assert page.locator('#field-value').input_value()=='Reportages'
 page.locator('#field-value').fill('Nos reportages')
 page.get_by_role('button',name='Enregistrer et publier').click()
 page.get_by_text('Modifications publiées (prévisualisation)').wait_for()
 page.get_by_role('button',name='Vue d’ensemble',exact=True).click()
 page.get_by_role('button',name='Nouveau reportage',exact=True).click()
 page.locator('#field-title').fill('Reportage de validation locale')
 page.locator('#field-region').fill('Dakar')
 page.locator('#field-excerpt').fill('Chapô de test')
 page.locator('#field-body').fill('Premier paragraphe.\n\nDeuxième paragraphe.')
 page.get_by_role('button',name='Enregistrer le brouillon').click()
 page.get_by_text('Brouillon enregistré (prévisualisation)').wait_for()
 page.get_by_role('button',name='Soumettre à validation').click()
 page.get_by_role('button',name='Publier',exact=True).wait_for()
 page.get_by_role('button',name='Publier',exact=True).click()
 page.get_by_text('Statut modifié (prévisualisation)').wait_for()
 page.screenshot(path=str(root.parent/'crm-editor.png'))
 page.get_by_role('button',name='Équipe & permissions',exact=True).click()
 page.get_by_role('heading',name='Référentiel des rôles').wait_for()
 assert page.get_by_text('Responsable recrutement',exact=True).count()>=1
 page.screenshot(path=str(root.parent/'crm-team.png'))
 page.get_by_label('Tester un rôle').select_option('editor')
 assert page.get_by_role('button',name='Équipe & permissions',exact=True).count()==0
 assert page.get_by_role('button',name='Candidatures',exact=True).count()==0
 page.get_by_role('button',name='Nouveau reportage',exact=True).click()
 page.locator('#field-title').fill('Brouillon rédacteur')
 page.locator('#field-region').fill('Thiès')
 page.locator('#field-excerpt').fill('Chapô de test')
 page.locator('#field-body').fill('Paragraphe de test.')
 page.get_by_role('button',name='Enregistrer le brouillon').click()
 page.get_by_role('button',name='Soumettre à validation').click()
 assert page.get_by_role('button',name='Publier',exact=True).count()==0
 page.set_viewport_size({'width':375,'height':812})
 page.get_by_role('button',name='Menu',exact=True).click()
 page.get_by_role('button',name='Vue d’ensemble',exact=True).click()
 assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
 page.wait_for_timeout(350)
 page.screenshot(path=str(root.parent/'crm-mobile.png'))
 assert not errors,errors
 browser.close()
 print('OK : site préservé, contenu publié injecté sans XSS, édition, workflow, rôles, responsive et aucun crash JS')

"""V5 validation and optional real-model inference. RUN_LOCAL_AI=1 enables actual CPU inference."""
import os,sys,time,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from local_ai import LocalAI,schema_for,validate

CAMPAIGN={"hook":"Des rendez-vous bien organisés","audience":"Artisans","angle":"Mettre en scène la prise de rendez-vous.","shots":[{"visual":"Afficher le calendrier.","caption":"Votre agenda","duration":5},{"visual":"Filmer la création d’un rendez-vous.","caption":"Créer un rendez-vous","duration":6},{"visual":"Afficher le rappel.","caption":"Les rappels","duration":6}],"cta":"Découvrir la présentation","review":"Vérifier que les écrans sont lisibles."}
VOICEOVER={"segments":[{"duration":3,"text":"Notre application vous permet de créer un rendez-vous dans votre agenda et de consulter les rappels.","visual":"Filmer le calendrier."},{"duration":6,"text":"Un premier regard sur les rendez-vous.","visual":"Afficher un rendez-vous."},{"duration":5,"text":"Découvrez la présentation.","visual":"Afficher le nom du produit."}],"delivery":"Ton calme et naturel"}
class Validation(unittest.TestCase):
 def test_schema(self):
  for task in ('campaign','voiceover','storyboard','copy'):
   s=schema_for(task);self.assertEqual(s['type'],'object');self.assertFalse(s['additionalProperties'])
  with self.assertRaises(ValueError):schema_for('unsupported')
 def test_campaign(self):
  self.assertEqual(validate(CAMPAIGN,'campaign'),CAMPAIGN)
  raw={k:v for k,v in CAMPAIGN.items() if k!='shots'}
  raw.update(dict(zip(('opening','proof','closing'),CAMPAIGN['shots'])))
  self.assertEqual(validate(raw,'campaign'),CAMPAIGN)
 def test_voiceover_adjusts_short_segment(self):
  out=validate(VOICEOVER,'voiceover');self.assertGreater(out['segments'][0]['duration'],3);self.assertLessEqual(out['segments'][0]['duration'],15)
  self.assertEqual(out['segments'][0]['text'],VOICEOVER['segments'][0]['text'])
 def test_invalid_outputs(self):
  for bad in [None,{},dict(CAMPAIGN,shots=CAMPAIGN['shots'][:2]),dict(CAMPAIGN,hook='\x01 bad'),dict(CAMPAIGN,shots=[{**CAMPAIGN['shots'][0],"duration":True}]*3),dict(CAMPAIGN,shots=[CAMPAIGN['shots'][0]]*3)]:
   with self.assertRaises(ValueError):validate(bad,'campaign')
  with self.assertRaises(ValueError):validate(dict(VOICEOVER,segments=[{**VOICEOVER['segments'][0],"text":"a "*100}]*3),'voiceover')
 def test_invalid_input_rejected_before_provider(self):
  ai=LocalAI()
  for args in [('unknown','Description valide','fr'),('campaign','short','fr'),('campaign','Description valide','es'),('campaign','x'*2201,'fr')]:
   with self.assertRaises(ValueError):ai.generate(*args)
@unittest.skipUnless(os.environ.get('RUN_LOCAL_AI')=='1','Real inference requires local model installation')
class RealInference(unittest.TestCase):
 def test_campaign_and_voiceover_fr_en(self):
  ai=LocalAI()
  try:
   deadline=time.time()+90
   while time.time()<deadline and not ai.status().get('available'):time.sleep(1)
   self.assertTrue(ai.status().get('available'),ai.status())
   brief='Application Rendez-vous pour artisans : calendrier, création de rendez-vous et rappels. Présenter ces fonctionnalités sans ajouter de promesse ni prix.'
   for task,lang in [('campaign','fr'),('voiceover','en')]:
    start=time.monotonic();out=ai.generate(task,brief,lang)
    self.assertTrue(out['model'].startswith('Qwen'))
    self.assertEqual(len(out['result']['shots' if task=='campaign' else 'segments']),3)
    print(task,lang,round(time.monotonic()-start,1),'s:',out)
  finally:ai.close()
if __name__=='__main__':unittest.main()

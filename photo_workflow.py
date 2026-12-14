"""Reviewable photo preparation and gallery acceptance; no language-model calls."""
import json
from pathlib import Path
from engine import photo
from market import report

COPY=json.loads((Path(__file__).parent/'static'/'photo-copy.json').read_text())
class PhotoDetailsError(ValueError):pass

def words(language):return COPY.get(language,COPY['en-IN'])


def append_reply(s,message,reply,language,evidence=None):
    entry={'role':'assistant','text':reply,'language':language}
    if evidence:entry['evidence']=evidence
    s['history']=(s['history']+[{'role':'user','text':message},entry])[-100:]
    s['revision']=s.get('revision',0)+1;s['approval_voice']=False;s['approval_language']=None


def accept(s,bundle,folder,ai,actor,selection='main',details=None):
    w=words(s.get('language','en-IN'));name=bundle['files'][selection]
    if details is not None:
        from intake import clean_name,generic_sell
        if not isinstance(details,dict):raise PhotoDetailsError('Invalid product details.')
        title=details.get('name');description=details.get('description')
        if not isinstance(title,str) or not title.strip() or generic_sell(title) or not clean_name(title):raise PhotoDetailsError(w['name_required'])
        if not isinstance(description,str) or len(description)>1000:raise PhotoDetailsError('Invalid description.')
        view_labels={pack[key].casefold() for pack in COPY.values() for key in ('main','presentation','detail','cutout','original')}
        if description.strip().casefold() in view_labels:raise PhotoDetailsError(w['description_placeholder'])
        s['product']['name']=clean_name(title)
        if description.strip():
            s['product']['description']=description.strip();s['product']['description_source']='photo_review'
        else:s['product'].pop('description',None);s['product'].pop('description_source',None)
    # Pricing/search runs once when the artisan accepts, never on image retakes.
    # Semantic image analysis is separate from pixel enhancement and is not needed here.
    photo(s,name,Path(folder)/name,ai,actor,(2000,2000),False,analyze_image=False)
    kinds=('original',) if selection=='original' else ('main','presentation','detail')
    s['product']['photos']=[{'file':bundle['files'][kind],'kind':kind,'new_angle_generated':False} for kind in kinds]
    s['product']['photo_bundle']=bundle;s.pop('photo_preview',None)
    market=s.get('market') or {};evidence=report(market,s['product']['cost'])
    detail=w['market'].format(low=f"{market['low']:g}",high=f"{market['high']:g}") if market.get('items') else w['no_market'].format(price=f"{round(s['product']['cost']*1.25,2):g}")
    return w['accepted']+' '+detail+' '+w['choose_price'],evidence

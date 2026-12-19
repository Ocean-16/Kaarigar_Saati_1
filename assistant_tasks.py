"""Account-bound task routing. Market questions never change a selling draft."""
import re
from pathlib import Path
import json
import packing_advice
from material_market import research as material_research, report as material_report

COPY = json.loads((Path(__file__).parent/'static'/'task-copy.json').read_text())

def words(s):
    return COPY.get(s.get('language'), COPY['en-IN'])

def task_reply(s, text, evidence=None, *, language=None):
    s['_event']='assistant_task'
    s['_task_language']=language or (s.get('language') if s.get('language') in COPY else 'en-IN')
    if evidence: s['_task_evidence']=evidence
    return text


def sales_summary(s, listings, sales):
    w=words(s)
    units=sum(x.get('quantity',0) for x in sales)
    orders=sum(x.get('orders',0) for x in sales)
    revenue=sum(x['total'] for x in sales)
    if orders:
        template={
            'hi-IN':'सहेजे गए सामान: {listings}। बहीखाते के ऑर्डर: {orders}। कुल बिक्री: ₹{revenue}।',
            'as-IN':'সংৰক্ষিত সামগ্ৰী: {listings}। হিচাপ বহীৰ অৰ্ডাৰ: {orders}। মুঠ বিক্ৰী: ₹{revenue}।',
            'te-IN':'సేవ్ చేసిన ఉత్పత్తులు: {listings}. పుస్తకంలోని ఆర్డర్లు: {orders}. మొత్తం అమ్మకాలు: ₹{revenue}.'
        }.get(s.get('language'),'{listings} saved listings. Daybook orders: {orders}. Total recorded sales: ₹{revenue}.')
    else:
        template=w['stats']
    text=template.format(listings=len(listings),units=units,orders=orders,revenue=f'{revenue:,.2f}')
    text+=' '+(w['no_sales'] if not sales else w['recorded_only'])
    return text


def stats(s, listings, sales, request=''):
    s['active_task']='records'
    s['conversation_mode']='questions'
    if re.search(r'previous (?:products?|sales)|past sales|sales history|check product stats',request):
        s['_navigate']='/listings'
    s.pop('material_request',None)
    return task_reply(s,sales_summary(s,listings,sales))

# Literal task phrases work locally even when the conversation provider is offline.
STATS=re.compile(r'product stats|past sales|previous (?:product|sales)|sales summary|my sales|sales history|sold products|मेरी बिक्री|पुरानी बिक्री|पिछल.*(?:बिक्री|सामान)|বিক্ৰীৰ হিচাপ|আগৰ.*বিক্ৰী|అమ్మకాల వివరాలు|గత అమ్మకాలు',re.I)
MATERIALS=re.compile(r'raw.?material.{0,60}(?:price|cost|rate)|(?:price|cost|rate).{0,60}(?:raw.?material|bamboo|cotton|yarn|clay|jute|silk|wood|thread)|(?:bamboo|cotton|yarn|clay|jute|silk|wood|thread).{0,60}(?:price|cost|rate)|कच्चे माल|(?:बांस|बाँस|धागे|कपास|मिट्टी).{0,40}(?:कीमत|भाव|दाम)|কেঁচামাল|বাঁহৰ দাম|ముడి పదార్థ|వెదురు ధర',re.I)
SELL={'sell a new product','नया सामान बेचना है','নতুন সামগ্ৰী বিক্ৰী কৰিব বিচাৰোঁ','కొత్త వస్తువు అమ్మాలి'}
OTHER={'other questions','another question','अन्य सवाल','অন্য প্ৰশ্ন','ఇతర ప్రశ్నలు'}
ALIASES={
    'bamboo':r'\bbamboo\b|बांस|बाँस|বাঁহ|వెదురు',
    'cotton':r'\bcotton\b|कपास|కాటన్',
    'cotton yarn':r'cotton yarn|सूती धाग|নুতা|పత్తి నూలు',
    'clay':r'\bclay\b|मिट्टी|మట్టి',
    'jute':r'\bjute\b|जूट|মৰাপাট|జనపనార',
    'silk':r'\bsilk\b|रेशम|ৰেচম|పట్టు',
    'wood':r'\bwood\b|लकड़ी|কাঠ|కలప',
    'yarn':r'\byarn\b|धागा|সূতা|నూలు',
}
UNIT=re.compile(r'\b(?:per\s+)?(?:kg|kilograms?|metres?|meters?|litres?|liters?|pieces?|bundles?|tonnes?|grams?)\b|किलो|किलोग्राम|मीटर|কিলো|কেজি|মিটাৰ|కిలో|మీటరు',re.I)
LOCATION=re.compile(r'(?:\bin\b|\bnear\b|\bat\b)\s+([\w .-]{2,65}?)(?:[?!,]|$)|([\w .-]{2,65}?)\s*(?:में|ত|లో)(?:[?!।]|$)',re.I)

def extract_explicit(text):
    result={}
    # Prefer the longer, more specific material phrase.
    for material, pattern in sorted(ALIASES.items(),key=lambda pair:-len(pair[0])):
        if re.search(pattern,text,re.I): result['material']=material;break
    match=UNIT.search(text)
    if match: result['unit']=match[0]
    match=LOCATION.search(text)
    if match: result['location']=(match[1] or match[2]).strip(' .')
    return result


def material_flow(s, text, begin=False):
    s['active_task']='materials'
    s['conversation_mode']='questions'
    w=words(s)
    pending={} if begin else dict(s.get('material_request') or {})
    if begin:
        pending.update(extract_explicit(text))
    else:
        field=pending.pop('awaiting',None)
        if not field: field='material'
        value=text.strip()
        if not value or len(value)>120:
            return task_reply(s,w['material_'+field])
        pending[field]=value
    for field in ('material','unit','location'):
        if not pending.get(field):
            pending['awaiting']=field;s['material_request']=pending
            return task_reply(s,w['material_'+field])
    # Only the three public material search fields leave the server, never account data.
    result=material_research(pending)
    s['material_market']=result;s.pop('material_request',None)
    reply,evidence=material_report(result,pending,w)
    if s['stage']!='chat': reply+=' '+w['draft_kept']
    return task_reply(s,reply,evidence)


def route(s,text,listings,sales,*,continue_pending=True):
    t=text.strip().casefold().rstrip('.!?।')
    if s.get('active_task')!='packaging':
        s.pop('packaging_request',None)
        s.pop('packaging_result',None)
    if s.get('packaging_request') and t in {'cancel','stop packaging','cancel packaging','रद्द','বাতিল','రద్దు'}:
        s.pop('packaging_request',None)
        s['active_task']='questions'
        return task_reply(s,packing_advice.WORDS.get(s.get('language'),packing_advice.WORDS['en-IN'])['cancel'])
    if t in {'cancel material search','stop material search'} or (s.get('material_request') and t in {'cancel','रद्द','বাতিল','రద్దు'}):
        s.pop('material_request',None)
        return task_reply(s,words(s)['search_cancelled'])
    advice=bool(re.search(r'\b(?:improve|increase|boost|tips)\b',t))
    if STATS.search(t) and not advice:
        return stats(s,listings,sales,t)
    resume_phrases={'continue my product','resume my product','continue my draft','resume my draft','सामान की जानकारी जारी रखें','अपना सामान जारी रखें','সামগ্ৰী অব্যাহত ৰাখক','నా వస్తువు కొనసాగించు'}
    resume_phrases.update(pack['resume_label'].casefold() for pack in COPY.values())
    if t in resume_phrases:
        s.pop('packaging_request',None)
        from conversation import resume
        s.pop('material_request',None)
        return resume(s)
    if t in SELL:
        s.pop('packaging_request',None)
        s['active_task']='product'
        s.pop('material_request',None)
        if s['stage']!='chat':
            if s['stage']=='collect:name' and not s['product']:
                s.pop('conversation_mode',None)
                return task_reply(s,words(s)['fields'][0])
            if s.get('conversation_mode')=='questions':
                from conversation import resume
                return resume(s)
            return task_reply(s,words(s)['draft_resume'])
        s.pop('conversation_mode',None)
        s.update(stage='collect:name',product={},market=None,photo_notice=None)
        return task_reply(s,words(s)['fields'][0])
    if t in OTHER:
        s.pop('packaging_request',None)
        s['active_task']='questions'
        s['conversation_mode']='questions'
        s.pop('material_request',None)
        return task_reply(s,words(s)['other_prompt'])
    # A sale description may contain both a material and its making cost.
    # Keep that message in product intake instead of treating it as a market query.
    describing_sale=bool(re.search(r'\b(?:i want to sell|i am selling|sell \d|list my)\b',t))
    explanation=bool(re.search(r'\b(?:why|explain|affect|vary|difference|calculate)\b|क्यों|फर्क|কিয়|ఎందుకు',t))
    if describing_sale:
        s.pop('packaging_request',None)
    if packing_advice.SUPPLIERS.search(t):
        return packing_advice.flow(s,text,begin=True)
    if packing_advice.START.search(t) and (not s.get('packaging_request') or t in {'packaging help','packaging advice','packing advice'}):
        return packing_advice.flow(s,text,begin=True)
    if MATERIALS.search(t) and not describing_sale and not explanation and (not s.get('packaging_request') or re.search(r'raw.?material|कच्चे माल|কেঁচামাল|ముడి పదార్థ',t)):
        s.pop('packaging_request',None)
        return material_flow(s,text,begin=True)
    if continue_pending and s.get('packaging_request'):
        return packing_advice.flow(s,text)
    if continue_pending and s.get('material_request'):
        from conversation import is_question,quick_question
        if is_question(text) or quick_question(text):
            s.pop('material_request',None)
            return None
        return material_flow(s,text)
    return None

"""Explicit test of Amazon India's static Listings Items sandbox. No live endpoint."""
from pathlib import Path
from datetime import datetime, timezone
import os
import re
import requests
from dotenv import dotenv_values

CONFIG=Path(__file__).with_name('.env.amazon')
TOKEN_URL='https://api.amazon.com/auth/o2/token'
SANDBOX='https://sandbox.sellingpartnerapi-eu.amazon.com'
INDIA='A21TJRUUN4KGV'

def sandbox_test():
    if os.getenv('SAATI_DISABLE_AMAZON')=='1':
        return {'ok':False,'message':'Sandbox tests are disabled. Your local preview is ready.'}
    try:
        settings=os.environ if os.getenv('VERCEL')=='1' else dotenv_values(CONFIG,interpolate=False)
    except (OSError,ValueError):
        return {'ok':False,'message':'I couldn’t read the Amazon settings. Your local preview is ready.'}
    form={field:(settings.get('AMAZON_'+field.upper()) or '').strip()
          for field in ('client_id','client_secret','refresh_token')}
    if not all(form.values()):
        return {'ok':False,'message':'Add your Amazon sandbox sign-in details to .env.amazon first.'}
    seller=(settings.get('AMAZON_SANDBOX_SELLER_ID') or '').strip() or 'TESTSELLER'
    if not re.fullmatch('[A-Za-z0-9_-]{1,64}',seller):
        return {'ok':False,'message':'Check the sandbox seller ID in .env.amazon.'}
    try:
        auth=requests.post(TOKEN_URL,data={'grant_type':'refresh_token',**form},
                           allow_redirects=False,timeout=(5,15))
        if auth.status_code!=200:
            return {'ok':False,'message':'Amazon sign-in failed. Check the sandbox details and try again.'}
        token=auth.json().get('access_token')
        if not isinstance(token,str) or not token:
            return {'ok':False,'message':'Amazon did not finish sign-in. Please try again.'}
        # Static success fixture from listingsItems_2021-08-01.json. No artisan data.
        result=requests.put(f'{SANDBOX}/listings/2021-08-01/items/{seller}/GM-ZDPI-9B4E',
            params={'marketplaceIds':INDIA},json={},
            headers={'x-amz-access-token':token,'user-agent':'KarigarSaati/1.0 (Language=Python)',
                     'x-amz-date':datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')},
            timeout=(5,15),allow_redirects=False)
        if result.status_code==429:
            return {'ok':False,'message':'Amazon is busy. Wait a moment before trying again.'}
        if result.status_code in (401,403):
            return {'ok':False,'message':'Check that your sandbox app has access to Amazon listings.'}
        if result.status_code not in (200,202):
            return {'ok':False,'message':'Amazon could not run this sample. Check the sandbox seller ID and app settings.'}
        data=result.json()
        ref=data.get('submissionId')
        if data.get('status')=='ACCEPTED' and isinstance(ref,str) and re.fullmatch('[A-Za-z0-9_-]{1,100}',ref):
            return {'ok':True,'submission_id':ref,'message':'Amazon accepted the sample in its sandbox. Your product is still a local preview.'}
        return {'ok':False,'message':'Amazon did not accept the sample. Your local preview is unchanged.'}
    except (requests.RequestException,ValueError,AttributeError):
        return {'ok':False,'message':'I couldn’t complete the Amazon test. Your preview is safe. Please try again later.'}

from ai_budget import reserve_call
import os, json, re, requests

class LyzrError(RuntimeError):
    def __init__(self, code, status=None):
        self.code = code
        self.status = status
        super().__init__(code)

class Lyzr:
    def __init__(self, *, enabled=True):
        self.enabled=enabled
        self.used=False
        self.key=os.getenv('LYZR_API_KEY','').strip()
        self.agent=os.getenv('LYZR_AGENT_ID','').strip()
        self.url=os.getenv('LYZR_CHAT_URL','https://agent-prod.studio.lyzr.ai/v3/inference/chat/')
        self.upload_url=os.getenv('LYZR_ASSET_UPLOAD_URL','').strip()
        self.asset_field=os.getenv('LYZR_ASSET_CHAT_FIELD','assets')
        self.upload_field=os.getenv('LYZR_ASSET_FILE_FIELD','file')
    @property
    def configured(self): return bool(self.key and self.agent)
    @property
    def ready(self): return self.enabled and self.configured
    def chat(self,sid,prompt,assets=None):
        if not self.ready: raise LyzrError('not_configured')
        if not reserve_call(): raise LyzrError('request_budget')
        self.used=True
        data={'user_id':sid,'agent_id':self.agent,'session_id':self.agent+'-'+sid,'message':prompt}
        if assets: data[self.asset_field]=assets
        try:
            r=requests.post(self.url,json=data,headers={'x-api-key':self.key},timeout=(8,45))
            r.raise_for_status()
        except requests.Timeout as exc:
            raise LyzrError('timeout') from exc
        except requests.HTTPError as exc:
            status=exc.response.status_code if exc.response is not None else None
            code={401:'authentication',403:'authorization',402:'payment_required',429:'rate_limit'}.get(status,'http_error')
            raise LyzrError(code,status) from exc
        except requests.RequestException as exc:
            raise LyzrError('network') from exc
        try:
            envelope=r.json()
        except ValueError as exc:
            raise LyzrError('invalid_envelope') from exc
        out=envelope.get('response') if isinstance(envelope,dict) else None
        if isinstance(out,dict): return json.dumps(out,ensure_ascii=False)
        if not isinstance(out,str) or not out.strip(): raise LyzrError('empty_response')
        return out.strip()
    def image_asset(self,path):
        if not self.ready or not self.upload_url: raise RuntimeError('Image integration not configured')
        with open(path,'rb') as f:
            r=requests.post(self.upload_url,headers={'x-api-key':self.key},files={self.upload_field:('product.jpg',f,'image/jpeg')},timeout=(8,45))
        r.raise_for_status(); data=r.json()
        if isinstance(data,dict) and isinstance(data.get('asset_id'),str): return data['asset_id']
        if isinstance(data,dict) and isinstance(data.get('assets'),list) and data['assets']:
            return data['assets'][0]['asset_id']
        raise ValueError('No asset ID returned')
    def structured(self,sid,prompt):
        raw=self.chat(sid,prompt)
        raw=re.sub(r'^```(?:json)?\s*|\s*```$','',raw.strip(),flags=re.I)
        try:
            data=json.loads(raw)
        except json.JSONDecodeError:
            # Some models emit literal line breaks in a JSON string when listing items.
            # Accept these only as string content, never execute or infer missing fields.
            try: data=json.loads(raw,strict=False)
            except json.JSONDecodeError as exc: raise LyzrError('invalid_json') from exc
        if not isinstance(data,dict): raise LyzrError('invalid_json')
        return data

"""Software authenticator for tests: real ES256 keys, CBOR and signatures."""
import base64
import hashlib
import json
import os
import cbor2
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import hashes


def b64(value): return base64.urlsafe_b64encode(value).decode().rstrip('=')


class TestAuthenticator:
    def __init__(self):
        self.key=ec.generate_private_key(ec.SECP256R1()); self.id=os.urandom(32); self.counter=0

    def register(self,options,origin,uv=True):
        self.handle=options['user']['id']; self.rp=options['rp']['id']
        client=json.dumps({'type':'webauthn.create','challenge':options['challenge'],'origin':origin,'crossOrigin':False}).encode()
        numbers=self.key.public_key().public_numbers()
        cose=cbor2.dumps({1:2,3:-7,-1:1,-2:numbers.x.to_bytes(32,'big'),-3:numbers.y.to_bytes(32,'big')})
        auth=hashlib.sha256(self.rp.encode()).digest()+bytes([0x45 if uv else 0x41])+b'\0'*4+b'\0'*16+len(self.id).to_bytes(2,'big')+self.id+cose
        attestation=cbor2.dumps({'fmt':'none','attStmt':{},'authData':auth})
        return {'id':b64(self.id),'rawId':b64(self.id),'type':'public-key',
                'response':{'clientDataJSON':b64(client),'attestationObject':b64(attestation),'transports':['internal']}}

    def authenticate(self,options,origin,uv=True):
        self.counter+=1
        client=json.dumps({'type':'webauthn.get','challenge':options['challenge'],'origin':origin,'crossOrigin':False}).encode()
        auth=hashlib.sha256(self.rp.encode()).digest()+bytes([0x05 if uv else 0x01])+self.counter.to_bytes(4,'big')
        signature=self.key.sign(auth+hashlib.sha256(client).digest(),ec.ECDSA(hashes.SHA256()))
        return {'id':b64(self.id),'rawId':b64(self.id),'type':'public-key',
                'response':{'clientDataJSON':b64(client),'authenticatorData':b64(auth),'signature':b64(signature),'userHandle':self.handle}}


def register_client(client,base):
    options=client.post(base+'/api/account/options',json={'kind':'register','name':'Test artisan'}).json()
    device=TestAuthenticator()
    response=client.post(base+'/api/account/finish',json={'kind':'register','credential':device.register(options,base)})
    response.raise_for_status()
    assert response.json()['signed_in']
    client.authenticator=device
    return client


def login_client(client,base,device):
    options=client.post(base+'/api/account/options',json={'kind':'login'}).json()
    response=client.post(base+'/api/account/finish',json={'kind':'login','credential':device.authenticate(options,base)})
    response.raise_for_status()
    return response

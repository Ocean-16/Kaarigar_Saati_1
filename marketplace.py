"""Local demo marketplace; live Amazon adapter intentionally fails closed."""
import os, uuid

def publish(product):
    if os.getenv('MARKETPLACE_MODE','demo') != 'demo':
        raise RuntimeError('Live Amazon publishing is not enabled. An authorized seller and validated product-type integration are required.')
    listing_id=uuid.uuid4().hex
    return {'id':listing_id,'mode':'demo','status':'demo_listed','url':'/listing/'+listing_id,'marketplace_url':'/marketplace/product/'+listing_id,'product':dict(product)}

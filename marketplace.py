"""Publish approved listings to Saati's virtual marketplace."""
import os
import uuid

from amazon_sandbox import sandbox_test


class SandboxRejected(Exception):
    """A failed sandbox check leaves the confirmed draft available to retry."""


def publish(product):
    mode = os.getenv('MARKETPLACE_MODE', 'demo')
    if mode not in ('demo', 'amazon_sandbox'):
        raise RuntimeError('Live Amazon publishing is unavailable.')

    listing_id = uuid.uuid4().hex
    listing = {
        'id': listing_id,
        'mode': 'demo',
        'status': 'demo_listed',
        'url': '/listing/' + listing_id,
        'marketplace_url': '/marketplace/product/' + listing_id,
        'product': dict(product),
    }
    if mode == 'amazon_sandbox':
        result = sandbox_test()
        if not result['ok']:
            raise SandboxRejected(result['message'])
        listing['sandbox_approval'] = result
    return listing

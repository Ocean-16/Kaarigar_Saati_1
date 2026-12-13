"""Render only customer-facing fields of a private marketplace preview."""
from html import escape

def esc(value):
    return escape(str(value),quote=True)

def money(price):
    rupees,paise=f'{price:.2f}'.split('.')
    groups=[rupees[-3:]]
    rupees=rupees[:-3]
    while rupees:
        groups.insert(0,rupees[-2:])
        rupees=rupees[:-2]
    return '₹'+','.join(groups)+('' if paise=='00' else '.'+paise)

def preview(item):
    p=item['product']
    name=esc(p['name'])
    img='/photo/'+esc(p['photo'])
    specs=''.join(f'<dt>{label}</dt><dd>{esc(p[key])}</dd>' for key,label in (
        ('material','Material'),('category','Category'),('colour','Colour'),
        ('dimensions','Dimensions'),('weight','Weight'),('method','Technique'),('use','Use')
    ) if p.get(key))
    story=esc(p.get('story',''))
    artisan=esc(item.get('artisan',''))
    maker=''
    if artisan or story:
        heading='Made by '+artisan if artisan else 'The artisan’s story'
        maker=f'<section class="maker"><h2>{heading}</h2><p>{story}</p></section>'
    description=esc(p.get('description') or f"{p['name']} made with {p['material']}.")
    test=item.get('sandbox',{})
    status='Sample accepted' if test.get('ok') else ('Test unsuccessful' if test else 'Sample not tested')
    message=esc(test.get('message','This preview was saved without a sandbox test.'))
    ref=esc(test.get('submission_id',''))
    return f"""
    <nav class="trail"><a href="/listings">← My listings</a><span> / </span>{esc(p['category'])}</nav>
    <div class="simulation"><strong>Marketplace simulation</strong> · Private preview only. No live Amazon listing or real orders.
      <a href="#sandboxDetails">Amazon sandbox · <span id="sampleSummary">{status}</span> ↓</a></div>
    <div class="shop">
      <div class="gallery">
        <button id="zoomPhoto" aria-label="Enlarge product photo"><img src="{img}" alt="{name}"><span>⤢ Enlarge</span></button>
        <div class="angles">
          <button id="fullView" aria-pressed="true"><img src="{img}" alt="">Full photo</button>
          <button id="detailView" aria-pressed="false"><img src="{img}" alt="">Detail</button>
        </div>
      </div>
      <article class="about">
        <div class="eyebrow">KARIGAR SAATI &nbsp; / &nbsp; HANDCRAFTED</div>
        <h1>{name}</h1>
        <div class="price">{money(p['price'])} <small>per item</small></div>
        <p>{description}</p>
        <h2>Product details</h2><dl>{specs}</dl>
        {maker}
      </article>
      <aside class="purchase">
        <strong>In stock · {int(p['quantity'])} available</strong>
        <p>Sample delivery in 5–7 days<br><small>No shipment will be arranged.</small></p>
        <label>Quantity <input id="units" type="number" min="1" max="{int(p['quantity'])}" step="1" value="1" required></label>
        <div class="subtotal">Subtotal <strong id="total" data-paise="{round(p['price']*100)}">{money(p['price'])}</strong></div>
        <button id="cart">Add to Cart</button>
        <button id="buy">Buy Now</button>
        <p class="note">Simulation only · No payment required</p>
        <button id="viewCart" class="subtle" hidden></button>
        <div role="status" id="cartResult"></div>
      </aside>
    </div>
    <section id="sandboxDetails" class="sandbox">
      <div><p class="eyebrow">AMAZON SANDBOX</p>
        <h2 id="amazonStatus">{status}</h2>
        <p id="amazonResult" role="status">{message}</p>
        <small id="reference" {'hidden' if not ref else ''}>Sample submission ID · {ref}</small>
        <p class="note">Amazon receives a fixed test sample. Your photo and product details stay out of this submission.</p>
      </div>
      <button id="testAmazon" class="subtle">Test Amazon connection</button>
    </section>
    <dialog id="photoModal"><form method="dialog"><button>Close</button></form><img src="{img}" alt="{name}"></dialog>
    <dialog id="orderModal">
      <p class="eyebrow">SHOPPING SIMULATION</p>
      <h2>Review demo order</h2><p>{name}</p><p id="orderDetails"></p>
      <p>No payment, shipment or change to your stock.</p>
      <form method="dialog"><button class="subtle" value="cancel">Cancel</button>
      <button id="clearCart" class="subtle" hidden>Clear cart</button> <button id="finishOrder" value="confirm">Simulate order</button></form>
    </dialog>"""

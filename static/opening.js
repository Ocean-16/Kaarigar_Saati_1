(() => {
  const $ = id => document.getElementById(id);
  const dialog = $('opening');
  const voice = $('namaste');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // The loom opens every visit. Rotate the other five crafts across the app.
  const crafts = ['handloom', 'embroidery', 'basket', 'pottery', 'blockprint', 'palmleaf'];
  const assets = ['sualkuchi', 'kutch-gentle', 'khoh-gentle', 'potter', 'bagru', 'odisha'];
  const names = {
    en: ['Silk weaving · Assam', 'Mirror embroidery · Gujarat', 'Bamboo weaving · Meghalaya', 'Terracotta · Tamil Nadu', 'Block printing · Rajasthan', 'Palm-leaf engraving · Odisha'],
    hi: ['रेशम बुनाई · असम', 'शीशे की कढ़ाई · गुजरात', 'बाँस की बुनाई · मेघालय', 'मिट्टी की कला · तमिलनाडु', 'ठप्पा छपाई · राजस्थान', 'ताड़पत्र नक्काशी · ओडिशा'],
    as: ['ৰেচম বোৱা · অসম', 'আইনাৰ সূচীশিল্প · গুজৰাট', 'বাঁহৰ বয়ন · মেঘালয়', 'মৃৎশিল্প · তামিলনাডু', 'ব্লক ছপা · ৰাজস্থান', 'তালপাতৰ খোদাই · ওড়িশা'],
    te: ['పట్టు నేత · అస్సాం', 'అద్దాల ఎంబ్రాయిడరీ · గుజరాత్', 'వెదురు అల్లిక · మేఘాలయ', 'మట్టి కళ · తమిళనాడు', 'బ్లాక్ ప్రింటింగ్ · రాజస్థాన్', 'తాళపత్ర కళ · ఒడిశా']
  };
  function localize() {
    const list = names[document.documentElement.lang.split('-')[0]] || names.en;
    for (const caption of document.querySelectorAll('.craft-origin')) {
      caption.textContent = list[caption.dataset.craft];
    }
  }
  const launch = location.pathname === '/' && (!location.hash || location.hash==='#talk') &&
    (!document.referrer || new URL(document.referrer).origin !== location.origin ||
      performance.getEntriesByType('navigation')[0]?.type === 'reload');
  let index = 0;
  try {
    const previous = crafts.indexOf(localStorage.getItem('saathi.lastCraft'));
    index = launch ? Math.max(0,previous) % (crafts.length - 1) + 1 : Math.max(1, previous);
    if (launch) localStorage.setItem('saathi.lastCraft', crafts[index]);
  } catch { index = 1 + Math.floor(Math.random() * (crafts.length-1)); }

  function draw(target, n) {
    const craft = crafts[n];
    const scene = document.createElement('span');
    scene.className = 'scene ' + craft;
    const img = new Image();
    img.className = 'potter';
    img.alt = '';
    window.animateArtisan?.(scene, img, craft);
    img.src = '/assets/' + assets[n] + '.jpg';
    scene.append(img, $(craft).content.cloneNode(true));
    const caption = document.createElement('span');
    caption.className = 'craft-origin';
    caption.dataset.craft = n;
    target.replaceChildren(scene, caption);
    localize();
  }

  // Only the first welcome gates automatic help. Replaying it won't restart the tour.
  let timeout, completeOpening, stopAnimation;
  const intro = new Promise(resolve => { completeOpening = resolve; });
  const loaded = new Promise(resolve => document.addEventListener('DOMContentLoaded',resolve,{once:true}));
  window.saatiOpeningDone = Promise.all([intro,loaded]).then(async()=>{
    if (!launch || document.hidden || document.body.dataset.hosted) return;
    return window.saatiChooseLanguage();
  });
  function dismiss() {
    if (!dialog.open) return;
    clearTimeout(timeout);
    stopAnimation?.();
    voice.pause();
    dialog.close();
    completeOpening();
  }
  function play() {
    window.saatiStopGuidance?.();
    dialog.showModal();
    const image=new Image();
    image.alt='';
    image.className='potter';
    image.src='/assets/flower-weaver.jpg';
    const mark=$('languageChoice').querySelector('.language-brand path');
    stopAnimation=window.weaveWelcome($('launchArt'),image,mark.getAttribute('d'));
    voice.currentTime = 0;
    voice.volume = .72;
    voice.play().catch(() => {}); // Some browsers require the replay button.
    timeout = setTimeout(dismiss, 3950);
  }
  window.saatiOpeningActive = () => dialog.open;
  window.saatiDismissOpening = dismiss;
  dialog.addEventListener('cancel', dismiss);
  $('skipOpening').onclick = dismiss;
  document.addEventListener('visibilitychange', () => { if (document.hidden) dismiss(); });
  window.addEventListener('pagehide', dismiss);
  document.addEventListener('DOMContentLoaded', () => {
    $('playOpening').onclick = play;
    new MutationObserver(localize).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
    const places = ['entryArt', 'accessArt', 'studioArt', 'marketArt', 'benchArt'];
    function reveal(target) {
      if (!target.firstElementChild) draw(target, 1 + (index - 1 + places.indexOf(target.id)) % (crafts.length - 1));
    }
    if (!window.IntersectionObserver) {
      places.forEach(id => reveal($(id)));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (isIntersecting) reveal(target);
        target.classList.toggle('in-view', isIntersecting);
      }
    });
    places.forEach(id => observer.observe($(id)));
  });
  if (launch && !reduced.matches && !document.hidden) play();
  else completeOpening();
})();

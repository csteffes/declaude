(() => {
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const navButtons = [$('#browse'), $('.toggle')];
  const menuFor = button => document.getElementById(button.getAttribute('aria-controls'));

  function closeNav() {
    for (const button of navButtons) {
      button.setAttribute('aria-expanded', 'false');
      menuFor(button).hidden = true;
    }
    $('.toggle').setAttribute('aria-label','Open navigation');
  }

  for (const button of navButtons) {
    button.addEventListener('click', () => {
      const open = menuFor(button).hidden;
      closeNav();
      if (open) {
        menuFor(button).hidden = false;
        button.setAttribute('aria-expanded','true');
        if (button.matches('.toggle')) button.setAttribute('aria-label','Close navigation');
      }
    });
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link || !event.target.closest('.dropdown, .toggle, .mobile-nav')) closeNav();
    if (link?.closest('dialog') && link.hash && link.origin === location.origin) link.closest('dialog').close();
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.dropdown, .toggle, .mobile-nav')) closeNav();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const trigger = navButtons.find(b=>!menuFor(b).hidden);
    if (trigger) { closeNav(); trigger.focus(); }
  });
  matchMedia('(max-width:760px)').addEventListener('change',closeNav);

  // Mark the current value at a consistent reading position, including after X resizes a post.
  const sections=all('.value');
  const indexLinks=all('.side-index a, #mobile-nav a, #value-menu a');
  const progress=$('.progress');
  let active, ticking=false;
  function updatePosition() {
    const height=document.documentElement.scrollHeight - innerHeight;
    const ratio=Math.max(0,Math.min(scrollY / (height || 1),1));
    progress.style.transform='scaleX('+ratio+')';
    const current=sections.filter(s=>s.getBoundingClientRect().top <= Math.min(260,innerHeight*.35)).pop() || sections[0];
    if (active !== current.id) {
      active=current.id;
      for (const link of indexLinks) {
        if (link.hash==='#'+active) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
    }
    ticking=false;
  }
  function schedule() {
    if (ticking) return;
    ticking=true;
    requestAnimationFrame(updatePosition);
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  if (window.ResizeObserver) new ResizeObserver(schedule).observe(document.body);
  updatePosition();

  // Posts remain regular scrollable HTML, with buttons as an alternative to swiping.
  for(const region of all('.discussion')) {
    const track=$('.post-track',region);
    const cards=all('.post',track);
    const prev=$('.prev',region), next=$('.next',region), count=$('.post-count',region);
    const stride=()=>cards[1].offsetLeft-cards[0].offsetLeft;
    const first=()=>Math.round(track.scrollLeft / (stride() || 1));
    function update() {
      const shown=Math.max(1,Math.round(track.clientWidth / (stride() || 1)));
      const a=Math.max(0,first()), b=Math.min(cards.length,a+shown);
      prev.disabled=track.scrollLeft<2;
      next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-2;
      prev.hidden=next.hidden=shown>=cards.length;
      count.textContent=shown>=cards.length ? cards.length+' posts' :
        (a+1)+(shown>1?'–'+b:'')+' of '+cards.length;
    }
    function move(dir) {
      const target=Math.max(0,Math.min(cards.length-1,first()+dir));
      track.scrollTo({left:target*stride(),behavior:reduced.matches?'instant':'smooth'});
    }
    prev.addEventListener('click',()=>move(-1));
    next.addEventListener('click',()=>move(1));
    track.addEventListener('scroll',update,{passive:true});
    if(window.ResizeObserver) new ResizeObserver(update).observe(track);
    else window.addEventListener('resize',update);
    update();
  }

  const receipts=$('#receipts');
  const results=$('#results');
  const input=$('#search'), sectionFilter=$('#which-value'), kindFilter=$('#which-kind');
  const records=all('.receipt').map(node=>({
    node, type:node.dataset.type, values:node.dataset.values.split(' '),
    text:(node.innerText || node.textContent).toLowerCase()+' '+$('a',node).hostname
  }));
  function filter() {
    const kind=kindFilter.value, section=sectionFilter.value;
    const terms=input.value.toLowerCase().trim().split(/\s+/);
    let hits=0;
    for(const r of records) {
      const rightType = kind==='all' || kind===r.type || (kind==='Documents' && r.type!=='X posts');
      const matches = rightType && (section==='all' || r.values.includes(section)) && terms.every(t=>r.text.includes(t));
      r.node.hidden=!matches;
      if (matches) hits++;
    }
    $('.empty',results).hidden=hits>0;
    $('.results-summary').textContent=hits+' of '+records.length+' receipts';
    results.scrollTop=0;
  }
  function reset(kind='all') {
    input.value='';
    sectionFilter.value='all';
    kindFilter.value=kind;
    filter();
  }
  input.addEventListener('input',filter);
  sectionFilter.addEventListener('change',filter);
  kindFilter.addEventListener('change',filter);
  $('.reset').addEventListener('click',()=>reset());

  function show(dialog) {
    closeNav();
    $('dialog[open]')?.close();
    dialog.showModal();
    dialog.scrollTop=0;
  }
  for (const trigger of all('[data-open]')) {
    trigger.addEventListener('click',()=>{
      const dialog=document.getElementById(trigger.dataset.open);
      if(dialog===receipts) reset(trigger.dataset.kind);
      show(dialog);
      if(dialog===receipts && matchMedia('(pointer:fine)').matches) input.focus();
    });
  }
  for(const dialog of all('dialog')) {
    $('.dismiss',dialog).addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{
      if(e.target !== dialog) return;
      const {left,top,right,bottom}=dialog.getBoundingClientRect();
      if(e.clientX<left || e.clientX>right || e.clientY<top || e.clientY>bottom) dialog.close();
    });
  }

  const share=$('#share'), field=$('#share input'), shareStatus=$('.share-status');
  const toast=$('.notice');
  let timer;
  function showShare(url,title) {
    field.value=url;
    $('#share-heading').textContent=title;
    shareStatus.textContent='';
    const tweet=$('#share-x');
    tweet.hidden=!/^https?:/.test(url) || ['localhost','127.0.0.1'].includes(location.hostname);
    tweet.href='https://twitter.com/intent/tweet?'+new URLSearchParams({text:title,url});
    show(share);
    field.select();
  }
  const locationFor=id=>location.href.split('#')[0]+(id?'#'+id:'');
  $('[data-share]').addEventListener('click',()=>showShare(locationFor(''),'Anthropic vs. Anthropic — Declaude'));
  $('[data-copy]').addEventListener('click',async()=>{
    try {
      await navigator.clipboard.writeText(field.value);
      shareStatus.textContent='Link copied.';
    } catch {
      field.select();
      shareStatus.textContent='Select Copy on your device to copy this link.';
    }
  });
  for(const button of all('[data-permalink]')) {
    button.addEventListener('click',async()=>{
      const id=button.dataset.permalink;
      const url=locationFor(id);
      try {
        await navigator.clipboard.writeText(url);
        clearTimeout(timer);
        toast.textContent='Link copied';
        toast.classList.add('visible');
        timer=setTimeout(()=>toast.classList.remove('visible'),2000);
      } catch { showShare(url,document.getElementById(id+'-title').textContent+' — Declaude'); }
    });
  }
})();

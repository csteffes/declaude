(() => {
  const src = 'https://platform.twitter.com/widgets.js';
  const queued = new WeakSet();
  const attempts = new WeakMap();
  const pending = [];
  let loading;
  let active = 0;
  const limit = 3;

  function cards(root = document) {
    return [...root.querySelectorAll('figure.post[data-tweet-id]')];
  }

  function bounded(promise, ms = 25000) {
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(reject, ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  }

  function widgets() {
    if (window.twttr?.widgets?.createTweet) return Promise.resolve(window.twttr.widgets);
    if (loading) return loading;

    loading = bounded(new Promise((resolve, reject) => {
      // Use the official ready queue, including when another loader is in flight.
      const api = window.twttr ||= {};
      api._e ||= [];
      api.ready ||= callback => api._e.push(callback);
      function ready(twitter) {
        const tools = twitter?.widgets || window.twttr?.widgets;
        if (tools?.createTweet) resolve(tools);
      }
      api.ready(ready);

      const existing = document.querySelector(`script[src="${src}"]`);
      const script = existing || document.createElement('script');
      script.addEventListener('load', () => ready(), { once: true });
      script.addEventListener('error', reject, { once: true });
      if (!existing) {
        script.async = true;
        script.src = src;
        script.charset = 'utf-8';
        document.head.append(script);
      }
    })).catch(error => {
      loading = null;
      throw error;
    });
    return loading;
  }

  function tweetWidth(card) {
    const width = card.clientWidth || card.parentElement?.clientWidth || 350;
    return Math.max(250, Math.min(550, Math.floor(width)));
  }

  async function embed(card) {
    const slot = card.querySelector('.tweet-slot');
    const id = card.dataset.tweetId;
    if (!slot || !/^\d+$/.test(id) || card.classList.contains('is-embedded')) return;

    slot.replaceChildren();
    // Detach this mount on timeout so late callbacks cannot affect the fallback.
    const mount = document.createElement('div');
    try {
      const tools = await widgets();
      if (card.closest('details:not([open])')) {
        queued.delete(card);
        return;
      }
      slot.append(mount);
      const tweet = await bounded(tools.createTweet(id, mount, {
        align: 'center',
        width: tweetWidth(card),
        theme: 'light',
        dnt: true,
        conversation: 'none'
      }));
      if (tweet && mount.contains(tweet)) {
        // Don't hide a readable excerpt if a blocked frame never acquired a size.
        const usable = () => tweet.offsetWidth > 0 && tweet.offsetHeight > 40;
        for (let n = 0; n < 50 && !usable(); n++) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        if (!usable()) { mount.remove(); return; }
        card.classList.add('is-embedded');
        return;
      }
    } catch {
      // The sourced HTML and permanent links are usable without X.
    }
    mount.remove();
    slot.replaceChildren();
  }

  async function embedWithRetry(card) {
    const tries = (attempts.get(card) || 0) + 1;
    attempts.set(card, tries);
    await embed(card);
    if (card.classList.contains('is-embedded')) return true;
    if (tries < 3) {
      queued.delete(card);
      await new Promise(resolve => setTimeout(resolve, 800 * tries));
      enqueue(card);
    }
    return card.classList.contains('is-embedded');
  }

  function pump() {
    while (active < limit && pending.length) {
      const card = pending.shift();
      active++;
      embedWithRetry(card).finally(() => {
        active--;
        pump();
      });
    }
  }

  function enqueue(card) {
    if (!card || card.classList.contains('is-embedded') || queued.has(card)) return;
    if (card.closest('details:not([open])')) return;
    queued.add(card);
    pending.push(card);
    pump();
  }

  function enqueueTrack(track) {
    for (const card of cards(track)) enqueue(card);
  }

  // This opt-in view checks the deployed widgets where the reader is actually
  // browsing. Nothing is logged or sent to a separate monitoring service.
  async function checkAll() {
    const list = cards();
    const report = document.createElement('section');
    report.className = 'wrap embed-report';
    report.innerHTML = `<div class="row"><h2>X embed check</h2>
      <a href="./">Exit check</a></div>
      <p role="status"></p>
      <p>This checks whether X returns a widget with a visible size in this browser.
      Select any post to inspect it in context.</p>
      <details open><summary>Individual posts</summary><ol></ol></details>`;
    document.querySelector('main').prepend(report);
    const results = report.querySelector('ol');
    const status = report.querySelector('[role="status"]');
    const queue = list.map(card => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      const label = document.createElement('span');
      label.textContent = 'Waiting';
      link.href = '#' + card.id;
      link.textContent = card.querySelector('.attribution span').textContent +
        ' · ' + card.querySelector('time').textContent;
      row.append(label,link);
      results.append(row);
      return { card, label };
    });
    let rendered = 0, fallback = 0;
    function update() {
      const left = list.length - rendered - fallback;
      status.textContent = rendered + ' of ' + list.length + ' widgets loaded · ' +
        fallback + ' excerpts · ' + (left ? left + ' pending' : 'Check complete');
    }
    update();
    async function run() {
      while (queue.length) {
        const { card, label } = queue.shift();
        label.textContent = 'Checking';
        for (let n = 0; n < 3 && !card.classList.contains('is-embedded'); n++) {
          await embed(card);
          if (!card.classList.contains('is-embedded') && n < 2) {
            await new Promise(resolve => setTimeout(resolve, 800 * (n + 1)));
          }
        }
        if (card.classList.contains('is-embedded')) {
          rendered++;
          label.textContent = 'Widget';
        } else {
          fallback++;
          label.textContent = 'Excerpt';
        }
        update();
      }
    }
    await Promise.all(Array.from({length:3}, run));
    if (fallback === list.length && !window.twttr?.widgets?.createTweet) {
      status.textContent += '. The X script could not load. Check your browser’s content restrictions.';
    }
  }

  if (new URLSearchParams(location.search).get('check-embeds') === '1') {
    checkAll();
    return;
  }

  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          enqueueTrack(target);
        }
      }, { rootMargin: '500px 0px' })
    : null;

  function schedule(root) {
    for (const track of root.querySelectorAll('.post-track')) {
      if (observer) observer.observe(track);
      else enqueueTrack(track);
    }
  }

  // Horizontal carousels clip later posts; load the whole track once it is near.
  for (const track of document.querySelectorAll('.post-track')) {
    track.addEventListener('scroll', () => enqueueTrack(track), { passive: true });
  }

  document.addEventListener('toggle', event => {
    if (event.target.matches('details[open]')) schedule(event.target);
  }, true);
  schedule(document);
})();

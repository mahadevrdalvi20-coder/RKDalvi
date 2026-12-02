(function () {
  'use strict';
  var root = document.getElementById('rkd-chat');
  if (!root) return;
  root.hidden = false;
  var log = root.querySelector('[data-chat-log]');
  var form = root.querySelector('[data-chat-form]');
  var input = form.querySelector('input');
  var quickBox = root.querySelector('[data-chat-quick]');
  var cbForm = root.querySelector('[data-chat-callback]');
  var cbErr = root.querySelector('[data-cb-error]');
  var fab = root.querySelector('[data-chat-open]');
  var KEY = 'rkd_chat_v1';
  var state = { open: false, messages: [] }; // messages: {role, content, extra}
  var busy = false;

  try { var saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (saved && Array.isArray(saved.messages)) state.messages = saved.messages.slice(-30); } catch (e) { /* ignore */ }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify({ messages: state.messages.slice(-30) })); } catch (e) { /* ignore */ } }

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function safeHref(h) { return /^(\/(?!\/)|https:\/\/wa\.me\/|tel:|https:\/\/www\.google\.com\/maps\/)/.test(h) ? h : '#'; }

  // Plain text with our own paths (/work/x, /contact …) turned into links. Never injects HTML.
  function renderText(container, text) {
    var re = /(\/(?:work|services)\/[a-z0-9-]+|\/(?:contact|work|services|about)\b)/g, last = 0, m;
    while ((m = re.exec(text))) {
      container.appendChild(document.createTextNode(text.slice(last, m.index)));
      var a = el('a', null, m[0]); a.href = m[0]; container.appendChild(a);
      last = m.index + m[0].length;
    }
    container.appendChild(document.createTextNode(text.slice(last)));
  }

  function renderMessage(msg) {
    var row = el('div', 'chat-msg chat-' + (msg.role === 'user' ? 'me' : 'bot'));
    var bubble = el('div', 'chat-bubble');
    renderText(bubble, msg.content);
    row.appendChild(bubble);
    var x = msg.extra || {};
    if (x.cards && x.cards.length) {
      var cards = el('div', 'chat-cards');
      x.cards.forEach(function (c) {
        var a = el('a', 'chat-card'); a.href = safeHref(c.href);
        if (c.img && /^(https:\/\/|\/media\/)/.test(c.img)) { var img = el('img'); img.src = c.img; img.alt = ''; img.loading = 'lazy'; a.appendChild(img); }
        var t = el('span'); t.appendChild(el('strong', null, c.title)); if (c.sub) t.appendChild(el('small', null, c.sub)); a.appendChild(t);
        cards.appendChild(a);
      });
      row.appendChild(cards);
    }
    if (x.actions && x.actions.length) {
      var acts = el('div', 'chat-actions');
      x.actions.forEach(function (ac) {
        var a = el('a', 'chat-action', ac.label); a.href = safeHref(ac.href);
        if (ac.external) { a.target = '_blank'; a.rel = 'noopener'; }
        acts.appendChild(a);
      });
      row.appendChild(acts);
    }
    log.appendChild(row);
  }

  function renderAll() {
    log.innerHTML = '';
    if (!state.messages.length) state.messages.push({ role: 'assistant', content: root.dataset.welcome, extra: { quick: ['Our services', 'See projects', 'Get a quote', 'Contact & timings', 'Request a call back'] } });
    state.messages.forEach(renderMessage);
    var lastBot = state.messages.filter(function (m) { return m.role === 'assistant'; }).pop();
    setQuick(lastBot && lastBot.extra && lastBot.extra.quick);
    log.scrollTop = log.scrollHeight;
  }

  function setQuick(list) {
    quickBox.innerHTML = '';
    (list || []).slice(0, 5).forEach(function (q) {
      var b = el('button', 'chat-chip', q); b.type = 'button';
      b.addEventListener('click', function () { q === 'Request a call back' ? showCallback() : send(q); });
      quickBox.appendChild(b);
    });
  }

  function typing(on) {
    var t = log.querySelector('.chat-typing');
    if (on && !t) { t = el('div', 'chat-msg chat-bot chat-typing'); t.innerHTML = '<div class="chat-bubble"><span></span><span></span><span></span></div>'; log.appendChild(t); log.scrollTop = log.scrollHeight; }
    if (!on && t) t.remove();
  }

  function addBot(data) {
    var msg = { role: 'assistant', content: data.reply || 'Sorry, something went wrong.', extra: { actions: data.actions, cards: data.cards, quick: data.quick } };
    state.messages.push(msg); save(); renderMessage(msg); setQuick(data.quick); log.scrollTop = log.scrollHeight;
    if (data.form === 'callback') showCallback();
  }

  function send(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    var msg = { role: 'user', content: text };
    state.messages.push(msg); save(); renderMessage(msg); setQuick([]);
    input.value = ''; busy = true; typing(true);
    var history = state.messages.map(function (m) { return { role: m.role, content: m.content }; });
    fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ messages: history }) })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (data) { typing(false); addBot(data.reply ? data : { reply: 'Sorry, I could not answer just now. Please call or WhatsApp us.', quick: ['Contact & timings'] }); })
      .catch(function () { typing(false); addBot({ reply: 'You seem to be offline. Please check your connection, or call us.', quick: ['Contact & timings'] }); })
      .then(function () { busy = false; });
  }

  function showCallback() {
    cbForm.hidden = false; quickBox.hidden = true; form.hidden = true; cbErr.textContent = '';
    cbForm.querySelector('input[name=name]').focus();
  }
  function hideCallback() { cbForm.hidden = true; quickBox.hidden = false; form.hidden = false; }
  root.querySelector('[data-cb-cancel]').addEventListener('click', hideCallback);
  cbForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var fd = new FormData(cbForm);
    var body = { name: fd.get('name'), mobile: fd.get('mobile'), city: fd.get('city'), website: fd.get('website'), transcript: state.messages.map(function (m) { return { role: m.role, content: m.content }; }) };
    var btn = cbForm.querySelector('button[type=submit]'); btn.disabled = true;
    fetch('/api/chat/callback', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        btn.disabled = false;
        if (!res.ok) { cbErr.textContent = res.j.error || 'Please check the details.'; return; }
        cbForm.reset(); hideCallback(); addBot({ reply: res.j.reply, quick: ['See projects', 'Our services'] });
      })
      .catch(function () { btn.disabled = false; cbErr.textContent = 'No internet connection. Please try again.'; });
  });

  form.addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });

  function setOpen(open) {
    state.open = open;
    root.classList.toggle('is-open', open);
    fab.setAttribute('aria-expanded', String(open));
    if (open) { renderAll(); setTimeout(function () { if (window.innerWidth > 640) input.focus(); }, 50); }
  }
  fab.addEventListener('click', function () { setOpen(!state.open); });
  root.querySelector('[data-chat-close]').addEventListener('click', function () { setOpen(false); fab.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && state.open) { setOpen(false); fab.focus(); } });
  // Let other buttons on the page open the chat: <a data-open-chat>
  document.addEventListener('click', function (e) { if (e.target.closest('[data-open-chat]')) { e.preventDefault(); setOpen(true); } });
  // Hide the label after a few seconds on phones
  setTimeout(function () { root.classList.add('fab-compact'); }, 6000);

  // "Need help?" bubble: shown once per visit, a few seconds after the page loads
  var teaser = root.querySelector('[data-chat-teaser]');
  var seen = false;
  try { seen = sessionStorage.getItem('rkd_chat_seen') === '1'; } catch (e) { /* ignore */ }
  if (seen || state.messages.length) root.classList.add('seen');
  function markSeen() { root.classList.remove('show-teaser'); root.classList.add('seen'); try { sessionStorage.setItem('rkd_chat_seen', '1'); } catch (e) { /* ignore */ } }
  if (!seen && teaser) {
    setTimeout(function () { if (!state.open) root.classList.add('show-teaser'); }, 3500);
    setTimeout(function () { root.classList.remove('show-teaser'); }, 15000);
    teaser.addEventListener('click', function (e) { if (e.target.closest('[data-teaser-close]')) { markSeen(); return; } markSeen(); setOpen(true); });
  }
  fab.addEventListener('click', markSeen);
})();

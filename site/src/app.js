(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var data = $('sites');
  if (data) browser(JSON.parse(data.textContent));
  filters();
  contact();

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* The browser window at the top: tabs, history, search. Without JavaScript the tiles are normal links. */
  function browser(P) {
    var by = {}; P.forEach(function (p) { by[p.id] = p; });
    var home = 'home', open = [home].concat(P.slice(0, 3).map(function (p) { return p.id; })), active = home, hist = [home], at = 0;
    var tabs = $('tabs'), ntp = $('ntp'), pane = $('projPane'), shot = $('shot'), sp = $('shotpane'), info = $('info'), url = $('url'), live = $('liveLink'), load = $('load'), back = $('back'), fwd = $('fwd'), q = $('q'), tiles = $('tiles');
    var bare = function (u) { return u.replace(/^https?:\/\//, '').replace(/\/$/, ''); };

    function renderTabs() {
      tabs.textContent = '';
      open.forEach(function (id) {
        var p = by[id], w = el('div', 'tabw' + (id === active ? ' on' : '')), b = el('button', 'tab'), f = el('span', 'fav-l', p ? p.name.charAt(0) : 'a');
        b.type = 'button'; b.id = 'tab-' + id; if (id === active) b.setAttribute('aria-current', 'true');
        f.setAttribute('aria-hidden', 'true'); b.append(f, el('span', 't', p ? p.short : 'Aldrin')); b.onclick = function () { go(id); }; w.append(b);
        if (p) { var x = el('button', 'x'); x.type = 'button'; x.setAttribute('aria-label', 'Close ' + p.short); x.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>'; x.onclick = function () { close(id); }; w.append(x); }
        tabs.append(w);
      });
      var a = tabs.querySelector('.on'); if (a) tabs.scrollLeft = a.offsetLeft - tabs.offsetLeft - 20;
    }
    function show(id, anim) {
      active = id; var p = by[id];
      ntp.hidden = !!p; pane.hidden = !p; live.hidden = !p;
      url.textContent = '';
      if (!p) { url.append(el('b', null, bare(url.dataset.home))); }
      else {
        var u = bare(p.url), d = u.split('/')[0];
        url.append(el('b', null, d), u.slice(d.length));
        live.href = p.url; live.setAttribute('aria-label', 'Visit live site: ' + p.name + ' (opens in a new tab)');
        shot.classList.remove('ready'); shot.alt = 'Screenshot of the ' + p.name + ' website'; sp.scrollTop = 0;
        shot.onload = function () { shot.classList.toggle('fit', shot.naturalHeight / shot.naturalWidth * sp.clientWidth < sp.clientHeight); shot.classList.add('ready'); };
        shot.src = '/img/' + p.id + '.webp';
        info.textContent = '';
        var s = el('div', 'site'); s.append(el('h2', null, p.name)); info.append(s, el('p', 'cat', p.where), el('p', null, p.desc));
        var dl = el('dl'); [['Platform', p.platform], ['Industry', p.industry]].concat(p.via ? [['Through', p.via]] : []).forEach(function (r) { dl.append(el('dt', null, r[0]), el('dd', null, r[1])); }); info.append(dl);
        var g = el('div', 'go');
        if (p.case) { var c = el('a', 'btn btn-lime', 'Read the case study'); c.href = '/work/' + p.id + '/'; g.append(c); }
        else { var v = el('a', 'btn btn-lime', 'Visit the live site'); v.href = p.url; v.target = '_blank'; v.rel = 'noopener'; g.append(v); }
        var nx = P[(P.indexOf(p) + 1) % P.length], n = el('button', 'btn btn-ghost', 'Next: ' + nx.short); n.type = 'button'; n.onclick = function () { site(nx.id); }; g.append(n); info.append(g);
      }
      if (anim) { load.classList.remove('go'); void load.offsetWidth; load.classList.add('go'); }
      renderTabs(); back.disabled = at <= 0; fwd.disabled = at >= hist.length - 1;
    }
    function go(id, replay) { if (!replay && id !== active) { hist = hist.slice(0, at + 1); hist.push(id); at = hist.length - 1; } show(id, id !== home); }
    function site(id) { if (open.indexOf(id) < 0) open.push(id); go(id); }
    function close(id) { var i = open.indexOf(id); open.splice(i, 1); hist = hist.filter(function (h) { return h !== id; }); at = Math.min(at, hist.length - 1); if (active === id) go(open[Math.max(0, i - 1)]); else renderTabs(); $('tab-' + active).focus(); }

    back.onclick = function () { if (at > 0) go(hist[--at], true); };
    fwd.onclick = function () { if (at < hist.length - 1) go(hist[++at], true); };
    $('reload').onclick = function () { show(active, true); };
    $('plus').onclick = function () { go(home); q.focus(); };
    tiles.addEventListener('click', function (e) { var a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); site(a.dataset.open); });
    q.addEventListener('input', function () {
      var v = q.value.trim().toLowerCase(), n = 0;
      [].forEach.call(tiles.children, function (li, i) { var hit = v ? li.dataset.k.indexOf(v) > -1 && n < 6 : i < 6; li.hidden = !hit; if (hit) n++; });
      $('nores').hidden = n > 0;
    });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var a = tiles.querySelector('li:not([hidden]) a'); if (a) a.click(); } });
    document.querySelectorAll('button[data-open]').forEach(function (b) { b.hidden = false; b.onclick = function () { site(b.dataset.open); $('top').scrollIntoView(); $('tab-' + b.dataset.open).focus({ preventScroll: true }); }; });
    show(home, false);
  }

  function filters() {
    var box = $('filters'); if (!box) return; box.hidden = false;
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      box.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      document.querySelectorAll('.hgroup').forEach(function (g) { g.hidden = b.dataset.cat !== 'all' && g.dataset.cat !== b.dataset.cat; });
    });
  }

  /* Contact form: same FormSubmit address as the original site. */
  function contact() {
    var form = $('hireForm'); if (!form) return;
    var msg = form.querySelector('.msg'), btn = form.querySelector('button[type=submit]'), type = $('c-type');
    document.querySelectorAll('[data-inquiry]').forEach(function (a) { a.addEventListener('click', function () { type.value = a.dataset.inquiry; }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); msg.className = 'msg'; msg.textContent = ''; var bad = null;
      form.querySelectorAll('[required]').forEach(function (i) { var ok = i.value.trim() && i.checkValidity(); i.setAttribute('aria-invalid', !ok); if (!ok && !bad) bad = i; });
      if (bad) { msg.classList.add('err'); msg.textContent = bad.type === 'email' ? 'Enter a valid email address so I can reply.' : 'Fill in your ' + bad.labels[0].textContent.toLowerCase() + ' to send this.'; bad.focus(); return; }
      var d = {}; new FormData(form).forEach(function (v, k) { d[k] = v; }); if (d._honey) return;
      btn.disabled = true; btn.textContent = 'Sending…';
      fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(d) })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (r) { if (String(r.success) === 'false') throw 0; form.reset(); msg.classList.add('ok'); msg.textContent = 'Message sent. I’ll reply by email.'; })
        .catch(function () { msg.classList.add('err'); msg.textContent = 'The message didn’t send. Email me at ' + form.dataset.email + ' instead.'; })
        .finally(function () { btn.disabled = false; btn.textContent = 'Send message'; });
    });
    form.addEventListener('input', function (e) { e.target.removeAttribute('aria-invalid'); });
  }
})();

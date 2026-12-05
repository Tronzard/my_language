/* Tronzard's List
   One page, three tabs (#nouns, #verbs, #rules). All data lives at the end of index.html in
   <script type="application/json"> blocks: nouns-data, verbs-data, rules-data. */
(function () {
  var $ = function (id) { return document.getElementById(id); };

  // ---------- helpers ----------
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function readData(id) {
    try { return JSON.parse($(id).textContent) || []; } catch (e) { console.error('Could not read #' + id, e); return []; }
  }
  var CHECK = '<span class="check" aria-hidden="true">✓</span>';

  // ---------- nouns ----------
  var GENDER_WORDS = 'der|die|das|den|dem|des|(?:k|m|d|s)?eine?[mnrs]?|ihre?[mnrs]?|unsere?[mnrs]?|eure?[mnrs]?|jede[mnrs]?|diese[mnrs]?|im|ins|am|ans|zum|zur|vom|beim';
  var isGender = new RegExp('^(?:' + GENDER_WORDS + ')$', 'i');
  function artClass(a) { return /^(der|die|das)$/i.test(a) ? 'art art-' + a.toLowerCase() : 'art'; }
  function letterOf(w) { var c = w.noun.charAt(0).toUpperCase(); return { 'Ä': 'A', 'Ö': 'O', 'Ü': 'U' }[c] || c; }

  // gender words in front of the noun get wrapped so a known card can swap them for ___
  function maskedExample(w) {
    var stems = {};
    [w.noun].concat(String(w.plural || '').replace(/^die\s+/i, '').split(/\s+/)).forEach(function (s) {
      if (s.length >= 2) stems[s.slice(0, 4).toLowerCase()] = 1;
    });
    var re = /(^|[^\p{L}])(\p{L}+)(?=\s+(?:\p{Ll}+\s+)?(\p{Lu}[\p{L}-]*))/gu;
    return esc(w.example).replace(re, function (m, pre, art, word) {
      if (!isGender.test(art) || !stems[word.slice(0, 4).toLowerCase()]) return m;
      return pre + '<span class="art">' + art + '</span><span class="blank">___</span>';
    });
  }

  function renderNouns(words, card) {
    var groups = {};
    words.filter(function (w) { return w && w.noun; })
      .sort(function (a, b) { return a.noun.localeCompare(b.noun, 'de'); })
      .forEach(function (w) { (groups[letterOf(w)] = groups[letterOf(w)] || []).push(w); });
    var html = '', nav = '';
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (L) {
      var g = groups[L];
      nav += g ? '<a class="letter" href="#letter-' + L.toLowerCase() + '">' + L + '</a>' : '<span class="letter">' + L + '</span>';
      if (!g) return;
      html += '<section class="group" id="letter-' + L.toLowerCase() + '"><h3 class="letter-head">' + L + '</h3><div class="grid">' +
        g.map(function (w) {
          return '<div ' + card((w.article + '-' + w.noun).toLowerCase().replace(/\s+/g, '-')) + '>' +
            '<div class="word"><span class="' + artClass(w.article) + '">' + esc(w.article) + '</span><span class="blank">___</span> ' + esc(w.noun) + CHECK + '</div>' +
            '<p class="en">' + esc(w.english) + '</p>' +
            '<p class="pl"><b>Plural</b>' + (esc(w.plural) || '–') + '</p>' +
            (w.example ? '<div class="ex"><i>“' + maskedExample(w) + '”</i><span>' + esc(w.exampleEnglish) + '</span></div>' : '') +
            '</div>';
        }).join('') +
        '</div><div class="table-wrap"><table><thead><tr><th>German</th><th>Plural</th><th>English</th><th class="x">Example</th></tr></thead><tbody>' +
        g.map(function (w) {
          return '<tr><td class="w"><span class="' + artClass(w.article) + '">' + esc(w.article) + '</span> ' + esc(w.noun) + '</td>' +
            '<td class="p">' + (w.plural ? 'pl. ' + esc(w.plural) : '–') + '</td>' +
            '<td>' + esc(w.english) + '</td>' +
            '<td class="x">' + (w.example ? '<i>“' + esc(w.example) + '”</i><span>' + esc(w.exampleEnglish) + '</span>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div></section>';
    });
    return { html: html, nav: nav };
  }

  // ---------- verbs ----------
  var PERSONS = [['ich', 'ich'], ['du', 'du'], ['er', 'er/sie/es'], ['wir', 'wir'], ['ihr', 'ihr'], ['sie', 'sie/Sie']];
  var SECTIONS = [
    { type: 'regular', title: 'Regular Verbs', de: 'Regelmäßige Verben', short: 'Regular' },
    { type: 'irregular', title: 'Irregular Verbs', de: 'Unregelmäßige Verben', short: 'Irregular' }
  ];
  function renderVerbs(verbs, card) {
    verbs = verbs.filter(function (v) { return v && v.infinitive; })
      .sort(function (a, b) { return a.infinitive.localeCompare(b.infinitive, 'de'); });
    var html = '', nav = '';
    SECTIONS.forEach(function (s) {
      var g = verbs.filter(function (v) { return (v.type || 'regular') === s.type; });
      if (!g.length) return;
      nav += '<a class="chip" href="#' + s.type + '">' + s.short + ' <small>' + g.length + '</small></a>';
      html += '<section class="group verbs ' + s.type + '" id="' + s.type + '">' +
        '<h2 class="section-head">' + s.title + ' <span>' + s.de + '</span></h2><div class="grid">' +
        g.map(function (v) {
          var p = v.present || {};
          return '<div ' + card(v.infinitive) + '>' +
            '<div class="word">' + esc(v.infinitive) + CHECK + (v.modal ? '<span class="tag">modal</span>' : '') + '</div>' +
            '<p class="en">' + esc(v.english) + '</p>' +
            '<div class="conj">' + PERSONS.map(function (pp) {
              return '<div><span class="pron">' + pp[1] + '</span>' + esc(p[pp[0]] || '–') + '</div>';
            }).join('') + '</div>' +
            '<p class="p2"><b>Partizip II</b><span class="aux">' + esc(v.auxiliary) + '</span><span class="blank">___</span> ' + esc(v.partizip2) +
            (v.note ? '<small>' + esc(v.note) + '</small>' : '') + '</p></div>';
        }).join('') +
        '</div><div class="table-wrap"><table><thead><tr><th>Infinitive</th><th>English</th><th>Present conjugation</th><th>Perfekt form</th></tr></thead><tbody>' +
        g.map(function (v) {
          var p = v.present || {};
          return '<tr><td class="w">' + esc(v.infinitive) + (v.modal ? ' <span class="tag">modal</span>' : '') + '</td>' +
            '<td>' + esc(v.english) + '</td>' +
            '<td class="c">' + PERSONS.map(function (pp) { return esc(p[pp[0]] || '–'); }).join(' / ') + '</td>' +
            '<td>' + esc(v.auxiliary) + ' ' + esc(v.partizip2) + (v.note ? '<small>' + esc(v.note) + '</small>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div></section>';
    });
    return { html: html, nav: nav };
  }


  // ---------- rules (read-only) ----------
  // Rule text may contain simple HTML such as <b>; it comes from this file's own data block.
  var GENDER_HEAD = { masculine: 'g-m', feminine: 'g-f', neuter: 'g-n', plural: 'g-p' };
  function block(b) {
    switch (b.type) {
      case 'rule': return '<p class="r-rule">' + b.text + '</p>';
      case 'note': return '<p class="r-note">' + b.text + '</p>';
      case 'list': return '<ul class="r-list">' + b.items.map(function (i) {
          return '<li>' + i.text + (i.ex ? '<span class="r-ex">e.g. ' + i.ex + '</span>' : '') +
            (i.note ? '<span class="r-sub">' + i.note + '</span>' : '') + '</li>';
        }).join('') + '</ul>';
      case 'steps': return '<ol class="r-steps">' + b.items.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ol>';
      case 'example': return '<div class="r-examples"><b>e.g.</b>' + b.items.map(function (i) { return '<span>' + i + '</span>'; }).join('') + '</div>';
      case 'words': return '<div class="r-words">' + b.items.map(function (w) {
          return '<div><b>' + w[0] + '</b><span>' + w[1] + '</span></div>';
        }).join('') + '</div>';
      case 'table': return '<div class="r-table"><table><thead><tr>' + b.head.map(function (h) {
          return '<th class="' + (GENDER_HEAD[String(h).toLowerCase()] || '') + '">' + h + '</th>';
        }).join('') + '</tr></thead><tbody>' + b.rows.map(function (r) {
          return '<tr>' + r.map(function (c, i) { return i === 0 ? '<th scope="row">' + c + '</th>' : '<td>' + c + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table>' + (b.foot ? '<p class="r-foot">' + b.foot + '</p>' : '') + '</div>';
    }
    return '';
  }
  function cols(s) {
    if (s.cols) return s.cols;
    var bigTable = s.cards.some(function (c) {
      return (c.blocks || []).some(function (b) { return b.type === 'table' && b.head.length > 4; });
    });
    return bigTable ? 2 : 3;
  }
  function renderRules(sections) {
    var html = '', nav = '';
    sections.forEach(function (s) {
      nav += '<a class="chip" href="#rules-' + esc(s.id) + '">' + esc(s.title) + '</a>';
      html += '<section class="group rules" id="rules-' + esc(s.id) + '"><h2 class="section-head">' + esc(s.title) +
        (s.de ? ' <span>' + esc(s.de) + '</span>' : '') + '</h2><div class="r-grid cols-' + cols(s) + '">' +
        s.cards.map(function (c) {
          var span = c.span === 'full' ? ' full' : c.span === 'wide' ? ' wide' : '';
          return '<article class="r-card c-' + esc(c.color || 'blue') + span + '">' +
            '<header>' + (c.badge ? '<span class="r-badge art-' + esc(c.badge) + '">' + esc(c.badge) + '</span>' : '') +
            '<div><h3>' + (c.badge ? esc(c.subtitle || '') : esc(c.title)) + '</h3>' +
            (!c.badge && c.subtitle ? '<p>' + esc(c.subtitle) + '</p>' : '') + '</div>' +
            (c.tip ? '<span class="r-tip" title="Memory tip">' + esc(c.tip) + '</span>' : '') + '</header>' +
            (c.blocks || []).map(block).join('') + '</article>';
        }).join('') + '</div></section>';
    });
    return { html: html, nav: nav };
  }

  // ---------- tabs ----------
  var PAGES = {
    nouns: {
      data: 'nouns-data', key: 'tl-nouns-known', render: renderNouns, unit: 'nouns',
      title: 'German A1 Nouns with Articles',
      lead: 'Every A1 noun with its article, plural and an example sentence. Tap a card once you know its gender: the article turns into a blank so you can test yourself.'
    },
    verbs: {
      data: 'verbs-data', key: 'tl-verbs-known', render: renderVerbs, unit: 'verbs',
      title: 'German A1 Verbs and Conjugations',
      lead: 'A1 verbs with their present-tense forms and Partizip II, split into regular and irregular verbs. Tap a card once you know it: the helper verb (hat / ist) turns into a blank.'
    },
    rules: {
      data: 'rules-data', render: renderRules, unit: 'topics', readOnly: true,
      title: 'German Grammar Rules',
      lead: 'A quick-reference guide to noun genders, article and adjective endings, prepositions, question words and the Partizip II.'
    }
  };
  var page, done = {};

  function show(name) {
    page = PAGES[name] ? name : 'nouns';
    var P = PAGES[page], items = readData(P.data);
    done = P.key ? store.get(P.key, {}) : {};
    document.body.classList.toggle('page-rules', !!P.readOnly);
    var out = P.render(items, function (k) {
      return 'class="card' + (done[k] ? ' done' : '') + '" role="button" tabindex="0" aria-pressed="' + !!done[k] + '" data-key="' + esc(k) + '"';
    });
    $('count').textContent = items.length;
    $('unit').textContent = P.unit;
    $('title').textContent = P.title;
    $('lead').textContent = P.lead;
    $('q').value = '';
    $('q').placeholder = 'Search ' + P.unit;
    $('jump').innerHTML = out.nav;
    $('words').innerHTML = out.html + '<p class="empty hidden" id="empty">No words match your search.</p>';
    document.querySelectorAll('.nav-links a').forEach(function (a) {
      var on = a.dataset.page === page;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = { nouns: 'Nouns', verbs: 'Verbs', rules: 'Rules' }[page] + " · Tronzard's List";
    window.scrollTo(0, 0);
  }
  function route() {
    var h = location.hash.replace('#', '');
    if (PAGES[h]) show(h);
    else if (!page) show('nouns');
    // other hashes are in-page jump targets; leave the tab as it is
  }
  window.addEventListener('hashchange', route);

  // ---------- known cards ----------
  function paint(card) {
    var on = !!done[card.dataset.key];
    card.classList.toggle('done', on);
    card.setAttribute('aria-pressed', on);
  }
  function toggle(card) {
    var k = card.dataset.key;
    if (done[k]) delete done[k]; else done[k] = 1;
    store.set(PAGES[page].key, done);
    paint(card);
  }
  $('words').addEventListener('click', function (e) {
    var card = e.target.closest('.card');
    if (card && !e.target.closest('a')) toggle(card);
  });
  $('words').addEventListener('keydown', function (e) {
    if (e.target.classList.contains('card') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(e.target); }
  });
  window.addEventListener('storage', function (e) {
    if (!PAGES[page].key || e.key !== PAGES[page].key) return;
    done = store.get(e.key, {});
    document.querySelectorAll('.card').forEach(paint);
  });

  // ---------- search ----------
  $('q').addEventListener('input', function () {
    var q = $('q').value.trim().toLowerCase(), any = false;
    document.querySelectorAll('.card, tbody tr').forEach(function (el) {
      el.classList.toggle('hidden', !!q && el.textContent.toLowerCase().indexOf(q) < 0);
    });
    document.querySelectorAll('.group').forEach(function (g) {
      var has = !!g.querySelector('.card:not(.hidden)');
      g.classList.toggle('hidden', !has); any = any || has;
    });
    $('empty').classList.toggle('hidden', any);
  });

  // ---------- List / Cards ----------
  function setView(v) {
    document.body.classList.toggle('view-list', v === 'list');
    document.body.classList.toggle('view-cards', v !== 'list');
    document.querySelectorAll('.views button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.view === v); });
    store.set('tl-view', v);
  }
  document.querySelectorAll('.views button').forEach(function (b) {
    b.addEventListener('click', function () { setView(b.dataset.view); });
  });
  setView(store.get('tl-view', 'cards'));

  // ---------- jump links (no hash change, offset for the sticky bar) ----------
  $('jump').addEventListener('click', function (e) {
    var a = e.target.closest('a'); if (!a) return;
    e.preventDefault();
    var t = document.getElementById(a.getAttribute('href').slice(1)); if (!t) return;
    window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - $('bar').offsetHeight - 8, behavior: 'smooth' });
  });

  // ---------- colour theme ----------
  // The <head> applies the saved theme before paint; this only handles the picker.
  var THEMES = ['sky', 'coffee', 'matcha', 'lavender', 'dark'];
  var tBtn = $('theme-btn'), tMenu = $('theme-menu');
  var tItems = [].slice.call(tMenu.querySelectorAll('button[data-theme]'));
  var darkMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;

  function applyTheme(t) {
    if (THEMES.indexOf(t) < 0) t = 'sky';
    document.documentElement.setAttribute('data-theme', t);
    tItems.forEach(function (b) { b.setAttribute('aria-checked', b.dataset.theme === t); });
  }
  function openMenu(on) {
    tMenu.hidden = !on;
    tBtn.setAttribute('aria-expanded', on);
    if (on) (tMenu.querySelector('[aria-checked="true"]') || tItems[0]).focus();
  }
  applyTheme(document.documentElement.getAttribute('data-theme') || 'sky');

  tBtn.addEventListener('click', function () { openMenu(tMenu.hidden); });
  tMenu.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-theme]'); if (!b) return;
    applyTheme(b.dataset.theme);
    store.set('tl-theme', b.dataset.theme);
    openMenu(false);
    tBtn.focus();
  });
  tMenu.addEventListener('keydown', function (e) {
    var i = tItems.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      tItems[(i + (e.key === 'ArrowDown' ? 1 : -1) + tItems.length) % tItems.length].focus();
    } else if (e.key === 'Tab') openMenu(false);
  });
  document.addEventListener('click', function (e) {
    if (!tMenu.hidden && !e.target.closest('.theme')) openMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !tMenu.hidden) { openMenu(false); tBtn.focus(); }
  });
  window.addEventListener('storage', function (e) { if (e.key === 'tl-theme') applyTheme(store.get('tl-theme', 'sky')); });
  // with no saved choice, follow the system light/dark setting
  if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener('change', function (e) {
    if (!store.get('tl-theme', null)) applyTheme(e.matches ? 'dark' : 'sky');
  });

  // ---------- people online (only works when deployed with api/presence.js) ----------
  // Each open, visible tab pings /api/presence every 30 s; the server counts browsers seen in the last ~70 s.
  // Opened as a local file, or deployed without the API, the badge simply stays hidden.
  (function live() {
    var el = $('live');
    if (!el || !/^https?:$/.test(location.protocol) || !window.fetch) return;
    var id = store.get('tl-id', '');
    if (!/^[a-z0-9]{8,40}$/.test(id)) {
      id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID().replace(/-/g, '')
        : Math.random().toString(36).slice(2) + Date.now().toString(36);
      store.set('tl-id', id);
    }
    var url = '/api/presence?id=' + id, timer = null, fails = 0, dead = false;

    function ping() {
      fetch(url, { method: 'POST', cache: 'no-store' }).then(function (r) {
        if (r.status === 404 || r.status === 501) { dead = true; throw r; }
        if (!r.ok) throw r;
        return r.json();
      }).then(function (d) {
        fails = 0;
        var n = Math.max(1, Number(d.online) || 0); // you are always one of them
        $('live-n').textContent = n;
        el.title = n === 1 ? 'Only you right now' : n + ' people on the site right now';
        el.hidden = false;
      }).catch(function () {
        if (dead || ++fails >= 3) { stop(); el.hidden = true; }
      });
    }
    function start() { if (timer || dead) return; ping(); timer = setInterval(ping, 30000); }
    function stop() { clearInterval(timer); timer = null; }
    function leave() {
      if (!timer) return;
      stop();
      try { navigator.sendBeacon(url + '&leave=1'); } catch (e) {}
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) leave(); else start(); });
    window.addEventListener('pagehide', leave);
    if (!document.hidden) start();
  })();

  route();
})();

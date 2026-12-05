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
  var EXT_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>';
  function extLink(url) {
    return url ? '<a class="ext" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" aria-label="Open word page">' + EXT_ICON + '</a>' : '';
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
          return '<div ' + card((w.article + '-' + w.noun).toLowerCase().replace(/\s+/g, '-')) + '>' + extLink(w.link) +
            '<div class="word"><span class="' + artClass(w.article) + '">' + esc(w.article) + '</span><span class="blank">___</span> ' + esc(w.noun) + CHECK + '</div>' +
            '<p class="en">' + esc(w.english) + '</p>' +
            '<p class="pl"><b>Plural</b>' + (esc(w.plural) || '–') + '</p>' +
            (w.example ? '<div class="ex"><i>“' + maskedExample(w) + '”</i><span>' + esc(w.exampleEnglish) + '</span></div>' : '') +
            '</div>';
        }).join('') +
        '</div><div class="table-wrap"><table><thead><tr><th>German</th><th>Plural</th><th>English</th><th class="x">Example</th><th></th></tr></thead><tbody>' +
        g.map(function (w) {
          return '<tr><td class="w"><span class="' + artClass(w.article) + '">' + esc(w.article) + '</span> ' + esc(w.noun) + '</td>' +
            '<td class="p">' + (w.plural ? 'pl. ' + esc(w.plural) : '–') + '</td>' +
            '<td>' + esc(w.english) + '</td>' +
            '<td class="x">' + (w.example ? '<i>“' + esc(w.example) + '”</i><span>' + esc(w.exampleEnglish) + '</span>' : '') + '</td>' +
            '<td class="l">' + extLink(w.link) + '</td></tr>';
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

  route();
})();

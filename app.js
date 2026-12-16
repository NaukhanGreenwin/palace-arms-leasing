/* Palace Arms - leasing competitive analysis. Data is decrypted client-side from data.enc.json. */
(function () {
  'use strict';
  var D = null;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fmt$ = function (n) { return '$' + Math.round(n).toLocaleString('en-CA'); };
  var fmtP = function (n) { return '$' + Number(n).toFixed(2); };
  var TYPES = ['Studio', '1B', '1B+D', '2B', '2B+D', '3B'];
  var TLAB = { 'Studio': 'Studio', '1B': '1-bed', '1B+D': '1-bed + den', '2B': '2-bed', '2B+D': '2-bed + den', '3B': '3-bed' };

  /* ---------- gate ---------- */
  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  async function decrypt(pw) {
    var enc = await (await fetch('data.enc.json', { cache: 'no-store' })).json();
    var base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(enc.salt), iterations: enc.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(enc.iv) }, key, b64(enc.ct));
    return JSON.parse(new TextDecoder().decode(pt));
  }
  async function unlock(pw, silent) {
    try {
      D = await decrypt(pw.trim().toUpperCase());
      try { sessionStorage.setItem('pa_pw', pw.trim().toUpperCase()); } catch (e) {}
      $('#gate').classList.add('out'); document.body.classList.remove('locked');
      $('#app').hidden = false; render();
    } catch (e) {
      if (!silent) { $('#gate-err').textContent = 'That passcode did not work.'; var c = $('.gate-card'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
    }
  }
  $('#gate-form').addEventListener('submit', function (e) { e.preventDefault(); unlock($('#gate-pw').value); });
  try { var saved = sessionStorage.getItem('pa_pw'); if (saved) unlock(saved, true); } catch (e) {}

  /* ---------- helpers ---------- */
  function countUp(el) {
    var to = parseFloat(el.dataset.to), dec = parseInt(el.dataset.dec || '0', 10), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    var t0 = null, dur = 1500;
    function step(t) {
      if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4), v = to * e;
      el.textContent = pre + (dec ? v.toFixed(dec) : el.dataset.raw ? String(Math.round(v)) : Math.round(v).toLocaleString('en-CA')) + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function observe() {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return; var el = en.target; io.unobserve(el);
        el.classList.add('in');
        $$('[data-to]', el).forEach(countUp);
        if (el.dataset.to) countUp(el);
        if (el.__anim) el.__anim();
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -40px 0px' });
    $$('.rv, .bars, .pos, .tl, .inc, .funnel, .absorb, .kpis').forEach(function (el) { io.observe(el); });
  }
  function pct(a, b) { return (a - b) / b * 100; }
  function sgn(n) { return (n > 0 ? '+' : '') + n.toFixed(0) + '%'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function freeMonths(txt) {
    if (!txt) return 0; var t = txt.toLowerCase();
    if (/not listed|none|n\/a/.test(t)) return 0;
    if (/1\/2 month|half/.test(t)) return 0.5;
    if (/two months|2 months/.test(t)) return 2;
    if (/one month|1 month/.test(t)) return 1;
    return 0;
  }
  function leaseTerm(txt) { return /24-month/.test((txt || '').toLowerCase()) ? 24 : 12; }

  /* ---------- render ---------- */
  function render() {
    var pa = D.pa, T = pa.types, mk = D.mkt, comps = D.comps;
    comps.forEach(function (c) { c.free = freeMonths(c.promo_aug); c.term = leaseTerm(c.promo_aug); c.net = c.u_psf * (1 - c.free / c.term); });
    var nInc = comps.filter(function (c) { return c.free > 0; }).length;
    var compPsf = comps.reduce(function (s, c) { return s + c.u_psf; }, 0) / comps.length;

    var h = '';
    /* nav */
    h += '<nav class="nav"><div class="nav-in"><img src="assets/greenwin-logo.svg" alt="Greenwin"><div class="nav-links">' +
      [['overview', 'Overview'], ['rents', 'Rents'], ['position', 'Positioning'], ['competitors', 'Competitors'], ['map', 'Map'], ['incentives', 'Incentives'], ['leasing', 'Leasing'], ['recs', 'Recommendations'], ['sources', 'Sources']]
        .map(function (x) { return '<a href="#' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</div></div><div class="progress"></div></nav>';

    /* hero */
    h += '<header class="hero" id="overview"><div class="hero-orb o1"></div><div class="hero-orb o2"></div><div class="hero-in">' +
      '<div class="eyebrow rv">Leasing competitive analysis · December 2026</div>' +
      '<h1 class="rv d1">Palace Arms<br>vs. the King West market</h1>' +
      '<p class="sub rv d2">950 King St W at Strachan. ' + pa.homes + ' new rental homes, ' + pa.storeys + ' storeys, opening in 2027. How the draft rents compare with the 6 buildings our leasing team surveys, and what it will take to lease up.</p>' +
      '<div class="kpis">' +
      kpi(pa.homes, 0, '', '', 'Rental homes', pa.affordable + ' affordable · greenwin.ca') +
      kpi(T.Total.rent, 0, '$', '', 'Draft average market rent', pa.market_units_rentroll + ' market suites · draft rent roll') +
      kpi(T.Total.psf, 2, '$', '', 'Draft rent per sq ft', 'Before any incentive') +
      kpi(compPsf, 2, '$', '', 'Competitor average per sq ft', '6 surveyed buildings · Q2 2026') +
      kpi(nInc, 0, '', ' of 6', 'Competitors offering free rent', 'Up to 2 months free') +
      kpi(2027, 0, 'Aug ', '', 'First move-ins', 'Pre-leasing from May 2027') +
      '</div><div class="verdict rv d3"><div>Draft rents: 4–16% below competitor asking rents for 1- to 3-bed suites</div><div>Per sq ft: in line with the market</div><div>Plan for incentives at launch</div></div></div></header>';
    function kpi(v, dec, pre, suf, lab, sm) { return '<div class="kpi rv"><b' + (v === 2027 ? ' data-raw="1"' : '') + ' data-to="' + v + '" data-dec="' + dec + '" data-pre="' + pre + '" data-suf="' + suf + '">' + pre + '0' + suf + '</b><span>' + lab + '</span><small>' + sm + '</small></div>'; }

    /* rents by type */
    h += '<section id="rents"><div class="eyebrow rv">Palace Arms vs. market by suite type</div><h2 class="rv d1">Draft rents sit below competitor asking rents for every suite type except studios.</h2>' +
      '<p class="lede rv d2">Palace Arms draft rent roll compared with the average asking rent in the 6-building survey (each building counted once). Competitor figures are asking rents <em>before</em> their free-rent offers.</p>' +
      '<div class="seg rv" id="rseg" role="tablist"><button class="on" data-m="rent">Monthly rent</button><button data-m="psf">Per sq ft</button></div>' +
      '<div class="card chart rv"><div class="bars" id="bars"></div><div class="blab" id="blab"></div>' +
      '<div class="legend"><span><i style="background:#034638"></i>Palace Arms (draft)</span><span><i style="background:#27363b"></i>Competitor average</span></div></div>' +
      '<p class="note">2-bed + den: only one surveyed building (SVNTY) lists this suite type, so treat that gap with caution. Studio: 3 suites at Palace Arms. Market context: CMHC reports the GTA purpose-built vacancy rate rose to 3.5% in 2026, and the Toronto average 2-bed rent paid by new tenants fell from $2,547 (2025) to $2,446 (2026).</p></section>';

    /* positioning */
    h += '<section id="position"><div class="eyebrow rv">Rent positioning</div><h2 class="rv d1">Once free rent is counted, the newer buildings are cheaper than their asking rents suggest.</h2>' +
      '<p class="lede rv d2">Average rent per sq ft across each building (bars) and our estimate after the largest advertised free-rent offer (amber line). Palace Arms is shown at its draft rent, with no incentive assumed.</p>' +
      '<div class="card pos rv" id="pos"></div>' +
      '<div class="card whatif rv"><h4>What-if: Palace Arms pricing</h4><div class="wgrid"><div class="fgrp"><label>Face rent vs draft <b id="wrv">0%</b></label><input type="range" id="wrent" min="-10" max="10" step="1" value="0"></div>' +
      '<div class="fgrp"><label>Free months (12-month lease) <b id="wmv">0</b></label><input type="range" id="wmo" min="0" max="2" step="0.5" value="0"></div>' +
      '<div class="wout"><div><span>Net per sq ft</span><b id="wnet">$0</b></div><div><span>vs competitor net avg</span><b id="wvs">0%</b></div><div><span>Avg rent / month</span><b id="wavg">$0</b></div><div><span>Annual market revenue</span><b id="wrev">$0</b></div></div></div><p class="note">Scenario tool only. Revenue = draft rent roll (199 market suites, 12 months) adjusted by the sliders, at full occupancy.</p></div>' +
      '<p class="note">Net figure = asking rent per sq ft × (1 − free months ÷ lease term). Estimate only: offers apply to "select suites" and change often. Building averages: Urbanation Q2 2026, from the leasing team\'s August 2026 survey.</p></section>';

    /* competitors */
    h += '<section id="competitors"><div class="eyebrow rv">Competitive set</div><h2 class="rv d1">Six buildings our leasing team benchmarks against, all within about 1.3 km.</h2>' +
      '<p class="lede rv d2">Hover over or tap a card to find the building on the map. Rents and amenities come from the August 2026 survey. Listings checked in December 2026 are shown where we have them.</p>' +
      '<div class="filters card rv"><div class="fgrp"><label>Suite type</label><div class="seg sm" id="ftype"><button class="on" data-t="all">All</button><button data-t="Studio">Studio</button><button data-t="1B">1-bed</button><button data-t="2B">2-bed</button><button data-t="3B">3-bed</button></div></div>' +
      '<div class="fgrp"><label>Max distance <b id="fdv">1.4 km</b></label><input type="range" id="fdist" min="0.3" max="1.4" step="0.05" value="1.4"></div>' +
      '<div class="fgrp"><label>Max asking rent <b id="fpv">Any</b></label><input type="range" id="fprice" min="2000" max="5000" step="50" value="5000"></div>' +
      '<div class="fcount" id="fcount"></div></div>' +
      '<div class="cgrid" id="cgrid"></div><div class="card tblwrap rv"><table id="ctbl"></table></div></section>';

    /* map */
    h += '<section id="map" class="mapsec"><div class="hd"><div class="eyebrow rv">Location tour</div><h2 class="rv d1">Streetcar at the door, groceries and parks within a short walk.</h2>' +
      '<p class="lede rv d2">Scroll to tour the area. The map flies from the neighbourhood to Palace Arms and then to each competitor. You can also zoom, tilt and pan it yourself, and use the buttons to show or hide each layer. Rings mark 500 m and 1 km.</p></div>' +
      '<div class="story"><div class="story-map"><div class="mapwrap"><div id="gmap" style="position:absolute;inset:0"></div><div class="maperr" id="maperr"></div>' +
      '<div class="mapctl"><div class="layers" id="layers"></div></div>' +
      '<div class="mapbtns"><button id="fs" aria-label="Fullscreen">⤢</button><button id="reset" aria-label="Reset view">⟲</button></div><div class="stepdots" id="stepdots"></div></div></div>' +
      '<div class="steps" id="steps"></div></div>' +
      '<div class="near" id="near"></div></section>';

    /* incentives */
    h += '<section id="incentives"><div class="eyebrow rv">Incentives and concessions</div><h2 class="rv d1">Free rent is the norm. Plan for it in the pricing.</h2>' +
      '<p class="lede rv d2">The leasing team\'s own read (August 2026): Palace Arms will "almost certainly require an incentive offering at lease-up, probably 1 or 2 months free and possibly a move-in bonus of $500–$1,500." The draft rents do not include any incentive.</p>' +
      '<div class="inc" id="inc"></div></section>';

    /* leasing */
    h += '<section id="leasing"><div class="eyebrow rv">Leasing plan and early interest</div><h2 class="rv d1">From banner to move-in: the 2027 lease-up timeline.</h2>' +
      '<p class="lede rv d2">Dates come from the leasing and occupancy planning meetings (September–December 2026). Lease-up is planned at 20–22 months, with the building stable in 2029.</p>' +
      '<div class="card rv" style="padding:24px 22px 26px;margin-top:22px"><div class="tl" id="tl"></div></div>' +
      '<div class="two"><div class="card funnel" id="funnel"></div><div class="card absorb" id="absorb"></div></div></section>';

    /* recs */
    h += '<section id="recs"><div class="eyebrow rv">Recommendations</div><h2 class="rv d1">Seven moves to lease Palace Arms faster and protect net rent.</h2>' +
      '<p class="lede rv d2">These are analysis and suggestions based on the data on this page. Final rents will be set by the leasing team after the January 2027 survey refresh.</p><div class="recs" id="reclist"></div></section>';

    /* sources */
    h += '<section id="sources"><div class="eyebrow rv">Sources and notes</div><h2 class="rv d1">Where every number comes from</h2><div class="card src rv" id="srcs"></div></section>';
    h += '<footer><span>Greenwin · Palace Arms leasing competitive analysis · Prepared December 16, 2026</span><span>Private: not for distribution</span></footer>';

    $('#app').innerHTML = h;
    buildBars('rent'); buildPos(); buildComps(); buildInc(); buildTimeline(); buildFunnel(); buildAbsorb(); buildRecs(); buildSources(); buildNear();
    $$('#rseg button').forEach(function (b) { b.onclick = function () { $$('#rseg button').forEach(function (x) { x.classList.toggle('on', x === b); }); buildBars(b.dataset.m, true); }; });
    buildWhatIf(); buildFilters(); buildSteps();
    observe(); navSpy(); loadMap(); motion();
  }

  function buildBars(mode, now) {
    var T = D.pa.types, mk = D.mkt;
    var vals = TYPES.map(function (t) { return mode === 'rent' ? [T[t].rent, mk[t].rent] : [T[t].psf, mk[t].psf]; });
    var max = Math.max.apply(null, vals.map(function (v) { return Math.max(v[0], v[1]); })) * 1.08;
    var f = mode === 'rent' ? fmt$ : fmtP;
    $('#bars').innerHTML = TYPES.map(function (t, i) {
      var v = vals[i];
      return '<div class="bgrp"><div class="bar pa" data-h="' + (v[0] / max * 100) + '" title="Palace Arms ' + TLAB[t] + ': ' + f(v[0]) + '"><i>' + f(v[0]) + '</i></div>' +
        '<div class="bar mk" data-h="' + (v[1] / max * 100) + '" title="Competitor avg ' + TLAB[t] + ': ' + f(v[1]) + ' (' + mk[t].bldgs + ' bldgs)"><i>' + f(v[1]) + '</i></div></div>';
    }).join('');
    $('#blab').innerHTML = TYPES.map(function (t, i) {
      var d = pct(vals[i][0], vals[i][1]);
      var col = Math.abs(d) < 3 ? 'var(--amber)' : d < 0 ? 'var(--g2)' : 'var(--red)';
      var ff = mode === 'rent' ? fmt$ : fmtP; return '<div>' + TLAB[t] + '<span>' + D.pa.types[t].units + ' suites</span><span class="mv"><em style="color:#034638">' + ff(vals[i][0]) + '</em><em>' + ff(vals[i][1]) + '</em></span><span class="delta" style="color:' + col + '">' + sgn(d) + ' vs mkt</span></div>';
    }).join('');
    var el = $('#bars');
    el.__anim = function () { $$('.bar', el).forEach(function (b, i) { setTimeout(function () { b.style.height = b.dataset.h + '%'; }, i * 60); }); };
    if (now || el.classList.contains('in')) el.__anim();
  }

  function buildPos() {
    var rows = D.comps.map(function (c) { return { n: c.name, sub: c.km + ' km · ' + (c.free ? (c.free === 0.5 ? '½' : c.free) + ' mo free' + (c.term === 24 ? ' (24-mo lease)' : '') : 'no offer listed'), face: c.u_psf, net: c.net, pa: false }; });
    rows.push({ n: 'Palace Arms', sub: 'draft rent roll · no incentive', face: D.pa.types.Total.psf, net: D.pa.types.Total.psf, pa: true });
    rows.sort(function (a, b) { return b.face - a.face; });
    var lo = 3.4, hi = 5.6, sc = function (v) { return (v - lo) / (hi - lo) * 100; };
    var el = $('#pos');
    el.innerHTML = rows.map(function (r) {
      return '<div class="prow' + (r.pa ? ' pa' : '') + '" data-name="' + esc(r.n) + '"><div class="nm">' + esc(r.n) + '<small>' + r.sub + '</small></div><div class="ptrack"><div class="pface" data-w="' + sc(r.face) + '"></div>' +
        (r.pa ? '' : '<div class="pnet" data-l="' + sc(r.net) + '" title="Estimated net ' + fmtP(r.net) + '"></div>') + '</div><div class="val">' + fmtP(r.face) + (r.pa ? '' : '<br><small style="color:var(--amber);font-weight:600">' + fmtP(r.net) + '</small>') + '</div></div>';
    }).join('') + '<div class="legend"><span><i style="background:#27363b"></i>Average asking rent per sq ft</span><span><i style="background:#e28c01"></i>Estimated net after the largest offer</span><span><i style="background:#034638"></i>Palace Arms draft</span><span>Scale $3.40–$5.60 per sq ft</span></div>';
    el.__anim = function () {
      $$('.pface', el).forEach(function (b, i) { setTimeout(function () { b.style.width = b.dataset.w + '%'; }, i * 90); });
      $$('.pnet', el).forEach(function (b) { b.style.left = 'calc(' + b.dataset.l + '% - 1px)'; });
    };
    $$('.prow', el).forEach(function (r) { r.onclick = function () { focusPin(r.dataset.name); }; });
  }

  function amenChips(c) {
    var a = [['Pool', c.pool], ['Gym', c.gym], ['Yoga/spin', c.yoga], ['Co-working', c.cowork], ['Concierge', c.concierge], ['Pet amenities', c.pet], ['Rooftop/BBQ', c.rooftop], ['Media/games', c.social]];
    return a.map(function (x) { var no = !x[1] || /not listed|not specified/i.test(x[1]); var lab = x[0] === 'Concierge' && /no concierge/i.test(x[1] || '') ? 'Controlled access' : x[0]; return '<span class="chip' + (no ? ' no' : '') + '" title="' + esc(x[1] || 'Not listed') + '">' + lab + '</span>'; }).join('');
  }
  function buildComps() {
    var cs = D.comps.slice().sort(function (a, b) { return a.km - b.km; });
    $('#cgrid').innerHTML = cs.map(function (c, i) {
      var st = /initial/i.test(c.status) ? '<span class="tag amber">Initial lease-up</span>' : '<span class="tag">Stabilized</span>';
      var dec = c.dec ? '<div class="note" style="margin-top:0">Dec 2026 check: ' + Object.keys(c.dec).filter(function (k) { return TLAB[k]; }).map(function (k) { return TLAB[k] + ' ' + fmt$(c.dec[k]); }).join(' · ') + (c.dec.inc ? ' · Offer: ' + esc(c.dec.inc) : '') + '</div>' : '';
      return '<div class="card comp rv d' + (i % 3 + 1) + '" data-name="' + esc(c.name) + '"><div style="display:flex;justify-content:space-between;gap:8px;align-items:start"><h3>' + esc(c.name) + '</h3>' + st + '</div>' +
        '<div class="meta">' + esc(c.addr) + ' · ' + c.km + ' km · ' + esc(c.pm) + '</div>' +
        '<div class="stats"><div><b>' + fmtP(c.u_psf) + '</b><span>avg / sq ft</span></div><div><b>' + (c.vac * 100).toFixed(1) + '%</b><span>vacancy Q2-26</span></div><div><b>' + c.suites + '</b><span>suites · opened ' + String(c.first_occ).replace(/\s+/g, ' ') + '</span></div></div>' +
        '<div class="trent"></div><div class="chips">' + amenChips(c) + '</div>' +
        '<div class="promo"><b>Aug 2026 offer:</b> ' + esc(c.promo_aug) + '</div>' + dec +
        '<div class="meta">Parking ' + (c.parking ? '$' + c.parking + '/mo' : 'n/a') + ' · Locker $' + c.locker + '/mo · Heat ' + (/^yes/i.test(c.heat) ? 'included' : 'extra') + '</div></div>';
    }).join('');
    $$('.comp').forEach(function (el) {
      el.addEventListener('mouseenter', function () { hlPin(el.dataset.name, true); });
      el.addEventListener('mouseleave', function () { hlPin(el.dataset.name, false); });
      el.addEventListener('click', function () { focusPin(el.dataset.name); });
    });
    // table
    var cols = [['name', 'Building'], ['km', 'Distance'], ['suites', 'Suites'], ['u_rent', 'Avg rent'], ['u_psf', '$/sq ft'], ['vac', 'Vacancy'], ['r1', '1-bed ask'], ['r2', '2-bed ask'], ['r3', '3-bed ask'], ['parking', 'Parking/mo'], ['free', 'Free months']];
    var rows = D.comps.map(function (c) { return { name: c.name, km: c.km, suites: c.suites, u_rent: c.u_rent, u_psf: c.u_psf, vac: c.vac, r1: (c.units['1B'] || {}).rent, r2: (c.units['2B'] || {}).rent, r3: (c.units['3B'] || {}).rent, parking: c.parking, free: c.free }; });
    var T = D.pa.types;
    var paRow = { name: 'Palace Arms (draft)', km: 0, suites: D.pa.homes, u_rent: T.Total.rent, u_psf: T.Total.psf, vac: null, r1: T['1B'].rent, r2: T['2B'].rent, r3: T['3B'].rent, parking: null, free: null, pa: true };
    var sortK = 'km', dir = 1;
    function draw() {
      rows.sort(function (a, b) { var x = a[sortK], y = b[sortK]; if (x == null) return 1; if (y == null) return -1; return (x > y ? 1 : x < y ? -1 : 0) * dir; });
      var all = [paRow].concat(rows);
      $('#ctbl').innerHTML = '<thead><tr>' + cols.map(function (c) { return '<th data-k="' + c[0] + '">' + c[1] + (sortK === c[0] ? (dir > 0 ? ' ▲' : ' ▼') : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
        all.map(function (r) {
          return '<tr class="' + (r.pa ? 'paRow' : '') + '"><td>' + esc(r.name) + '</td><td>' + (r.pa ? '—' : r.km + ' km') + '</td><td>' + r.suites + '</td><td>' + fmt$(r.u_rent) + '</td><td>' + fmtP(r.u_psf) + '</td><td>' + (r.vac == null ? 'pre-launch' : (r.vac * 100).toFixed(1) + '%') + '</td><td>' + (r.r1 ? fmt$(r.r1) : '—') + '</td><td>' + (r.r2 ? fmt$(r.r2) : '—') + '</td><td>' + (r.r3 ? fmt$(r.r3) : '—') + '</td><td>' + (r.parking ? '$' + r.parking : (r.pa ? 'off-site plan' : '—')) + '</td><td>' + (r.free == null ? 'TBD' : r.free === 0.5 ? '½' : r.free) + '</td></tr>';
        }).join('') + '</tbody>';
      $$('#ctbl th').forEach(function (th) { th.onclick = function () { var k = th.dataset.k; if (k === sortK) dir = -dir; else { sortK = k; dir = 1; } draw(); }; });
    }
    draw();
  }

  function buildInc() {
    var T = D.pa.types.Total;
    var cards = [
      { h: 'No incentive', m: 0, t: 12, d: 'Draft rent roll as it stands.' },
      { h: '1 month free (12-month lease)', m: 1, t: 12, d: 'In line with West House and 39 Niagara. Liberty House offers ½ month.' },
      { h: '2 months free (12-month lease)', m: 2, t: 12, d: 'Matches SVNTY, Novus, Trilogy (24-month term) and The Marquee.' }
    ];
    $('#inc').innerHTML = cards.map(function (c, i) {
      var net = T.psf * (1 - c.m / c.t), netRent = T.rent * (1 - c.m / c.t), cut = c.m / c.t * 100;
      return '<div class="card rv d' + (i + 1) + '"><h4>' + c.h + '</h4><div class="big" data-to="' + net.toFixed(2) + '" data-dec="2" data-pre="$">$0</div><div class="meta" style="font-size:13px;color:var(--muted)">net per sq ft · ' + fmt$(netRent) + '/mo average</div>' +
        '<div class="netbar"><i data-w="' + (100 - cut) + '"></i></div><div style="font-size:12.5px;color:var(--muted)">' + (cut ? '−' + cut.toFixed(1) + '% off the draft rent' : 'Draft rent') + '</div><p style="font-size:13.5px;margin-top:10px">' + c.d + '</p></div>';
    }).join('') +
      '<div class="card rv" style="grid-column:1/-1;padding:20px"><h4 style="font-size:15px;margin-bottom:8px">What competitors are offering now</h4><div class="chips" style="gap:8px">' +
      D.comps.map(function (c) { return '<span class="chip" style="font-size:12.5px;padding:6px 10px"><b>' + esc(c.name) + ':</b>&nbsp;' + esc((c.dec && c.dec.inc && c.dec.inc !== 'None listed') ? c.dec.inc + ' (Dec)' : c.promo_aug + ' (Aug)') + '</span>'; }).join('') +
      D.other.filter(function (o) { return o.incent && !/n\/a|none/i.test(o.incent); }).map(function (o) { return '<span class="chip" style="font-size:12.5px;padding:6px 10px"><b>' + esc(o.name) + ':</b>&nbsp;' + esc(o.incent) + ' (Dec)</span>'; }).join('') +
      '</div><p class="note">Other incentives seen in the survey: free 1-year gym membership (SVNTY), $500 holiday gift card (SVNTY, December), $500 rent credit (Richmond Place). Bulk internet with OneValet costs the owners $49 + HST per suite each month. Whether that is bundled into rent or charged separately is still open.</p></div>';
    var el = $('#inc'); el.__anim = function () { $$('.netbar i', el).forEach(function (b) { b.style.width = b.dataset.w + '%'; }); };
  }

  function buildTimeline() {
    var s = [['Nov 2026', 'Brand kick-off', 'Marketing agency engaged'], ['Dec 11, 2026', 'Banner + QR live', 'On the Strachan hoarding', 1], ['Jan 2027', 'Brand done · rents refreshed', 'New comp survey, then monthly'], ['Mar 2027', 'Website + launch', 'Affordable leasing via non-profits starts'], ['May 2027', 'Pre-leasing opens', 'Temporary 4th-floor leasing office'], ['Aug 2027', 'First move-ins', 'Occupancy in 3 phases'], ['2029', 'Stabilized', 'After a 20–22 month lease-up']];
    var el = $('#tl');
    el.innerHTML = '<div class="tl-line"></div><div class="tl-fill"></div><div class="tl-steps">' + s.map(function (x, i) { return '<div class="tl-step' + (x[3] ? ' now' : '') + '" style="transition-delay:' + (i * 0.18) + 's"><div class="pip"></div><b>' + x[0] + '</b><span><strong style="color:var(--ink);font-weight:600">' + x[1] + '</strong><br>' + x[2] + '</span></div>'; }).join('') + '</div>';
    el.__anim = function () { $('.tl-fill', el).style.width = (1.5 / 7 * 100) + '%'; };
  }
  function buildFunnel() {
    var el = $('#funnel');
    el.innerHTML = '<h4 style="font-size:16px">Early interest: before the website even exists</h4><p class="note" style="margin:4px 0 12px">Banner with QR code put up Dec 11, 2026. Scans tracked through bit.ly.</p>' +
      '<div class="fstep"><div class="fbar" data-w="100">Banner on Strachan Ave</div></div>' +
      '<div class="fstep"><div class="fbar" data-w="72"><span data-to="25">0</span>&nbsp;QR scans in 3 days</div><small>As of Dec 14</small></div>' +
      '<div class="fstep"><div class="fbar ghost" data-w="52">Website enquiry form</div><small>Goes to the palacearms@ inbox. Not counted yet.</small></div>' +
      '<div class="fstep"><div class="fbar ghost" data-w="36">Pre-leasing list</div><small>From May 2027</small></div>' +
      '<p class="note">We found no enquiry contact list in the leasing files we reviewed. Lead counts start once the inbox and website are tracked. One open question is whether new enquiries get an automatic reply.</p>';
    el.__anim = function () { $$('.fbar', el).forEach(function (b, i) { setTimeout(function () { b.style.width = b.dataset.w + '%'; }, i * 160); }); };
  }
  function buildAbsorb() {
    var rows = [['Novus', 'Aug 2021 → Mar 2023', 19], ['FourFifty The Well', 'Aug 2023 → Mar 2025', 19], ['Liberty House', 'Oct 2021 → Jun 2023', 20], ['SVNTY', 'Dec 2025 → about 18 mo at its current pace', 18, 'est.'], ['Palace Arms (plan)', 'Aug 2027 → 2029', 22, 'plan', 1], ['Trilogy On King', 'Apr 2019 → Jun 2022 (3 towers)', 38]];
    var el = $('#absorb');
    el.innerHTML = '<h4 style="font-size:16px">Months from first move-in to stable occupancy</h4><p class="note" style="margin:4px 0 6px">From the leasing team\'s survey. SVNTY was 64.5% vacant in Q2 2026.</p>' +
      rows.map(function (r) { return '<div class="abrow' + (r[4] ? ' pa' : '') + '"><div class="lbl">' + r[0] + ' <span>' + r[2] + ' mo' + (r[3] ? ' (' + r[3] + ')' : '') + '</span></div><div class="abtrack"><i data-w="' + (r[2] / 40 * 100) + '"></i></div><div class="note" style="margin-top:3px">' + r[1] + '</div></div>'; }).join('');
    el.__anim = function () { $$('.abtrack i', el).forEach(function (b, i) { setTimeout(function () { b.style.width = b.dataset.w + '%'; }, i * 120); }); };
  }
  function buildRecs() {
    var T = D.pa.types;
    var R = [
      ['Keep face rents near $4.75/sq ft; compete through incentives', 'The draft rents already sit 4–12% below competitor asking rents for 1-, 2- and 3-bed suites. Cutting face rent gives up revenue for the life of each lease. A time-limited free month can be withdrawn as the building fills.', 'Leasing team view (Aug 2026): adding about 3% to face rents and offering free rent would put the building near $4.90/sq ft.'],
      ['Budget for 1 month free across the building and 2 months on slower suites', 'Five of six competitors advertise free rent, and most new buildings offer 2 months. One month free brings Palace Arms to about $' + (T.Total.psf * 11 / 12).toFixed(2) + '/sq ft net. Two months brings it to $' + (T.Total.psf * 10 / 12).toFixed(2) + '. Build both into the pro forma now.', 'Also budget the $500–$1,500 move-in bonus the leasing team flagged.'],
      ['Price against SVNTY and 1071 King West, not just the stabilized buildings', 'SVNTY is 340 m away and was 64.5% vacant in mid-2026, with 2 months free, a gym membership and a gift card. 1071 King West (298 rentals, branding launched December 2026) will lease in the same 2027 window.', 'Collect 1071 King West\'s rents as soon as they are published.'],
      ['Lock in parking early', 'Competitors charge $175–$450 a month for parking, and a lack of parking has cost us applicants at other lease-ups. Secure the 50 stalls (option for 75) at the office building across the street before pre-leasing starts.', 'Leasing team recommendation, June 2026.'],
      ['Use 2-bed suites as the value story', 'The 2-bed draft rent is ' + fmt$(T['2B'].rent) + ' against a ' + fmt$(D.mkt['2B'].rent) + ' competitor average, 4% lower and on a similar suite size. Lead marketing with "2-bed, 2-bath for less than Liberty Village" to draw households and sharers.', ''],
      ['Close the amenity gaps or price them in', 'Competitors offer co-working (5 of 6), 24-hour concierge (5 of 6), a rooftop terrace or BBQ (5 of 6), pet amenities (3 of 6) and a rooftop pool (3 of 6). Confirm what Palace Arms will have. Use the heritage hotel story and the streetcar at the door to stand out.', 'Heat is included at 3 of 6 competitors. Decide early how utilities and the internet bundle will be presented.'],
      ['Start counting leads now', 'The banner drew 25 QR scans in 3 days with no website. Set up an auto-reply and CRM tracking on the palacearms@ inbox before the March launch, so the pre-leasing list is ready in May.', '']
    ];
    $('#reclist').innerHTML = R.map(function (r, i) { return '<div class="card rec rv d' + (i % 2 + 1) + '"><h4>' + r[0] + '</h4><p>' + r[1] + '</p>' + (r[2] ? '<div class="why">' + r[2] + '</div>' : '') + '</div>'; }).join('');
  }
  function buildSources() {
    var internal = [
      '950 King – Market Survey Aug 2026 (Excel): 6-building rent survey, amenities, incentives, parking. Includes Urbanation Q2 2026 rent per sq ft, availability and vacancy. Attached to the leasing team\'s pro forma reply, Aug 28, 2026.',
      '950 King St W – Rent Roll (draft, version Jul 24, 2026; circulated Dec 9, 2026): 199 market suites, rents by suite type. Rents to be updated in January 2027 and then monthly.',
      'Palace Arms leasing and occupancy planning meeting notes: Sep 14, Oct 27 and Dec 7, 2026 (timeline, lease-up period, leasing office).',
      'Pro forma Q&A, Aug 28, 2026: incentive expectations (1–2 months free, $500–$1,500 move-in bonus).',
      'Banner and QR updates, Nov 23 – Dec 14, 2026 (25 scans by Dec 14). Competitor alert for 1071 King West, Dec 10, 2026.',
      'Parking recommendation, Jun 4, 2026 (50 stalls, option for 75). Bulk internet/OneValet cost ($49 + HST per suite), Dec 10, 2026. Affordable leasing timeline, Dec 9, 2026.'
    ];
    var pub = [
      ['greenwin.ca: Palace Arms (231 homes, 40 affordable, 17 storeys)', 'https://www.greenwin.ca/other/palace-arms-2', 'checked Dec 11, 2026'],
      ['CMHC 2026 Rental Market Report: GTA vacancy 3.5%, Toronto new-tenant 2-bed rent', 'https://www.cmhc-schl.gc.ca/professionals/housing-markets-data-and-research/market-reports/rental-market-reports-major-centres', 'published Dec 8, 2026'],
      ['Zumper: SVNTY current offer and 2-bed asking rents', 'https://www.zumper.com/apartment-buildings/p1419433/svnty-liberty-village-toronto-on', 'viewed Dec 16, 2026'],
      ['UrbanToronto: 1071 King West (298 rentals, 6 affordable)', 'https://urbantoronto.ca/news/2026/06/brick-panels-transform-topped-1071-king-west-rental.61276', 'Jun 2026'],
      ['City of Toronto Apartment Building Registry and RentSafeTO, plus public listings for other rentals within 1 km', 'https://open.toronto.ca/dataset/apartment-building-registration/', 'verified Dec 11, 2026'],
      ['OpenStreetMap (Overpass API): transit stops, grocery stores, schools, parks and gyms', 'https://www.openstreetmap.org/', 'pulled Dec 16, 2026']
    ];
    $('#srcs').innerHTML = '<h4>Greenwin leasing files (read-only review, Dec 16, 2026)</h4><ul>' + internal.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<h4>Public sources</h4><ul>' + pub.map(function (x) { return '<li><a href="' + x[1] + '" target="_blank" rel="noopener noreferrer">' + esc(x[0]) + '</a> · ' + x[2] + '</li>'; }).join('') + '</ul>' +
      '<h4>Notes</h4><ul><li>Competitor rents are <b>asking</b> rents, not signed leases. Net-effective figures are estimates and are labelled as such.</li><li>Competitor averages count each building once. Survey listings are dated August–October 2026. December checks are shown separately on each card.</li><li>Palace Arms rents are a draft and have not been approved. Distances are straight-line from 950 King St W.</li></ul>';
  }
  function buildNear() {
    var o = D.osm.filter(function (x) { return x.km <= 1; });
    var by = function (c) { return o.filter(function (x) { return x.cat === c; }).sort(function (a, b) { return a.km - b.km; }); };
    var tiles = [['transit', 'Transit stops ≤1 km'], ['grocery', 'Grocery stores ≤1 km'], ['park', 'Parks ≤1 km'], ['school', 'Schools ≤1 km'], ['fitness', 'Gyms and studios ≤1 km']];
    $('#near').innerHTML = tiles.map(function (t, i) { var l = by(t[0]); var n = l[0]; return '<div class="card rv d' + (i % 4 + 1) + '"><b data-to="' + l.length + '">0</b><span>' + t[1] + '</span>' + (n ? '<small>Nearest: ' + esc(n.name) + (t[0] === 'transit' && n.detail === 'tram_stop' ? ' (504 King streetcar)' : '') + ' · ' + Math.round(n.km * 1000) + ' m</small>' : '') + '</div>'; }).join('');
  }

  /* ---------- interactivity: what-if + filters ---------- */
  function buildWhatIf() {
    var T = D.pa.types.Total, comps = D.comps;
    var compNet = comps.reduce(function (s, c) { return s + c.net; }, 0) / comps.length;
    var annual = T.rent * T.units * 12;
    function upd() {
      var r = +$('#wrent').value, m = +$('#wmo').value, face = T.psf * (1 + r / 100), net = face * (1 - m / 12);
      $('#wrv').textContent = (r > 0 ? '+' : '') + r + '%'; $('#wmv').textContent = m === 0.5 ? '½' : m;
      $('#wnet').textContent = fmtP(net); var d = pct(net, compNet);
      var vs = $('#wvs'); vs.textContent = sgn(d); vs.style.color = Math.abs(d) < 3 ? 'var(--amber)' : d < 0 ? 'var(--g2)' : 'var(--red)';
      $('#wavg').textContent = fmt$(T.rent * (1 + r / 100) * (1 - m / 12));
      $('#wrev').textContent = '$' + (annual * (1 + r / 100) * (1 - m / 12) / 1e6).toFixed(2) + 'M';
      var row = $('.prow.pa'); if (row) { row.querySelector('.pface').style.width = ((net - 3.4) / 2.2 * 100) + '%'; row.querySelector('.val').innerHTML = fmtP(net); }
    }
    ['#wrent', '#wmo'].forEach(function (k) { $(k).addEventListener('input', upd); });
    upd();
  }
  function rentFor(c, t) { return t === 'all' ? c.u_rent : (c.units[t] || {}).rent; }
  function buildFilters() {
    var st = { t: 'all', d: 1.4, p: 5000 };
    function apply() {
      var shown = 0;
      D.comps.forEach(function (c) {
        var r = rentFor(c, st.t), ok = c.km <= st.d + 1e-9 && (st.p >= 5000 || (r != null && r <= st.p)) && (st.t === 'all' || r != null);
        var card = $('.comp[data-name="' + c.name + '"]'); if (card) { card.classList.toggle('dim', !ok); var tr = card.querySelector('.trent'); tr.innerHTML = st.t === 'all' ? 'Building average <b>' + fmt$(c.u_rent) + '</b>' : (r ? TLAB[st.t] + ' average ask <b>' + fmt$(r) + '</b> vs Palace Arms ' + fmt$(D.pa.types[st.t].rent) : TLAB[st.t] + ': not in survey'); }
        var m = G.byName[c.name]; if (m) m.content.classList.toggle('mdim', !ok);
        if (ok) shown++;
      });
      $('#fcount').innerHTML = '<b>' + shown + '</b> of 6 shown';
      $('#fdv').textContent = st.d.toFixed(2).replace(/0$/, '') + ' km'; $('#fpv').textContent = st.p >= 5000 ? 'Any' : fmt$(st.p);
    }
    $$('#ftype button').forEach(function (b) { b.onclick = function () { $$('#ftype button').forEach(function (x) { x.classList.toggle('on', x === b); }); st.t = b.dataset.t; apply(); }; });
    $('#fdist').addEventListener('input', function (e) { st.d = +e.target.value; apply(); });
    $('#fprice').addEventListener('input', function (e) { st.p = +e.target.value; apply(); });
    G.applyFilters = apply; apply();
  }

  /* ---------- story steps (scroll-driven camera) ---------- */
  var STEPS = [];
  function buildSteps() {
    var pa = D.pa, T = pa.types.Total;
    STEPS.push({ k: 'wide', cam: { center: { lat: 43.6418, lng: -79.4085 }, zoom: 14.2, tilt: 0, heading: 0 }, h: 'King West and Liberty Village', p: 'Palace Arms sits where King West meets Liberty Village. Six purpose-built rentals compete within about 1.3 km, and another (1071 King West) is on the way.' });
    STEPS.push({ k: 'pa', name: 'Palace Arms', cam: { center: { lat: pa.lat, lng: pa.lng }, zoom: 17.6, tilt: 62, heading: 28 }, h: 'Palace Arms · 950 King St W', p: pa.homes + ' homes on 17 storeys, ' + pa.affordable + ' of them affordable. Draft market rents average ' + fmt$(T.rent) + ' (' + fmtP(T.psf) + '/sq ft). The 504 King streetcar stops at the door.' });
    D.comps.slice().sort(function (a, b) { return a.km - b.km; }).forEach(function (c, i) {
      STEPS.push({ k: 'c' + i, name: c.name, cam: { center: { lat: c.lat, lng: c.lng }, zoom: 17.2, tilt: 58, heading: (i * 47) % 360 - 60 }, h: c.name + ' · ' + c.km + ' km', p: c.suites + ' suites · ' + fmtP(c.u_psf) + '/sq ft · ' + (c.vac * 100).toFixed(1) + '% vacant (Q2 2026). ' + c.promo_aug + '.' });
    });
    var p = D.pipeline[0];
    STEPS.push({ k: 'pipe', name: p.name, cam: { center: { lat: p.lat, lng: p.lng }, zoom: 17.3, tilt: 55, heading: -20 }, h: '1071 King West · coming next', p: p.units + ' rentals by First Capital and Hullmark. Branding launched in December 2026, so it will lease in the same 2027 window as Palace Arms.' });
    STEPS.push({ k: 'amen', layers: ['transit', 'grocery', 'park', 'school'], cam: { center: { lat: pa.lat, lng: pa.lng }, zoom: 15.4, tilt: 35, heading: 0 }, h: 'Everyday amenities', p: 'Streetcar stops, Exhibition GO, grocery stores, schools and parks within 1 km. Turn on any layer with the buttons on the map.' });
    $('#steps').innerHTML = STEPS.map(function (s, i) { return '<div class="step" data-i="' + i + '"><div class="stepcard"><span class="stepn">' + String(i + 1).padStart(2, '0') + ' / ' + String(STEPS.length).padStart(2, '0') + '</span><h3>' + esc(s.h) + '</h3><p>' + esc(s.p) + '</p></div></div>'; }).join('');
    $('#stepdots').innerHTML = STEPS.map(function (s, i) { return '<i data-i="' + i + '" title="' + esc(s.h) + '"></i>'; }).join('');
    $$('#stepdots i').forEach(function (d) { d.onclick = function () { var st = $('.step[data-i="' + d.dataset.i + '"]'); scrollToEl(st, -innerHeight * 0.3); }; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) goStep(+en.target.dataset.i); });
    }, { rootMargin: innerWidth <= 820 ? '-72% 0px -18% 0px' : '-45% 0px -45% 0px' });
    $$('.step').forEach(function (s) { io.observe(s); });
  }
  var curStep = -1;
  function goStep(i) {
    if (i === curStep) return; curStep = i;
    $$('.step').forEach(function (s) { s.classList.toggle('act', +s.dataset.i === i); });
    $$('#stepdots i').forEach(function (d) { d.classList.toggle('act', +d.dataset.i === i); });
    var s = STEPS[i]; if (!G.map) { G.pending = i; return; }
    Object.keys(G.byName).forEach(function (n) { G.byName[n].content.classList.remove('hot'); });
    if (s.name && G.byName[s.name]) { G.byName[s.name].content.classList.add('hot'); G.byName[s.name].zIndex = 300; }
    if (s.layers) s.layers.forEach(function (l) { var inp = $('#layers input[data-l="' + l + '"]'); if (inp && !inp.checked) { inp.checked = true; inp.onchange(); } });
    fly(s.cam, 2200);
  }

  /* ---------- map (vector, Advanced Markers, cinematic camera) ---------- */
  var G = { map: null, layers: {}, byName: {}, info: null };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LAY = [
    ['pa', 'Palace Arms', '#034638', 1], ['comp', 'Competitors', '#27363b', 1], ['other', 'Other rentals', '#8796a0', 1], ['pipe', '1071 King W', '#a33b32', 1],
    ['transit', 'Transit', '#d4351c', 1], ['grocery', 'Grocery', '#e28c01', 1], ['school', 'Schools', '#5a4fcf', 0], ['park', 'Parks', '#2f9e44', 0], ['fitness', 'Gyms', '#0b7285', 0]
  ];
  function loadMap() {
    window.gm_authFailure = function () { mapErr('The map could not load because this page\'s address is not yet allowed by the Google Maps key.'); };
    window.__gmReady = function () { initMap().catch(function (e) { mapErr(String(e && e.message || e)); }); };
    var s = document.createElement('script');
    s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(D.gmapsKey) + '&callback=__gmReady&loading=async&v=weekly&libraries=marker';
    s.async = true; s.onerror = function () { mapErr('The map could not load. Check your connection.'); };
    document.head.appendChild(s);
  }
  function mapErr(m) { var e = $('#maperr'); e.style.display = 'grid'; e.innerHTML = '<div><b>Map unavailable</b><br>' + esc(m) + '</div>'; }
  function pinEl(cls, color, label) {
    var d = document.createElement('div'); d.className = 'mk ' + cls; d.style.setProperty('--c', color);
    if (label) { var l = document.createElement('span'); l.className = 'mkl'; l.textContent = label; d.appendChild(l); }
    return d;
  }
  var flyRaf = 0;
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function fly(to, dur) {
    if (!G.map) return; cancelAnimationFrame(flyRaf);
    var c = G.map.getCenter(), from = { lat: c.lat(), lng: c.lng(), zoom: G.map.getZoom(), tilt: G.map.getTilt() || 0, heading: G.map.getHeading() || 0 };
    if (RM || !dur) { G.map.moveCamera(to); return; }
    var dh = ((to.heading - from.heading + 540) % 360) - 180;
    // arc: zoom out mid-flight when travelling far
    var dist = Math.hypot(to.center.lat - from.lat, to.center.lng - from.lng), dip = Math.min(1.6, dist * 120);
    var t0 = performance.now();
    function step(now) {
      var p = Math.min(1, (now - t0) / dur), e = ease(p);
      G.map.moveCamera({ center: { lat: from.lat + (to.center.lat - from.lat) * e, lng: from.lng + (to.center.lng - from.lng) * e }, zoom: from.zoom + (to.zoom - from.zoom) * e - dip * Math.sin(Math.PI * p), tilt: from.tilt + (to.tilt - from.tilt) * e, heading: from.heading + dh * e });
      if (p < 1) flyRaf = requestAnimationFrame(step);
    }
    flyRaf = requestAnimationFrame(step);
  }
  async function initMap() {
    var maps = await google.maps.importLibrary('maps'), mk = await google.maps.importLibrary('marker');
    var pa = D.pa, center = { lat: pa.lat, lng: pa.lng };
    G.map = new maps.Map($('#gmap'), {
      center: { lat: 43.6418, lng: -79.4085 }, zoom: 14.2, tilt: 0, heading: 0, mapId: 'DEMO_MAP_ID', renderingType: maps.RenderingType ? maps.RenderingType.VECTOR : undefined,
      mapTypeControl: false, streetViewControl: false, fullscreenControl: false, clickableIcons: false, gestureHandling: 'cooperative', colorScheme: 'LIGHT',
      tiltInteractionEnabled: true, headingInteractionEnabled: true, cameraControl: true
    });
    G.info = new maps.InfoWindow();
    [500, 1000].forEach(function (r) { new maps.Circle({ map: G.map, center: center, radius: r, strokeColor: '#034638', strokeOpacity: .4, strokeWeight: 1.5, fillColor: '#034638', fillOpacity: r === 500 ? .05 : .025, clickable: false }); });
    LAY.forEach(function (l) { G.layers[l[0]] = []; });
    var col = {}; LAY.forEach(function (l) { col[l[0]] = l[2]; });
    function add(layer, pos, el, title, html, z) {
      var m = new mk.AdvancedMarkerElement({ position: pos, map: G.map, content: el, title: title, zIndex: z || 1, gmpClickable: true });
      m.addListener('click', function () { G.info.setContent('<div class="gpop">' + html + '</div>'); G.info.open({ map: G.map, anchor: m }); });
      el.addEventListener('mouseenter', function () { var c = $('.comp[data-name="' + title + '"]'); if (c) c.classList.add('hl'); });
      el.addEventListener('mouseleave', function () { var c = $('.comp[data-name="' + title + '"]'); if (c) c.classList.remove('hl'); });
      m.__z = z || 1; G.layers[layer].push(m); G.byName[title] = m; return m;
    }
    var T = pa.types.Total;
    add('pa', center, pinEl('mk-pa', '#034638', 'Palace Arms'), 'Palace Arms', '<b>Palace Arms</b><br>950 King St W<br><span class="k">' + pa.homes + ' homes · draft avg ' + fmt$(T.rent) + ' · ' + fmtP(T.psf) + '/sq ft</span>', 999);
    D.comps.forEach(function (c) { add('comp', { lat: c.lat, lng: c.lng }, pinEl('mk-comp', '#27363b', c.name), c.name, '<b>' + esc(c.name) + '</b><br>' + esc(c.addr) + ' · ' + c.km + ' km<br><span class="k">' + c.suites + ' suites · ' + fmtP(c.u_psf) + '/sq ft · vacancy ' + (c.vac * 100).toFixed(1) + '%</span><br>' + esc(c.promo_aug), 50); });
    D.other.forEach(function (o) {
      var r = Object.keys(o.rents).filter(function (k) { return o.rents[k]; }).map(function (k) { return TLAB[k] + ' ' + fmt$(o.rents[k]); }).join(' · ');
      add('other', { lat: o.lat, lng: o.lng }, pinEl('mk-sm', '#8796a0'), o.name, '<b>' + esc(o.name) + '</b><br>' + esc(o.addr) + ' · ' + o.km + ' km<br><span class="k">' + esc(o.pm) + ' · ' + o.units + ' units · built ' + esc(o.year) + '</span>' + (r ? '<br>Dec 11 asks: ' + r : '') + (o.incent ? '<br>' + esc(o.incent) : ''), 20);
    });
    D.pipeline.forEach(function (p) { add('pipe', { lat: p.lat, lng: p.lng }, pinEl('mk-comp', '#a33b32', p.name), p.name, '<b>' + esc(p.name) + '</b> (pipeline)<br>' + p.units + ' rentals incl. ' + p.aff + ' affordable<br><span class="k">' + esc(p.dev) + ' · ' + esc(p.status) + '</span>', 40); });
    D.osm.forEach(function (a) {
      var lab = a.cat === 'transit' ? (a.detail === 'station' ? 'GO station' : '504 King streetcar stop') : a.cat;
      add(a.cat, { lat: a.lat, lng: a.lng }, pinEl('mk-poi', col[a.cat]), a.name, '<b>' + esc(a.name) + '</b><br><span class="k">' + lab + ' · ' + Math.round(a.km * 1000) + ' m from Palace Arms</span>', 5);
    });
    $('#layers').innerHTML = LAY.map(function (l) { return '<label class="' + (l[3] ? '' : 'off') + '"><input type="checkbox" data-l="' + l[0] + '"' + (l[3] ? ' checked' : '') + '><span class="dot" style="background:' + l[2] + '"></span>' + l[1] + '</label>'; }).join('');
    $$('#layers input').forEach(function (i) {
      i.onchange = function () { i.parentNode.classList.toggle('off', !i.checked); setLayer(i.dataset.l, i.checked); };
      setLayer(i.dataset.l, i.checked);
    });
    $('#reset').onclick = function () { G.info.close(); fly({ center: center, zoom: 15, tilt: 0, heading: 0 }, 1400); };
    $('#fs').onclick = function () {
      var w = $('.mapwrap');
      if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      if (w.requestFullscreen) w.requestFullscreen(); else if (w.webkitRequestFullscreen) w.webkitRequestFullscreen();
      else w.classList.toggle('pseudo-fs');
    };
    if (G.applyFilters) G.applyFilters();
    if (G.pending != null) { var p = G.pending; curStep = -1; goStep(p); }
  }
  function setLayer(k, on) { (G.layers[k] || []).forEach(function (m) { m.map = on ? G.map : null; }); }
  function hlPin(name, on) { var m = G.byName[name]; if (!m) return; m.content.classList.toggle('hot', on); m.zIndex = on ? 300 : m.__z; }
  function focusPin(name) {
    var m = G.byName[name]; if (!m) return;
    var idx = STEPS.findIndex(function (s) { return s.name === name; });
    var st = idx >= 0 ? $('.step[data-i="' + idx + '"]') : $('#map');
    scrollToEl(st, -innerHeight * 0.3);
    setTimeout(function () { var p = m.position; G.info.setContent(m.title ? '<div class="gpop"><b>' + esc(m.title) + '</b></div>' : ''); hlPin(name, true); setTimeout(function () { hlPin(name, false); }, 3000); }, 900);
  }
  function scrollToEl(el, off) {
    if (!el) return; var y = el.getBoundingClientRect().top + scrollY + (off || 0);
    if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
  }

  /* ---------- motion: Lenis smooth scroll + GSAP ScrollTrigger (progressive enhancement) ---------- */
  async function motion() {
    if (RM) return;
    try {
      var mods = await Promise.all([import('https://cdn.jsdelivr.net/npm/gsap@3.12.7/+esm'), import('https://cdn.jsdelivr.net/npm/gsap@3.12.7/ScrollTrigger/+esm'), import('https://cdn.jsdelivr.net/npm/lenis@1.3.4/+esm')]);
      var gsap = mods[0].gsap || mods[0].default, ST = mods[1].ScrollTrigger || mods[1].default, Lenis = mods[2].default || mods[2].Lenis;
      gsap.registerPlugin(ST);
      var fine = matchMedia('(pointer:fine)').matches;
      if (fine && Lenis) {
        var lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
        window.__lenis = lenis; lenis.on('scroll', ST.update);
        gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0);
        $$('.nav-links a').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); lenis.scrollTo(a.getAttribute('href'), { offset: -56, duration: 1.4 }); }); });
      }
      // hero parallax (straight vertical motion only)
      gsap.to('.hero-in', { yPercent: 18, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.o1', { y: 160, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.o2', { y: -120, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      // section headings: mask reveal, straight rise
      $$('section h2').forEach(function (h2) {
        if (h2.getBoundingClientRect().top < innerHeight) return;
        h2.classList.remove('rv', 'd1'); h2.style.opacity = 1;
        gsap.fromTo(h2, { clipPath: 'inset(0 0 100% 0)', y: 28 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: h2, start: 'top 88%' } });
      });
      document.documentElement.classList.add('gsap-on');
    } catch (e) { /* CSS reveals remain as fallback */ }
  }

  /* ---------- nav spy ---------- */
  function navSpy() {
    var links = $$('.nav-links a'), prog = $('.progress');
    function on() {
      var y = window.scrollY + 120, cur = null;
      links.forEach(function (a) { var s = $(a.getAttribute('href')); if (s && s.offsetTop <= y) cur = a; });
      links.forEach(function (a) { a.classList.toggle('on', a === cur); });
      var h = document.documentElement.scrollHeight - innerHeight; prog.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%';
    }
    addEventListener('scroll', on, { passive: true }); on();
  }
})();

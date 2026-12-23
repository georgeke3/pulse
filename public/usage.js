/* Usage and health logger, one tiny file shared by all the apps (source of truth: georgeke3/wings, public/usage.js).
   Add to a page with:  <script defer src="/usage.js" data-app="kaishi"></script>
   Sends opens, time in the foreground, screens, load speed, errors and network drops to the app-events function.
   Never content, never query strings. Nothing is sent until the page has loaded and gone idle, and it never throws into the app.
   Apps can add their own events with  window.usage('name', { any: 'flat props' }). */
(function () {
  try {
    var me = document.currentScript || document.querySelector('script[data-app][src*="usage.js"]');
    var app = me && me.getAttribute('data-app');
    if (!app || window.usage) return;
    var URL_ = 'https://ctiguagowcchjpyhqxze.supabase.co/functions/v1/app-events';
    var now = function () { return Date.now(); };
    var rid = function () { return Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8); };
    var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };

    var device = ls('usage_device') || rid();
    ls('usage_device', device);
    var sid = rid();
    var q = [];
    try { q = JSON.parse(ls('usage_q') || '[]').slice(-40); } catch (e) {}

    var st = { req: 0, fail: 0, slow: 0, ff: [] };      // network stats for the current foreground segment
    var shownAt = 0, lastHidden = 0, everOpen = false, hides = 0, errs = 0, seenErr = {}, lastNav = '', cur = window.usageAt || ''; // cur: the screen an app told us about, if it names its own
    var standalone = !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));

    function add(k, p, t) { q.push({ k: k, t: t || now(), p: p || {} }); if (q.length > 60) q.shift(); }

    function send(final) {
      if (!q.length) return;
      var batch = q.splice(0, 25);
      var body = JSON.stringify({ app: app, device: device, sid: sid, events: batch });
      ls('usage_q', JSON.stringify(q));
      var ok = false;
      try {
        if (final && navigator.sendBeacon) ok = navigator.sendBeacon(URL_, new Blob([body], { type: 'text/plain;charset=UTF-8' }));
        else {
          fetch(URL_, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, keepalive: true })
            .then(function (r) { if (!r.ok && r.status >= 500) requeue(batch); }, function () { requeue(batch); });
          ok = true;
        }
      } catch (e) {}
      if (!ok) requeue(batch);
      if (q.length) setTimeout(function () { send(false); }, 500);
    }
    function requeue(batch) { q = batch.concat(q).slice(-40); ls('usage_q', JSON.stringify(q)); }

    var path = function () { return location.pathname + (location.hash ? location.hash.split('?')[0].slice(0, 60) : ''); };
    function goto_(p) { if (p === lastNav) return; segment('beat'); lastNav = p; add('nav', { p: p }); }
    function nav() { if (!cur) goto_(path()); }

    function segment(why) {
      if (!shownAt) return;
      var ms = Math.round(performance.now() - shownAt);
      shownAt = why === 'beat' ? performance.now() : 0;
      if (ms < 300 && why !== 'beat') { st = { req: 0, fail: 0, slow: 0, ff: [] }; return; }
      add('fg', { ms: ms, p: lastNav, req: st.req, fail: st.fail, slow: Math.round(st.slow), ff: st.ff.join(' ').slice(0, 180) });
      st = { req: 0, fail: 0, slow: 0, ff: [] };
    }

    function opened(resume) {
      if (resume) sid = rid();
      everOpen = true;
      shownAt = performance.now();
      var nt = ''; try { nt = (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch (e) {}
      add('open', { p: path(), sa: standalone, w: innerWidth, h: innerHeight, online: navigator.onLine !== false, resume: !!resume, nt: resume ? 'resume' : nt, ua: (navigator.userAgent.match(/(iPhone|iPad|Android|Macintosh|Windows)[^;)]*/) || [''])[0].slice(0, 40), gap: lastHidden ? Math.round((now() - lastHidden) / 1000) : 0 });
      lastNav = path();
      if (cur) { lastNav = cur; add('nav', { p: cur }); }
    }

    // ---- wiring (all passive)
    var of = window.fetch;
    if (of) window.fetch = function (i) {
      var t0 = performance.now(), h0 = hides, u = '';
      try { u = typeof i === 'string' ? i : (i && i.url) || String(i); } catch (e) {}
      var p = of.apply(this, arguments);
      try {
        if (u.indexOf('/app-events') < 0) {
          st.req++;
          var bad = function () { st.fail++; try { var a = new URL(u, location.href); if (st.ff.length < 3) st.ff.push(a.pathname.slice(0, 50)); } catch (e) {} };
          p.then(function (r) { var d = performance.now() - t0; if (h0 === hides && d > st.slow) st.slow = d; /* a request that slept with the phone is not slow */ if (r && r.status >= 500) bad(); }, bad);
        }
      } catch (e) {}
      return p;
    };

    ['pushState', 'replaceState'].forEach(function (m) {
      var o = history[m];
      history[m] = function () { var r = o.apply(this, arguments); try { nav(); } catch (e) {} return r; };
    });
    addEventListener('popstate', nav);
    addEventListener('hashchange', nav);

    function oops(m, f, l, rej) {
      m = String(m || '').slice(0, 160);
      if (errs >= 5 || seenErr[m]) return;
      errs++; seenErr[m] = 1;
      add('error', { m: m, f: String(f || '').split('?')[0].split('/').pop().slice(0, 60), l: l || 0, rej: !!rej });
    }
    addEventListener('error', function (e) { oops(e.message, e.filename, e.lineno, false); });
    addEventListener('unhandledrejection', function (e) { var r = e.reason; oops(r && r.message ? r.message : r, '', 0, true); });
    addEventListener('online', function () { add('net', { on: true }); });
    addEventListener('offline', function () { add('net', { on: false }); });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') { hides++; segment('hide'); lastHidden = now(); send(true); }
      else if (!shownAt) { if (!everOpen) opened(false); /* iOS started it in the background: this is the real open */ else if (lastHidden && now() - lastHidden > 30 * 60 * 1000) opened(true); else shownAt = performance.now(); }
    });
    addEventListener('pagehide', function () { segment('hide'); lastHidden = now(); send(true); });
    setInterval(function () { if (document.visibilityState === 'visible' && shownAt) { segment('beat'); send(false); } }, 180000);

    // For apps whose screens are not in the address: usageScreen('home') logs a screen change (repeats are ignored).
    // Before this file has loaded, set window.usageAt = 'home' instead.
    window.usageScreen = function (n) { try { cur = String(n).slice(0, 60); if (everOpen) goto_(cur); } catch (e) {} };
    window.usage = function (name, props) { try { var p = {}; for (var k in (props || {})) p[k] = props[k]; p.n = String(name).slice(0, 40); add('custom', p); } catch (e) {} };

    // ---- start: log the open at once, but send only after the page has loaded and gone quiet
    if (document.visibilityState === 'visible') opened(false); else { shownAt = 0; }
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 1500); };
    var started = function () {
      setTimeout(function () {
        try {
          var n = performance.getEntriesByType('navigation')[0] || {}, fcp = (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime;
          add('load', { ttfb: Math.round(n.responseStart || 0), dcl: Math.round(n.domContentLoadedEventEnd || 0), load: Math.round(n.loadEventEnd || 0), fcp: Math.round(fcp || 0), size: Math.round((n.transferSize || 0) / 1024), sa: standalone, bg: !everOpen });
        } catch (e) {}
        idle(function () { send(false); });
      }, 2500);
    };
    if (document.readyState === 'complete') started(); else addEventListener('load', started);
  } catch (e) { /* the logger must never break an app */ }
})();

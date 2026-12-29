// Счётчик посещений для ВСЕХ страниц сайта: одна отметка на сессию вкладки (без cookies, IP не хранится).
// Подключать руками не нужно: tools/build_dist.py вставляет его в каждый *.html в dist/.
try {
  // session analytics: entry page + referrer, every page view, and where/when the visitor leaves
  if (!location.protocol.startsWith("file")) {
    const pathNow = () => (!/^\/(classic\/)?$/.test(location.pathname) ? location.pathname : location.hash.startsWith("#/") ? location.hash.slice(1) : location.hash.startsWith("#planet-") ? "/" + location.hash.slice(8) : location.pathname);
    // ivanidi.com/?me=1 once on your own devices: from then on your visits are not counted (?me=0 undoes it)
    const me = /[?&]me=([01])/.exec(location.search);
    if (me) { try { me[1] === "1" ? localStorage.setItem("visit-owner", "1") : localStorage.removeItem("visit-owner"); } catch {} }
    let owner = false; try { owner = localStorage.getItem("visit-owner") === "1"; } catch {}
    if (owner || navigator.webdriver) throw 0;
    // inside someone else's page (e.g. the CrazyGames portal) nothing is counted; our own iframes are (games on /mandragora/)
    const framed = top !== self;
    if (framed) void top.location.href;   // throws when the parent is another site
    let sid = sessionStorage.getItem("visit-sid");
    const post = (data, beacon) => {
      const body = JSON.stringify({ sid, ...data });
      if (beacon && navigator.sendBeacon) navigator.sendBeacon("/api/hit", new Blob([body], { type: "application/json" }));
      else fetch("/api/hit", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body }).catch(() => {});
    };
    const same = p => String(p).replace(/\/+$/, "");   // /business/ and /#/business are one page
    const seen = () => { const p = pathNow(), was = sessionStorage.getItem("visit-last"); sessionStorage.setItem("visit-last", p); return was !== null && same(was) === same(p); };
    if (!sid) {
      seen();
      sid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      sessionStorage.setItem("visit-sid", sid); sessionStorage.setItem("visit-start", String(Date.now()));
      post({ t: "enter", path: pathNow(), ref: document.referrer, lang: navigator.language });
    } else if (!seen()) post({ t: "view", path: pathNow() });   // same tab, another page (a reload is not a new view)
    const started = +sessionStorage.getItem("visit-start") || Date.now();
    addEventListener("hashchange", () => { seen() || post({ t: "view", path: pathNow() }); });
    // fires when the tab is closed, hidden or navigated away — the last page seen is the exit page
    const leave = () => framed || post({ t: "leave", path: pathNow(), dur: Date.now() - started }, true);
    addEventListener("pagehide", leave);
    // proof of a person: the first real interaction marks the visit as human
    const act = () => { ["pointermove", "scroll", "keydown", "touchstart"].forEach(e => removeEventListener(e, act, true)); post({ t: "act" }); };
    ["pointermove", "scroll", "keydown", "touchstart"].forEach(e => addEventListener(e, act, { capture: true, passive: true }));
    // contact clicks: the conversion that matters
    document.addEventListener("click", e => {
      const a = e.target.closest?.("a[href]"); if (!a) return;
      const h = a.getAttribute("href");
      const kind = /\.pdf/.test(h) ? "cv" : /t\.me\//.test(h) ? "telegram" : /^mailto:/.test(h) ? (/woe/i.test(h) ? "studio" : "email")
        : /linkedin\./.test(h) ? "linkedin" : /steamcommunity/.test(h) ? "steam" : /mimic-delve|crazygames|playgama|store\.steam|play\.google/.test(h) ? "game" : "";
      if (kind) post({ t: "click", kind, path: pathNow() }, true);
    }, true);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") leave(); });
  }
} catch {}

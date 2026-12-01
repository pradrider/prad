(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const cfg = window.PRAD_CONFIG || {};
  const root = document.documentElement;
  try { const t = localStorage.getItem("prad-theme"); if (t) root.dataset.theme = t; } catch (e) {}
  $("#themeBtn").addEventListener("click", () => {
    const n = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = n;
    try { localStorage.setItem("prad-theme", n); } catch (e) {}
  });
  $("#searchBtn").addEventListener("click", () => {
    $("#nav").classList.remove("open");
    $("#applications").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => $("#searchInput").focus({ preventScroll: true }), 450);
  });
  const nav = $("#nav");
  $("#menuBtn").addEventListener("click", () => nav.classList.toggle("open"));
  $$("#nav a").forEach(a => a.addEventListener("click", () => nav.classList.remove("open")));
  const links = $$("#nav a");
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(l => l.classList.toggle("active", l.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach(s => io.observe(s));

  const toast = $("#toast");
  function say(t) { toast.textContent = t; toast.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => toast.hidden = true, 3000); }
  $("#donateBtn").addEventListener("click", () => {
    if (/^https:\/\//i.test(cfg.DONATE_URL || "")) window.open(cfg.DONATE_URL, "_blank", "noopener");
    else say("Informasi donasi akan segera tersedia. Terima kasih atas dukungan Anda!");
  });
  const yr = $("#year"); if (yr) yr.textContent = new Date().getFullYear();

  const grid = $("#appGrid"), more = $("#moreBtn"), search = $("#searchInput"), pager = $("#pager");
  const modal = $("#detailModal"), detailContent = $("#detailContent");
  let apps = [], all = false, cat = "All", page = 1, updData = null;
  const PER = 6;
  const norm = c => ({ Study: "Education", Tools: "Utilities" })[c] || c;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  function expandable(node, limit) {
    if ((node.textContent || "").length <= limit) return node;
    const wrap = el("div", "exp"), b = el("button", "link-btn", "Selengkapnya");
    node.classList.add("exp-body", "clamp"); b.type = "button";
    b.addEventListener("click", () => { const c = node.classList.toggle("clamp"); b.textContent = c ? "Selengkapnya" : "Lebih sedikit"; });
    wrap.append(node, b); return wrap;
  }
  function iconEl(app, cls) {
    const u = safeUrl(app.icon_url);
    if (!u) return el("div", cls, (app.name || "?").trim().charAt(0).toUpperCase());
    const d = el("div", cls + " has-img"), im = document.createElement("img");
    im.src = u; im.alt = ""; im.loading = "lazy"; d.append(im); return d;
  }
  const CAT_ICONS = { Education: "lc-graduation-cap", Productivity: "lc-briefcase-business", Utilities: "lc-settings", Health: "lc-heart-pulse", Entertainment: "lc-gamepad-2" };
  function catIcon(c) {
    const id = CAT_ICONS[c]; if (!id) return null;
    const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), u = document.createElementNS(NS, "use");
    s.setAttribute("class", "ic"); s.setAttribute("aria-hidden", "true"); u.setAttribute("href", "#" + id); s.append(u); return s;
  }
  function safeUrl(value) { return /^https:\/\//i.test(value || "") ? value : ""; }

  // Rating & ulasan per aplikasi (tabel app_reviews)
  function buildReviews(pane, app) {
    const H2 = { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY };
    if (!cfg.SUPABASE_URL || !app.name) { pane.append(el("p", "detail-empty", "Ulasan belum tersedia.")); return; }
    const sum = el("div", "rv-sum"), form = el("form", "rv-form"), list = el("div", "rv-list");
    let rows = [], rating = 0;
    const stars = n => "★".repeat(n) + "☆".repeat(5 - n);
    const fmt = s => s ? new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "";
    function draw() {
      const n = rows.length, avg = n ? rows.reduce((a, r) => a + r.rating, 0) / n : 0;
      sum.replaceChildren(el("strong", "rv-avg", n ? avg.toFixed(1).replace(".", ",") : "–"), el("span", "rv-stars", stars(Math.round(avg))), el("small", "", n ? n + " ulasan" : "Belum ada ulasan"));
      list.replaceChildren(...rows.map(r => { const c = el("div", "detail-item"), t = el("div", "detail-item-top");
        t.append(el("b", "", r.name || "Anonim"), el("span", "rv-stars", stars(r.rating)), el("small", "", fmt(r.created_at))); c.append(t);
        if (r.message) c.append(el("p", "detail-item-notes", r.message)); return c; }));
    }
    const starBox = el("div", "rv-pick"); starBox.setAttribute("role", "radiogroup"); starBox.setAttribute("aria-label", "Beri rating");
    const sb = [1, 2, 3, 4, 5].map(i => { const b = el("button", "", "★"); b.type = "button"; b.setAttribute("aria-label", i + " bintang");
      b.addEventListener("click", () => { rating = i; paint(); }); starBox.append(b); return b; });
    const paint = () => sb.forEach((b, i) => b.classList.toggle("on", i < rating));
    const nm = el("input"); nm.placeholder = "Nama (opsional)"; nm.maxLength = 80; nm.autocomplete = "name";
    const tx = el("textarea"); tx.placeholder = "Tulis ulasan (opsional)"; tx.rows = 3; tx.maxLength = 1500;
    const hp = el("input", "hp"); hp.tabIndex = -1; hp.autocomplete = "off"; hp.setAttribute("aria-hidden", "true");
    const btn = el("button", "btn primary", "Kirim Ulasan"); btn.type = "submit";
    const out = el("p", "fb-msg"); out.hidden = true;
    const say = (t, ok) => { out.textContent = t; out.className = "fb-msg " + (ok ? "ok" : "err"); out.hidden = false; };
    form.append(el("h3", "", "Beri Rating"), starBox, nm, tx, hp, btn, out);
    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (hp.value) { say("Terima kasih!", true); return; }
      if (!rating) { say("Pilih rating 1–5 bintang dulu.", false); return; }
      let last = 0, done = {}; try { last = +localStorage.getItem("prad-rv") || 0; done = JSON.parse(localStorage.getItem("prad-rv-apps") || "{}"); } catch (err) {}
      if (done[app.name]) { say("Anda sudah memberi ulasan untuk aplikasi ini.", false); return; }
      if (Date.now() - last < 30000) { say("Mohon tunggu sebentar sebelum mengirim lagi.", false); return; }
      btn.disabled = true;
      const row = { app_name: app.name, rating, name: nm.value.trim() || null, message: tx.value.trim() || null };
      try {
        const r = await fetch(cfg.SUPABASE_URL + "/rest/v1/app_reviews", { method: "POST", headers: { ...H2, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(row) });
        if (!r.ok) throw new Error(r.status);
        try { localStorage.setItem("prad-rv", String(Date.now())); done[app.name] = 1; localStorage.setItem("prad-rv-apps", JSON.stringify(done)); } catch (err) {}
        rows.unshift({ ...row, created_at: new Date().toISOString() }); draw();
        rating = 0; paint(); nm.value = ""; tx.value = ""; say("Terima kasih! Ulasan Anda sudah tampil.", true);
      } catch (err) { say("Gagal mengirim ulasan. Coba lagi beberapa saat lagi.", false); }
      btn.disabled = false;
    });
    pane.append(sum, form, list); draw();
    list.replaceChildren(el("p", "detail-empty", "Memuat…"));
    fetch(cfg.SUPABASE_URL + "/rest/v1/app_reviews?select=name,rating,message,created_at&order=created_at.desc&limit=50&app_name=eq." + encodeURIComponent(app.name), { headers: H2 })
      .then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => { rows = Array.isArray(d) ? d : []; draw(); })
      .catch(() => { list.replaceChildren(el("p", "detail-empty", "Ulasan belum dapat dimuat.")); });
  }
  // Mockup ponsel di hero: isi dengan aplikasi asli dari katalog
  function renderPhone() {
    const box = $("#phApps"); if (!box || !apps.length) return;
    box.replaceChildren(...apps.slice(0, 3).map(a => { const r = el("div", "ph-card"), t = el("div");
      t.append(el("b", "", a.name), el("small", "", a.category || "")); r.append(iconEl(a, "ph-ic"), t, el("em", "", a.status === "Coming Soon" ? "Segera" : "Unduh")); return r; }));
  }

  function openDetail(app) {
    detailContent.replaceChildren();
    const back = el("button", "detail-back", "← Kembali ke Katalog"); back.type = "button"; back.addEventListener("click", closeDetail); detailContent.append(back);
    const head = el("div", "detail-head");
    head.append(iconEl(app, "detail-app-icon"));
    const titleWrap = el("div");
    titleWrap.append(el("h2", "", app.name || "Aplikasi"), el("div", "detail-meta"));
    const meta = titleWrap.querySelector(".detail-meta");
    [norm(app.category || "Aplikasi"), app.version ? "Versi " + app.version : "", app.status || ""].filter(Boolean).forEach(x => meta.append(el("span", "", x)));
    const metaIc = catIcon(norm(app.category || "")); if (metaIc && meta.firstChild) meta.firstChild.prepend(metaIc);
    head.append(titleWrap); detailContent.append(head);

    if (Array.isArray(app.screenshots) && app.screenshots.length) {
      const sec = el("section", "detail-section ds-shots"); sec.append(el("h3", "", "Tampilan Aplikasi"));
      const gallery = el("div", "screenshot-gallery");
      app.screenshots.forEach(url => {
        if (!safeUrl(url)) return;
        const b = el("button"); b.type = "button";
        const img = document.createElement("img"); img.src = url; img.alt = "Screenshot " + app.name; img.loading = "lazy";
        b.append(img); b.addEventListener("click", () => {
          const lb = el("div", "lightbox"); const big = document.createElement("img"); big.src = url; big.alt = "Tampilan " + app.name;
          lb.append(big); lb.addEventListener("click", () => lb.remove()); document.body.append(lb);
        });
        gallery.append(b);
      });
      if (gallery.children.length) {
        const car = el("div", "carousel"), arrow = (cls, txt, dir) => {
          const b = el("button", "car-btn " + cls, txt); b.type = "button"; b.setAttribute("aria-label", dir < 0 ? "Sebelumnya" : "Berikutnya");
          b.addEventListener("click", () => gallery.scrollBy({ left: dir * gallery.clientWidth * 0.8, behavior: "smooth" })); return b;
        };
        car.append(gallery, arrow("prev", "‹", -1), arrow("next", "›", 1)); sec.append(car); detailContent.append(sec);
        car._check = () => car.classList.toggle("no-scroll", gallery.scrollWidth <= gallery.clientWidth + 2);
        gallery.addEventListener("load", car._check, true);
      }
    }
    // Tab: Deskripsi (data apps), Panduan (tabel tutorials per app_name), Riwayat Pembaruan (tabel app_updates per app_name)
    const tabs = el("section", "detail-section ds-tabs"), tabBar = el("div", "detail-tabs"), panes = {};
    tabBar.setAttribute("role", "tablist");
    [["desc", "Deskripsi"], ["guide", "Panduan"], ["hist", "Riwayat Pembaruan"], ["rev", "Ulasan"]].forEach(([k, label], i) => {
      const b = el("button", i ? "" : "active", label); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", i ? "false" : "true");
      const p = el("div", "detail-pane"); p.hidden = !!i; panes[k] = p;
      b.addEventListener("click", () => {
        [...tabBar.children].forEach(x => { x.classList.toggle("active", x === b); x.setAttribute("aria-selected", x === b ? "true" : "false"); });
        Object.values(panes).forEach(x => { x.hidden = x !== p; });
      });
      tabBar.append(b);
    });
    tabs.append(tabBar, panes.desc, panes.guide, panes.hist, panes.rev); detailContent.append(tabs);
    const desc = app.long_description || app.description;
    if (desc) panes.desc.append(el("h3", "", "Tentang Aplikasi"), el("div", "detail-description", desc));
    if (Array.isArray(app.features) && app.features.length) {
      const ul = el("ul", "detail-features"); app.features.forEach(f => ul.append(el("li", "", f))); panes.desc.append(el("h3", "detail-h", "Fitur Unggulan"), ul);
    }
    if (!panes.desc.children.length) panes.desc.append(el("p", "detail-empty", "Belum ada deskripsi."));
    const fillPane = (pane, path, empty, build) => {
      if (!cfg.SUPABASE_URL || !app.name) { pane.append(el("p", "detail-empty", empty)); return; }
      pane.append(el("p", "detail-empty", "Memuat…"));
      fetch(cfg.SUPABASE_URL + "/rest/v1/" + path + "&app_name=eq." + encodeURIComponent(app.name), { headers: { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY } })
        .then(r => r.ok ? r.json() : [])
        .then(d => pane.replaceChildren(...(Array.isArray(d) && d.length ? d.map(build) : [el("p", "detail-empty", empty)])))
        .catch(() => pane.replaceChildren(el("p", "detail-empty", "Belum dapat dimuat.")));
    };
    const fmtDate = s => s ? new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "";
    fillPane(panes.hist, "app_updates?select=version,notes,created_at&order=created_at.desc&limit=10", "Belum ada riwayat pembaruan untuk aplikasi ini.", u => {
      const c = el("div", "detail-item"), top = el("div", "detail-item-top");
      top.append(el("span", "chip", u.version || "UPDATE"), el("small", "", fmtDate(u.created_at)));
      c.append(top); if (u.notes) c.append(expandable(el("p", "detail-item-notes", u.notes), 300)); return c;
    });
    fillPane(panes.guide, "tutorials?select=title,description,file_url,link_url,created_at&order=created_at.desc&limit=10", "Belum ada panduan khusus untuk aplikasi ini.", t => {
      const c = el("div", "detail-item"), href = safeUrl(t.link_url) || safeUrl(t.file_url);
      c.append(el("b", "", t.title || "Panduan")); if (t.description) c.append(expandable(el("p", "detail-item-notes", t.description), 220));
      const a = el("a", "dl alt", href ? (t.link_url ? "Buka tautan" : "Unduh file") : "Lihat di Learning Center");
      if (href) { a.href = href; a.target = "_blank"; a.rel = "noopener"; } else { a.href = "#tutorial"; a.addEventListener("click", closeDetail); }
      c.append(a); return c;
    });
    buildReviews(panes.rev, app);
    const specs = [
      ["Versi", app.version], ["Ukuran file", app.file_size], ["Persyaratan", app.requirements],
      ["Tanggal rilis", app.release_date ? new Date(app.release_date + "T00:00:00").toLocaleDateString("id-ID", {day:"numeric",month:"long",year:"numeric"}) : ""]
    ].filter(x => x[1]);
    if (specs.length) {
      const sec = el("section", "detail-section ds-specs"); sec.append(el("h3", "", "Informasi Aplikasi"));
      const box = el("div", "detail-specs"); specs.forEach(([k,v]) => { const item=el("div","detail-spec"); item.append(el("small","",k),el("b","",v)); box.append(item); });
      sec.append(box); detailContent.append(sec);
    }
    const download = safeUrl(app.download_url);
    const actions = el("div", "detail-download");
    if (download && app.status !== "Coming Soon") {
      const a = el("a", "dl"); a.href = download; a.target = "_blank"; a.rel = "noopener"; a.append(el("span","","↓"), document.createTextNode(" Download APK")); actions.append(a);
    } else actions.append(el("span", "dl off", "Download belum tersedia"));
    titleWrap.append(actions);
    modal.hidden = false; document.body.style.overflow = "hidden";
    $$(".carousel").forEach(c => c._check && c._check());
    $("#detailClose").focus();
  }
  function closeDetail() { modal.hidden = true; document.body.style.overflow = ""; }
  $("#detailClose").addEventListener("click", closeDetail);
  modal.addEventListener("click", e => { if (e.target === modal) closeDetail(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeDetail(); const lb = $(".lightbox"); if (lb) lb.remove(); } });

  function buildPager(pages) {
    pager.replaceChildren(); if (pages < 2) return;
    const mk = (label, n, cls, aria) => {
      const b = el("button", cls || "", label); b.type = "button"; b.setAttribute("aria-label", aria || "Halaman " + n);
      if (cls === "active") b.setAttribute("aria-current", "page");
      b.addEventListener("click", () => { page = n; render(); const t = grid.getBoundingClientRect().top; if (t < 100 || t > innerHeight * 0.6) window.scrollTo({ top: scrollY + t - 150, behavior: "smooth" }); });
      return b;
    };
    const prev = mk("‹", page - 1, "", "Halaman sebelumnya"); prev.disabled = page === 1; pager.append(prev);
    for (let n = 1; n <= pages; n++) pager.append(mk(String(n), n, n === page ? "active" : ""));
    const next = mk("›", page + 1, "", "Halaman berikutnya"); next.disabled = page === pages; pager.append(next);
  }
  function render() {
    grid.replaceChildren();
    const q = search.value.trim().toLowerCase();
    const list = apps.filter(a => (cat === "All" || norm(a.category) === cat) && (!q || (a.name + " " + (a.description || "") + " " + (a.long_description || "")).toLowerCase().includes(q)));
    const filtering = cat !== "All" || !!q;
    if (!list.length) { grid.append(el("p", "empty", apps.length ? "Tidak ada aplikasi yang cocok dengan pencarian." : "Belum ada aplikasi.")); more.hidden = true; pager.replaceChildren(); grid.classList.remove("apps-all"); return; }
    const paged = all || filtering, pages = paged ? Math.max(1, Math.ceil(list.length / PER)) : 1;
    page = Math.min(page, pages); grid.classList.toggle("apps-all", paged);
    (paged ? list.slice((page - 1) * PER, page * PER) : list.slice(0, 4)).forEach(a => {
      const c = el("article", "card");
      const url = safeUrl(a.download_url), canDownload = a.status !== "Coming Soon" && url;
      const icon = iconEl(a, "app-ic");
      const metaTxt = [a.file_size, a.version ? (/^v/i.test(a.version) ? a.version : "v" + a.version) : "", a.requirements].filter(Boolean).join(" · ");
      const catName = norm(a.category || ""), catEl = el("span", "category"), catSvg = catIcon(catName);
      if (catSvg) catEl.append(catSvg); if (catName) catEl.append(document.createTextNode(catName));
      c.append(icon, el("h3", "", a.name), el("p", "", a.description || a.long_description || ""), catEl);
      if (metaTxt) c.append(el("div", "card-meta", metaTxt));
      const actions = el("div", "card-actions");
      const detail = el("button", "detail-btn", "Lihat Detail"); detail.type = "button"; detail.addEventListener("click", () => openDetail(a)); actions.append(detail);
      if (canDownload) { const b = el("a", "dl", "Download"); b.href = url; b.target="_blank"; b.rel="noopener"; actions.append(b); }
      c.append(actions); grid.append(c);
    });
    more.hidden = filtering || list.length <= 4;
    more.firstChild.textContent = all ? "Tampilkan Lebih Sedikit " : "Lihat Semua Aplikasi ";
    buildPager(pages);
  }
  more.addEventListener("click", () => { all = !all; page = 1; render(); });
  search.addEventListener("input", () => { page = 1; render(); });
  $$("#filterList .filter").forEach(b => b.addEventListener("click", () => {
    cat = b.dataset.filter; page = 1; $$("#filterList .filter").forEach(x => x.classList.toggle("active", x === b)); render();
  }));
  if (cfg.SUPABASE_URL) {
    fetch(cfg.SUPABASE_URL + "/rest/v1/apps?select=*&order=created_at.desc", { headers: { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY } })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => { apps = Array.isArray(d) ? d : []; const st = $("#statApps"); if (st) st.textContent = apps.filter(a => a.status !== "Coming Soon").length; render(); renderUpdates(); renderPhone(); })
      .catch(() => { grid.replaceChildren(el("p", "empty", "Katalog belum dapat dimuat. Coba muat ulang halaman.")); });
  } else render();

  const upd = $("#updList");
  if (cfg.SUPABASE_URL && upd) {
    fetch(cfg.SUPABASE_URL + "/rest/v1/app_updates?select=*&order=created_at.desc&limit=10", { headers: { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY } })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => { if (!Array.isArray(d) || !d.length) return; updData = d; renderUpdates(); })
      .catch(() => {});
  }
  // Update Center: "Pembaruan Terbaru" + "Riwayat Pembaruan" (data tabel app_updates; ikon/detail diambil dari katalog bila nama aplikasi cocok)
  function renderUpdates() {
    if (!upd || !updData || !updData.length) return;
    const fmt = s => s ? new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "";
    const lines = n => String(n || "").split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const appOf = u => apps.find(x => x.name === u.app_name);
    const label = u => (u.app_name || "Aplikasi") + (u.version ? " " + (/^v/i.test(u.version) ? u.version : "v" + u.version) : "");
    const iconOf = (u, cls) => { const a = appOf(u); return a ? iconEl(a, cls) : el("div", "upd-sym", "↻"); };
    const [latest, ...rest] = updData, a0 = appOf(latest);
    const card = el("article", "upd-latest"), top = el("div", "upd-latest-top"), row = el("div", "upd-latest-row"), body = el("div", "upd-latest-body"), ul = el("ul", "upd-checks");
    top.append(el("span", "chip ok", "Pembaruan Terbaru"), el("small", "", fmt(latest.created_at)));
    const ls = lines(latest.notes); ls.slice(0, 8).forEach(t => ul.append(el("li", "", t)));
    if (ls.length > 8) ul.append(el("li", "more", "…dan " + (ls.length - 8) + " poin lainnya"));
    body.append(el("h3", "", label(latest))); if (ls.length) body.append(ul);
    row.append(iconOf(latest, "app-ic"), body);
    if (a0) { const b = el("button", "btn primary", "Lihat Detail"); b.type = "button"; b.addEventListener("click", () => openDetail(a0)); row.append(b); }
    card.append(top, row);
    const out = [card];
    if (rest.length) {
      out.push(el("h3", "upd-hist-title", "Riwayat Pembaruan"));
      rest.forEach(u => {
        const a = appOf(u), r = el(a ? "button" : "div", "upd-row"), info = el("div", "upd-row-info");
        if (a) { r.type = "button"; r.addEventListener("click", () => openDetail(a)); }
        info.append(el("b", "", label(u))); const first = lines(u.notes)[0]; if (first) info.append(el("small", "", first));
        r.append(iconOf(u, "app-ic"), info, el("time", "", fmt(u.created_at))); out.push(r);
      });
    }
    upd.replaceChildren(...out);
  }

  // ===== Tutorial (tabel "tutorials"): isi file tampil langsung di halaman =====
  const tutGrid = $("#tutGrid"), tutSearch = $("#tutSearch"), VER = "90";
  let tutBlocks = [];
  const TYPES = { pdf: ["PDF", "#e5484d"], doc: ["DOC", "#2b6cd8"], docx: ["DOC", "#2b6cd8"], xls: ["XLS", "#1f9d63"], xlsx: ["XLS", "#1f9d63"], csv: ["CSV", "#1f9d63"], ppt: ["PPT", "#e8772e"], pptx: ["PPT", "#e8772e"], zip: ["ZIP", "#7a8699"], txt: ["TXT", "#7a8699"], png: ["IMG", "#8b5cf6"], jpg: ["IMG", "#8b5cf6"], jpeg: ["IMG", "#8b5cf6"], webp: ["IMG", "#8b5cf6"] };
  const fmtSize = n => !n ? "" : n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " KB" : (n / 1048576).toFixed(1) + " MB";
  const libs = {};
  const loadScript = src => libs[src] || (libs[src] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("gagal memuat " + src)); document.head.append(s); }));

  async function drawPage(pdf, holder) {
    const page = await pdf.getPage(+holder.dataset.n), base = page.getViewport({ scale: 1 });
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = holder.clientWidth || 700;
    const vp = page.getViewport({ scale: (w / base.width) * dpr });
    const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
    holder.style.aspectRatio = ""; holder.replaceChildren(c);
  }
  async function showPdf(url, box) {
    await loadScript("vendor/pdf.min.js?v=" + VER);
    const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js?v=" + VER;
    const pdf = await lib.getDocument({ url, disableRange: true, disableStream: true }).promise;
    const vp0 = (await pdf.getPage(1)).getViewport({ scale: 1 }), PREVIEW = 3, wrap = el("div", "pdf-pages"), pages = [];
    const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { obs.unobserve(e.target); drawPage(pdf, e.target).catch(() => {}); } }), { rootMargin: "400px 0px" });
    box.replaceChildren(wrap);
    for (let n = 1; n <= pdf.numPages; n++) {
      const p = el("div", "pdf-page"); p.dataset.n = n; p.style.aspectRatio = vp0.width + " / " + vp0.height;
      if (n > PREVIEW) p.hidden = true; wrap.append(p); pages.push(p); if (n <= PREVIEW) obs.observe(p);
    }
    if (pdf.numPages > PREVIEW) {
      const b = el("button", "btn ghost tut-more", "Tampilkan semua halaman (" + pdf.numPages + ")"); b.type = "button";
      b.addEventListener("click", () => { pages.forEach(p => { p.hidden = false; obs.observe(p); }); b.remove(); });
      box.append(b);
    }
  }
  function cleanHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const ok = new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "LI", "STRONG", "EM", "B", "I", "U", "BR", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "IMG", "A", "SUP", "SUB", "BLOCKQUOTE", "SPAN"]);
    (function walk(n) {
      [...n.children].forEach(c => {
        if (!ok.has(c.tagName)) { c.remove(); return; }
        [...c.attributes].forEach(a => {
          const k = a.name.toLowerCase(), t = c.tagName;
          const keep = (t === "A" && k === "href" && /^https?:/i.test(a.value)) || (t === "IMG" && ((k === "src" && /^data:image\/(png|jpe?g|gif|webp);/i.test(a.value)) || k === "alt")) || ((t === "TD" || t === "TH") && (k === "colspan" || k === "rowspan"));
          if (!keep) c.removeAttribute(a.name);
        });
        if (c.tagName === "A") { c.target = "_blank"; c.rel = "noopener"; }
        walk(c);
      });
    })(doc.body);
    return doc.body;
  }
  async function showDocx(url, box) {
    await loadScript("vendor/mammoth.browser.min.js?v=" + VER);
    const r = await fetch(url); if (!r.ok) throw new Error(r.status);
    const out = await window.mammoth.convertToHtml({ arrayBuffer: await r.arrayBuffer() });
    const d = el("div", "doc-view"); d.append(...cleanHtml(out.value).childNodes); box.replaceChildren(d);
  }
  async function showText(url, box) {
    const r = await fetch(url); if (!r.ok) throw new Error(r.status);
    box.replaceChildren(el("pre", "tut-text", (await r.text()).slice(0, 30000)));
  }
  async function showImage(url, box) {
    const im = document.createElement("img"); im.className = "tut-img"; im.src = url; im.alt = "Gambar tutorial"; im.loading = "lazy"; box.replaceChildren(im);
  }
  const PREVIEWS = { pdf: showPdf, docx: showDocx, txt: showText, png: showImage, jpg: showImage, jpeg: showImage, webp: showImage };

  function buildTut(t) {
    const c = el("article", "tut"), top = el("div", "tut-top"), head = el("div");
    const ext = (t.file_ext || "").toLowerCase(), f = safeUrl(t.file_url), l = safeUrl(t.link_url);
    const ty = f ? (TYPES[ext] || ["FILE", "#7a8699"]) : l ? ["LINK", "#0ea5e9"] : ["TEKS", "#14b8a6"];
    const badge = el("div", "tut-badge", ty[0]); badge.style.background = ty[1];
    head.append(el("h3", "", t.title)); if (t.app_name) head.append(el("span", "chip", t.app_name));
    top.append(badge, head); c.append(top);
    if (t.description) c.append(f || l ? expandable(el("p", "tut-desc", t.description), 600) : el("p", "tut-desc tut-body", t.description));
    const meta = [fmtSize(t.file_size), t.created_at ? new Date(t.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : ""].filter(Boolean).join(" · ");
    if (meta) c.append(el("div", "tut-meta", meta));
    const acts = el("div", "tut-acts");
    if (f) { const a = el("a", "dl", "Unduh file"); a.href = f; a.target = "_blank"; a.rel = "noopener"; acts.append(a); }
    if (l) { const a = el("a", "dl alt", "Buka tautan"); a.href = l; a.target = "_blank"; a.rel = "noopener"; acts.append(a); }
    if (acts.children.length) c.append(acts);
    const preview = f && PREVIEWS[ext];
    if (f) {
      const view = el("div", "tut-view"); c.append(view);
      if (preview) {
        view.append(el("p", "tut-loading", "Memuat isi tutorial…"));
        const io2 = new IntersectionObserver(es => {
          if (!es[0].isIntersecting) return; io2.disconnect();
          preview(f, view).catch(() => view.replaceChildren(el("p", "tut-loading", "Isi tutorial tidak dapat ditampilkan di halaman. Gunakan tombol Unduh file.")));
        }, { rootMargin: "300px 0px" });
        io2.observe(c);
      } else view.append(el("p", "tut-loading", "Pratinjau tidak tersedia untuk jenis file ini. Gunakan tombol Unduh file."));
    }
    c._cat = t.category || "Tutorial"; c._hasCat = !!t.category;
    if (t.category) { const cb = el("span", "chip cat-chip", t.category); head.append(cb); }
    c._q = ((t.title || "") + " " + (t.description || "") + " " + (t.app_name || "")).toLowerCase();
    return c;
  }
  function filterTuts() {
    const q = tutSearch.value.trim().toLowerCase(); let shown = 0;
    tutBlocks.forEach(b => { b.hidden = (!!q && !b._q.includes(q)) || (tutCat !== "Semua" && b._cat !== tutCat); if (!b.hidden) shown++; });
    let msg = tutGrid.querySelector(".empty");
    if (!msg) { msg = el("p", "empty"); tutGrid.append(msg); }
    msg.textContent = shown ? "" : (tutBlocks.length ? "Tidak ada tutorial yang cocok." : "Belum ada tutorial.");
    msg.hidden = !!shown;
  }
  tutSearch.addEventListener("input", filterTuts);
  let tutCat = "Semua";
  function buildTutCats() {
    const box = $("#tutCats"); box.replaceChildren();
    if (!tutBlocks.some(b => b._hasCat)) { box.hidden = true; return; } // kolom kategori belum ada
    ["Semua", "Tutorial", "Panduan", "FAQ", "Video"].forEach(n => {
      const b = el("button", "filter" + (n === tutCat ? " active" : ""), n); b.type = "button";
      b.addEventListener("click", () => { tutCat = n; box.querySelectorAll(".filter").forEach(x => x.classList.toggle("active", x === b)); filterTuts(); });
      box.append(b);
    });
    box.hidden = false;
  }
  if (cfg.SUPABASE_URL) {
    fetch(cfg.SUPABASE_URL + "/rest/v1/tutorials?select=*&order=created_at.desc", { headers: { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY } })
      .then(r => { if (r.status === 404) return []; if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => { tutGrid.replaceChildren(); tutBlocks = (Array.isArray(d) ? d : []).map(buildTut); tutGrid.append(...tutBlocks); buildTutCats(); filterTuts(); })
      .catch(() => { tutGrid.replaceChildren(el("p", "empty", "Tutorial belum dapat dimuat. Coba muat ulang halaman.")); });
  } else filterTuts();

  // ===== Request aplikasi & komentar =====
  const H = { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY };
  const cmtList = $("#cmtList");
  function loadComments() {
    if (!cfg.SUPABASE_URL || !cmtList) return;
    fetch(cfg.SUPABASE_URL + "/rest/v1/feedback?select=name,message,created_at&type=eq.comment&order=created_at.desc&limit=20", { headers: H })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => {
        cmtList.replaceChildren();
        if (!Array.isArray(d) || !d.length) { cmtList.append(el("p", "fb-note", "Belum ada komentar. Jadilah yang pertama!")); return; }
        d.forEach(x => {
          const c = el("div", "cmt"), top = el("div");
          top.append(el("b", "", x.name || "Anonim"), el("small", "", new Date(x.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })));
          c.append(top, el("p", "", x.message)); cmtList.append(c);
        });
      })
      .catch(() => { cmtList.replaceChildren(el("p", "fb-note", "Komentar belum dapat dimuat. Coba muat ulang halaman.")); });
  }
  function bindFeedback(form, type) {
    const out = form.querySelector(".fb-msg");
    const say2 = (t, ok) => { out.textContent = t; out.className = "fb-msg " + (ok ? "ok" : "err"); out.hidden = false; };
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const fd = new FormData(form), g = k => (fd.get(k) || "").toString().trim();
      if (g("website")) { say2("Terima kasih!", true); form.reset(); return; }
      if (type === "request" && !g("subject")) { say2("Tulis aplikasi yang Anda inginkan.", false); return; }
      if (g("message").length < (type === "request" ? 10 : 5)) { say2(type === "request" ? "Ceritakan kebutuhan Anda minimal 10 karakter." : "Komentar terlalu pendek.", false); return; }
      let last = 0; try { last = +localStorage.getItem("prad-fb") || 0; } catch (err) {}
      if (Date.now() - last < 60000) { say2("Mohon tunggu sebentar sebelum mengirim lagi.", false); return; }
      const btn = form.querySelector("button[type=submit]"); btn.disabled = true;
      try {
        const r = await fetch(cfg.SUPABASE_URL + "/rest/v1/feedback", { method: "POST", headers: { ...H, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ type, name: g("name") || null, contact: g("contact") || null, subject: g("subject") || null, message: g("message") }) });
        if (!r.ok) throw new Error(r.status);
        try { localStorage.setItem("prad-fb", String(Date.now())); } catch (err) {}
        form.reset(); if (type === "comment") loadComments();
        say2(type === "request" ? "Terima kasih! Request Anda sudah kami terima." : "Terima kasih! Komentar Anda sudah dikirim.", true);
      } catch (err) { say2("Gagal mengirim. Coba lagi beberapa saat lagi.", false); }
      btn.disabled = false;
    });
  }
  if ($("#reqForm")) { bindFeedback($("#reqForm"), "request"); bindFeedback($("#cmtForm"), "comment"); loadComments(); }
})();

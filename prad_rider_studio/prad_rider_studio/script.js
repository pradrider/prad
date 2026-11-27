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

  const grid = $("#appGrid"), more = $("#moreBtn"), search = $("#searchInput");
  const modal = $("#detailModal"), detailContent = $("#detailContent");
  let apps = [], all = false, cat = "All";
  const norm = c => ({ Study: "Education", Tools: "Utilities" })[c] || c;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  function safeUrl(value) { return /^https:\/\//i.test(value || "") ? value : ""; }

  function openDetail(app) {
    detailContent.replaceChildren();
    const head = el("div", "detail-head");
    head.append(el("div", "detail-app-icon", (app.name || "?").trim().charAt(0).toUpperCase()));
    const titleWrap = el("div");
    titleWrap.append(el("h2", "", app.name || "Aplikasi"), el("div", "detail-meta"));
    const meta = titleWrap.querySelector(".detail-meta");
    [norm(app.category || "Aplikasi"), app.version ? "Versi " + app.version : "", app.status || ""].filter(Boolean).forEach(x => meta.append(el("span", "", x)));
    head.append(titleWrap); detailContent.append(head);

    if (Array.isArray(app.screenshots) && app.screenshots.length) {
      const sec = el("section", "detail-section"); sec.append(el("h3", "", "Tampilan Aplikasi"));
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
      if (gallery.children.length) { sec.append(gallery); detailContent.append(sec); }
    }
    const desc = app.long_description || app.description;
    if (desc) { const sec = el("section", "detail-section"); sec.append(el("h3", "", "Tentang Aplikasi"), el("div", "detail-description", desc)); detailContent.append(sec); }
    if (Array.isArray(app.features) && app.features.length) {
      const sec = el("section", "detail-section"); sec.append(el("h3", "", "Fitur Unggulan"));
      const ul = el("ul", "detail-features"); app.features.forEach(f => ul.append(el("li", "", f))); sec.append(ul); detailContent.append(sec);
    }
    const specs = [
      ["Versi", app.version], ["Ukuran file", app.file_size], ["Persyaratan", app.requirements],
      ["Tanggal rilis", app.release_date ? new Date(app.release_date + "T00:00:00").toLocaleDateString("id-ID", {day:"numeric",month:"long",year:"numeric"}) : ""]
    ].filter(x => x[1]);
    if (specs.length) {
      const sec = el("section", "detail-section"); sec.append(el("h3", "", "Informasi Aplikasi"));
      const box = el("div", "detail-specs"); specs.forEach(([k,v]) => { const item=el("div","detail-spec"); item.append(el("small","",k),el("b","",v)); box.append(item); });
      sec.append(box); detailContent.append(sec);
    }
    const download = safeUrl(app.download_url);
    const actions = el("div", "detail-download");
    if (download && app.status !== "Coming Soon") {
      const a = el("a", "dl"); a.href = download; a.target = "_blank"; a.rel = "noopener"; a.append(el("span","","↓"), document.createTextNode(" Download APK")); actions.append(a);
    } else actions.append(el("span", "dl off", "Download belum tersedia"));
    detailContent.append(actions);
    modal.hidden = false; document.body.style.overflow = "hidden";
    $("#detailClose").focus();
  }
  function closeDetail() { modal.hidden = true; document.body.style.overflow = ""; }
  $("#detailClose").addEventListener("click", closeDetail);
  modal.addEventListener("click", e => { if (e.target === modal) closeDetail(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeDetail(); const lb = $(".lightbox"); if (lb) lb.remove(); } });

  function render() {
    grid.replaceChildren();
    const q = search.value.trim().toLowerCase();
    const list = apps.filter(a => (cat === "All" || norm(a.category) === cat) && (!q || (a.name + " " + (a.description || "") + " " + (a.long_description || "")).toLowerCase().includes(q)));
    const filtering = cat !== "All" || !!q;
    if (!list.length) { grid.append(el("p", "empty", apps.length ? "Tidak ada aplikasi yang cocok dengan pencarian." : "Belum ada aplikasi.")); more.hidden = true; return; }
    (all || filtering ? list : list.slice(0, 4)).forEach(a => {
      const c = el("article", "card");
      const url = safeUrl(a.download_url), canDownload = a.status !== "Coming Soon" && url;
      const icon = el("div", "app-ic", (a.name || "?").trim().charAt(0).toUpperCase());
      c.append(icon, el("span", "category", norm(a.category || "").toUpperCase()), el("h3", "", a.name), el("p", "", a.description || a.long_description || ""));
      const actions = el("div", "card-actions");
      const detail = el("button", "detail-btn", "Detail aplikasi"); detail.type = "button"; detail.addEventListener("click", () => openDetail(a)); actions.append(detail);
      if (canDownload) { const b = el("a", "dl", "Download"); b.href = url; b.target="_blank"; b.rel="noopener"; actions.append(b); }
      c.append(actions); grid.append(c);
    });
    more.hidden = filtering || list.length <= 4;
    more.firstChild.textContent = all ? "Tampilkan Lebih Sedikit " : "Lihat Semua Aplikasi ";
  }
  more.addEventListener("click", () => { all = !all; render(); });
  search.addEventListener("input", render);
  $$("#filterList .filter").forEach(b => b.addEventListener("click", () => {
    cat = b.dataset.filter; $$("#filterList .filter").forEach(x => x.classList.toggle("active", x === b)); render();
  }));
  if (cfg.SUPABASE_URL) {
    fetch(cfg.SUPABASE_URL + "/rest/v1/apps?select=*&order=created_at.desc", { headers: { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY } })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => { apps = Array.isArray(d) ? d : []; render(); })
      .catch(() => { grid.replaceChildren(el("p", "empty", "Katalog belum dapat dimuat. Coba muat ulang halaman.")); });
  } else render();

  const upd = $("#updList");
  if (cfg.SUPABASE_URL && upd) {
    fetch(cfg.SUPABASE_URL + "/rest/v1/app_updates?select=*&order=created_at.desc&limit=5", { headers: { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY } })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => {
        if (!Array.isArray(d) || !d.length) return;
        upd.replaceChildren(...d.map(u => {
          const c = el("div", "upd-card upd-item"), body = el("div"), top = el("div", "upd-top");
          top.append(el("span", "chip", u.version || "UPDATE"), el("small", "", new Date(u.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })));
          body.append(top, el("h3", "", u.app_name), el("p", "", u.notes || "")); c.append(el("div", "upd-sym", "↻"), body); return c;
        }));
      }).catch(() => {});
  }
})();

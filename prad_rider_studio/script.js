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

  // ===== Katalog dari Supabase =====
  const grid = $("#appGrid"), more = $("#moreBtn"), search = $("#searchInput");
  let apps = [], all = false, cat = "All";
  const norm = c => ({ Study: "Education", Tools: "Utilities" })[c] || c;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  function render() {
    grid.replaceChildren();
    const q = search.value.trim().toLowerCase();
    const list = apps.filter(a => (cat === "All" || norm(a.category) === cat) && (!q || (a.name + " " + (a.description || "")).toLowerCase().includes(q)));
    const filtering = cat !== "All" || !!q;
    if (!list.length) { grid.append(el("p", "empty", apps.length ? "Tidak ada aplikasi yang cocok dengan pencarian." : "Belum ada aplikasi.")); more.hidden = true; return; }
    (all || filtering ? list : list.slice(0, 4)).forEach(a => {
      const c = el("article", "card");
      const url = /^https:\/\//i.test(a.download_url || "") ? a.download_url : null;
      const ok = a.status !== "Coming Soon" && url;
      const b = el(ok ? "a" : "span", "dl" + (ok ? "" : " off"));
      if (ok) { b.href = url; b.rel = "noopener"; b.innerHTML = '<svg class="ic"><use href="#i-dl"/></svg>'; b.append("Download APK"); }
      else b.textContent = "Segera Hadir";
      c.append(el("div", "app-ic", (a.name || "?").trim().charAt(0).toUpperCase()), el("span", "category", norm(a.category || "").toUpperCase()), el("h3", "", a.name), el("p", "", a.description || ""), b);
      grid.append(c);
    });
    more.hidden = filtering || list.length <= 4;
    more.firstChild.textContent = all ? "Tampilkan Lebih Sedikit " : "Lihat Semua Aplikasi ";
  }
  more.addEventListener("click", () => { all = !all; render(); });
  search.addEventListener("input", render);
  $$("#filterList .filter").forEach(b => b.addEventListener("click", () => {
    cat = b.dataset.filter;
    $$("#filterList .filter").forEach(x => x.classList.toggle("active", x === b));
    render();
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
        if (!Array.isArray(d) || !d.length) return; // tetap tampilkan kartu "Coming soon"
        upd.replaceChildren(...d.map(u => {
          const c = el("div", "upd-card upd-item"), body = el("div"), top = el("div", "upd-top");
          top.append(el("span", "chip", u.version || "UPDATE"), el("small", "", new Date(u.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })));
          body.append(top, el("h3", "", u.app_name), el("p", "", u.notes || ""));
          c.append(el("div", "upd-sym", "↻"), body);
          return c;
        }));
      })
      .catch(() => {});
  }
})();

(() => {
  const cfg = window.PRAD_CONFIG;
  const db = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  const $ = id => document.getElementById(id);
  let editingId = null;
  let existingScreenshots = [];
  let existingIcon = "", oldIcon = "", removeIcon = false;
  const views = { login: $("loginView"), dash: $("dashView") };

  function msg(text, type) {
    const el = $("msg");
    if (!text) { el.hidden = true; return; }
    el.textContent = text;
    el.className = "admin-msg" + (type ? " " + type : "");
    el.hidden = false;
  }
  function show(view) {
    views.login.hidden = view !== "login";
    views.dash.hidden = view !== "dash";
    $("logoutBtn").hidden = view !== "dash";
  }
  async function checkAdmin() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) { show("login"); return; }
    const { data, error } = await db.rpc("is_admin");
    if (error) { msg("Gagal memeriksa hak admin: " + error.message + " (periksa SQL Supabase).", "err"); show("login"); return; }
    if (data !== true) {
      await db.auth.signOut(); msg("Akun ini bukan admin.", "err"); show("login"); return;
    }
    $("whoami").textContent = "Masuk sebagai " + session.user.email;
    show("dash"); loadApps(); loadUpdates(); loadTutorials(); loadFeedback(); loadReviews();
  }
  $("loginForm").addEventListener("submit", async e => {
    e.preventDefault(); msg(""); $("loginBtn").disabled = true;
    const { error } = await db.auth.signInWithPassword({ email: $("email").value.trim(), password: $("password").value });
    $("loginBtn").disabled = false;
    if (error) { msg("Login gagal: " + error.message, "err"); return; }
    $("password").value = ""; checkAdmin();
  });
  $("logoutBtn").addEventListener("click", async () => {
    await db.auth.signOut(); msg("Berhasil keluar.", "ok"); show("login");
  });

  function renderPreview(urls) {
    const box = $("screenshotPreview"); box.replaceChildren();
    urls.forEach(url => { const img = document.createElement("img"); img.src = url; img.alt = "Screenshot aplikasi"; box.append(img); });
  }
  $("aScreenshots").addEventListener("change", () => {
    const files = [...$("aScreenshots").files];
    const invalid = files.find(f => !["image/jpeg","image/png","image/webp"].includes(f.type) || f.size > 5*1024*1024);
    if (invalid) { msg("Screenshot harus JPG, PNG, atau WebP dan maksimal 5 MB per gambar.", "err"); $("aScreenshots").value = ""; return; }
    renderPreview([...existingScreenshots, ...files.map(f => URL.createObjectURL(f))]);
  });

  const ICON_MARK = "/object/public/app-screenshots/";
  function renderIcon(src) {
    const box = $("iconPreview"); box.replaceChildren();
    if (!src) return;
    const im = document.createElement("img"); im.src = src; im.alt = "Logo aplikasi"; box.append(im);
    if (existingIcon && src === existingIcon) {
      const b = document.createElement("button"); b.type = "button"; b.textContent = "Hapus logo";
      b.addEventListener("click", () => { removeIcon = true; existingIcon = ""; $("aIcon").value = ""; renderIcon(""); });
      box.append(b);
    }
  }
  $("aIcon").addEventListener("change", () => {
    const f = $("aIcon").files[0];
    if (!f) { renderIcon(existingIcon); return; }
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 10 * 1024 * 1024) { msg("Logo harus JPG, PNG, atau WebP dan maksimal 10 MB.", "err"); $("aIcon").value = ""; return; }
    renderIcon(URL.createObjectURL(f));
  });
  async function iconBlob(file) {
    // Seluruh gambar dimuat utuh (tidak dipotong), diletakkan di tengah kanvas persegi transparan.
    const bmp = await createImageBitmap(file), k = Math.min(256 / bmp.width, 256 / bmp.height);
    const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
    const c = document.createElement("canvas"); c.width = c.height = 256;
    c.getContext("2d").drawImage(bmp, (256 - w) / 2, (256 - h) / 2, w, h);
    return new Promise(r => c.toBlob(r, "image/png"));
  }
  async function uploadIcon(appId) {
    const f = $("aIcon").files[0];
    if (!f) return removeIcon ? "" : existingIcon;
    const blob = await iconBlob(f);
    if (!blob) throw new Error("Logo tidak dapat diproses.");
    const path = `${appId}/icon-${Date.now()}.png`;
    const { error } = await db.storage.from("app-screenshots").upload(path, blob, { cacheControl: "3600", upsert: false, contentType: "image/png" });
    if (error) throw new Error("Upload logo gagal: " + error.message);
    return db.storage.from("app-screenshots").getPublicUrl(path).data.publicUrl;
  }

  async function uploadScreenshots(appId) {
    const files = [...$("aScreenshots").files];
    const urls = [...existingScreenshots];
    for (const file of files) {
      const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
      const path = `${appId}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
      const { error } = await db.storage.from("app-screenshots").upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type });
      if (error) throw new Error("Upload screenshot gagal: " + error.message);
      const { data } = db.storage.from("app-screenshots").getPublicUrl(path);
      urls.push(data.publicUrl);
    }
    return urls;
  }

  async function loadApps() {
    const { data, error } = await db.from("apps").select("*").order("created_at", { ascending: false });
    const list = $("appList"); list.replaceChildren();
    if (error) { msg("Gagal memuat aplikasi: " + error.message, "err"); return; }
    $("appNames").replaceChildren(...data.map(a => { const o = document.createElement("option"); o.value = a.name; return o; }));
    if (!data.length) { const p = document.createElement("p"); p.className = "admin-sub"; p.textContent = "Belum ada aplikasi."; list.append(p); return; }
    data.forEach(app => {
      const item = document.createElement("div"); item.className = "admin-item";
      const info = document.createElement("div"); info.className = "admin-info";
      if (app.icon_url || app.screenshots?.[0]) { const im = document.createElement("img"); im.className = "thumb"; im.src = app.icon_url || app.screenshots[0]; im.alt = ""; if (app.icon_url) { im.style.height = "48px"; im.style.width = "48px"; im.style.objectFit = "contain"; im.style.borderRadius = "12px"; } info.append(im); }
      const text = document.createElement("div");
      const h = document.createElement("h3"); h.textContent = app.name;
      const s = document.createElement("small"); s.textContent = `${app.category} · ${app.status} · ${(app.screenshots || []).length} screenshot`;
      text.append(h, s); info.append(text);
      const actions = document.createElement("div"); actions.style.cssText = "display:flex;gap:8px;flex-shrink:0";
      const edit = document.createElement("button"); edit.textContent = "Edit"; edit.className = "edit-btn"; edit.addEventListener("click", () => startEdit(app));
      const del = document.createElement("button"); del.textContent = "Hapus";
      del.addEventListener("click", async () => {
        if (!confirm(`Hapus "${app.name}" dari katalog?`)) return;
        const { error: err } = await db.from("apps").delete().eq("id", app.id);
        if (err) msg("Gagal menghapus: " + err.message, "err"); else { msg("Aplikasi dihapus dari katalog. File screenshot di Storage perlu dihapus bila tidak digunakan lagi.", "ok"); loadApps(); }
      });
      actions.append(edit, del); item.append(info, actions); list.append(item);
    });
  }

  function startEdit(app) {
    editingId = app.id; existingScreenshots = Array.isArray(app.screenshots) ? [...app.screenshots] : [];
    $("aName").value = app.name || ""; $("aCategory").value = app.category || "Education";
    $("aDesc").value = app.description || ""; $("aLongDesc").value = app.long_description || "";
    $("aFeatures").value = Array.isArray(app.features) ? app.features.join("\n") : "";
    $("aVersion").value = app.version || ""; $("aSize").value = app.file_size || "";
    $("aRequirements").value = app.requirements || ""; $("aReleaseDate").value = app.release_date || "";
    $("aStatus").value = app.status || "Coming Soon"; $("aUrl").value = app.download_url || "";
    $("aScreenshots").value = ""; renderPreview(existingScreenshots);
    existingIcon = app.icon_url || ""; oldIcon = existingIcon; removeIcon = false; $("aIcon").value = ""; renderIcon(existingIcon);
    $("saveBtn").textContent = "Simpan perubahan"; $("cancelBtn").hidden = false;
    msg("Mengedit: " + app.name + ". Screenshot baru akan ditambahkan ke galeri yang sudah ada.", "ok");
    $("appForm").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function resetForm() {
    editingId = null; existingScreenshots = []; existingIcon = ""; oldIcon = ""; removeIcon = false; $("appForm").reset(); renderIcon("");
    $("saveBtn").textContent = "Tambah aplikasi"; $("cancelBtn").hidden = true; renderPreview([]);
  }
  $("cancelBtn").addEventListener("click", () => { resetForm(); msg(""); });

  $("appForm").addEventListener("submit", async e => {
    e.preventDefault(); msg("");
    const url = $("aUrl").value.trim();
    if (url && !/^https:\/\//i.test(url)) { msg("Link unduhan harus diawali https://", "err"); return; }
    $("saveBtn").disabled = true;
    try {
      const wasEditing = !!editingId;
      const appId = editingId || crypto.randomUUID();
      const screenshots = await uploadScreenshots(appId);
      const iconUrl = await uploadIcon(appId);
      const row = {
        id: appId,
        name: $("aName").value.trim(), category: $("aCategory").value,
        description: $("aDesc").value.trim() || null,
        long_description: $("aLongDesc").value.trim() || null,
        features: $("aFeatures").value.split("\n").map(x => x.trim()).filter(Boolean),
        version: $("aVersion").value.trim() || null,
        file_size: $("aSize").value.trim() || null,
        requirements: $("aRequirements").value.trim() || null,
        release_date: $("aReleaseDate").value || null,
        screenshots, icon_url: iconUrl || null,
        status: $("aStatus").value, download_url: url || null
      };
      const { error } = wasEditing
        ? await db.from("apps").update(row).eq("id", editingId)
        : await db.from("apps").insert(row);
      if (error) throw new Error("Gagal menyimpan: " + error.message + (/icon_url/i.test(error.message) ? " (jalankan SQL supabase_icon_migration.sql di Supabase)" : ""));
      if (oldIcon && oldIcon !== iconUrl) { const i = oldIcon.indexOf(ICON_MARK); if (i >= 0) await db.storage.from("app-screenshots").remove([decodeURIComponent(oldIcon.slice(i + ICON_MARK.length))]); }
      resetForm(); msg(wasEditing ? "Perubahan aplikasi berhasil disimpan." : "Aplikasi berhasil ditambahkan.", "ok"); loadApps();
    } catch (err) { msg(err.message || "Terjadi kesalahan saat menyimpan.", "err"); }
    finally { $("saveBtn").disabled = false; }
  });

  async function loadUpdates() {
    const { data, error } = await db.from("app_updates").select("*").order("created_at", { ascending: false });
    const list = $("updList"); list.replaceChildren();
    if (error) { msg("Gagal memuat pembaruan: " + error.message, "err"); return; }
    if (!data.length) { const p = document.createElement("p"); p.className = "admin-sub"; p.textContent = "Belum ada pembaruan."; list.append(p); return; }
    data.forEach(u => {
      const item = document.createElement("div"); item.className = "admin-item";
      const info = document.createElement("div"); const h = document.createElement("h3"); h.textContent = u.app_name + (u.version ? " · " + u.version : "");
      const n = document.createElement("small"); n.style.display = "block"; n.textContent = u.notes || ""; info.append(h, n);
      const del = document.createElement("button"); del.textContent = "Hapus";
      del.addEventListener("click", async () => { if (!confirm("Hapus pembaruan ini?")) return; const { error: err } = await db.from("app_updates").delete().eq("id", u.id); if (err) msg("Gagal menghapus: " + err.message, "err"); else { msg("Pembaruan dihapus.", "ok"); loadUpdates(); } });
      item.append(info, del); list.append(item);
    });
  }
  $("updForm").addEventListener("submit", async e => {
    e.preventDefault(); msg("");
    const { error } = await db.from("app_updates").insert({ app_name: $("uApp").value.trim(), version: $("uVer").value.trim() || null, notes: $("uNotes").value.trim() || null });
    if (error) { msg("Gagal menambah pembaruan: " + error.message, "err"); return; }
    e.target.reset(); msg("Pembaruan ditambahkan.", "ok"); loadUpdates();
  });
  // ===== Tutorial =====
  const TUT_MIME = { pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", txt: "text/plain", csv: "text/csv", zip: "application/zip", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };
  const TUT_HELP = "PDF, Word (.docx), TXT, dan gambar tampil langsung di halaman. Jenis lain (.doc, Excel, PowerPoint, CSV, ZIP) hanya bisa diunduh. Maksimal 25 MB.";
  let tutEditing = null;
  $("tFileInfo").textContent = TUT_HELP;
  function tutReset() { tutEditing = null; $("tutForm").reset(); $("tSave").textContent = "Tambah tutorial"; $("tCancel").hidden = true; $("tFileInfo").textContent = TUT_HELP; }
  $("tCancel").addEventListener("click", () => { tutReset(); msg(""); });
  async function loadTutorials() {
    const { data, error } = await db.from("tutorials").select("*").order("created_at", { ascending: false });
    const list = $("tutList"); list.replaceChildren();
    if (error) { msg("Gagal memuat tutorial: " + error.message + " (sudah menjalankan SQL tutorial?)", "err"); return; }
    if (!data.length) { const p = document.createElement("p"); p.className = "admin-sub"; p.textContent = "Belum ada tutorial."; list.append(p); return; }
    data.forEach(t => {
      const item = document.createElement("div"); item.className = "admin-item";
      const info = document.createElement("div");
      const h = document.createElement("h3"); h.textContent = t.title;
      const s = document.createElement("small"); s.style.display = "block";
      s.textContent = [t.category, t.file_name || (t.link_url ? "Tautan" : ""), t.app_name].filter(Boolean).join(" · ");
      info.append(h, s);
      const acts = document.createElement("div"); acts.style.cssText = "display:flex;gap:8px;flex-shrink:0";
      const edit = document.createElement("button"); edit.textContent = "Edit"; edit.className = "edit-btn";
      edit.addEventListener("click", () => {
        tutEditing = t; $("tTitle").value = t.title || ""; $("tCat").value = t.category || "Tutorial"; $("tApp").value = t.app_name || ""; $("tLink").value = t.link_url || ""; $("tDesc").value = t.description || ""; $("tFile").value = "";
        $("tFileInfo").textContent = t.file_name ? `File saat ini: ${t.file_name}. Pilih file baru hanya jika ingin menggantinya.` : TUT_HELP;
        $("tSave").textContent = "Simpan perubahan"; $("tCancel").hidden = false;
        msg("Mengedit: " + t.title, "ok"); $("tutForm").scrollIntoView({ behavior: "smooth", block: "start" });
      });
      const del = document.createElement("button"); del.textContent = "Hapus";
      del.addEventListener("click", async () => {
        if (!confirm(`Hapus tutorial "${t.title}"?`)) return;
        const { error: err } = await db.from("tutorials").delete().eq("id", t.id);
        if (err) { msg("Gagal menghapus: " + err.message, "err"); return; }
        if (t.file_path) await db.storage.from("tutorials").remove([t.file_path]);
        msg("Tutorial dihapus.", "ok"); loadTutorials();
      });
      acts.append(edit, del); item.append(info, acts); list.append(item);
    });
  }
  $("tutForm").addEventListener("submit", async e => {
    e.preventDefault(); msg("");
    const file = $("tFile").files[0], link = $("tLink").value.trim();
    if (link && !/^https:\/\//i.test(link)) { msg("Tautan harus diawali https://", "err"); return; }
    if (!file && !link && !$("tDesc").value.trim() && !(tutEditing && tutEditing.file_url)) { msg("Isi minimal salah satu: deskripsi, file, atau tautan.", "err"); return; }
    let fi = null;
    $("tSave").disabled = true;
    if (file) {
      const ext = (file.name.split(".").pop() || "").toLowerCase();
      if (!TUT_MIME[ext]) { $("tSave").disabled = false; msg("Jenis file ." + ext + " tidak didukung. Gunakan PDF, Word, Excel, PowerPoint, TXT, CSV, ZIP, atau gambar.", "err"); return; }
      if (file.size > 25 * 1024 * 1024) { $("tSave").disabled = false; msg("Ukuran file maksimal 25 MB.", "err"); return; }
      msg("Mengunggah file…", "ok");
      const path = `${crypto.randomUUID()}/${file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-")}`;
      const { error: ue } = await db.storage.from("tutorials").upload(path, file, { contentType: TUT_MIME[ext], cacheControl: "3600" });
      if (ue) { $("tSave").disabled = false; msg("Gagal mengunggah file: " + ue.message + " (sudah menjalankan SQL tutorial?)", "err"); return; }
      fi = { file_path: path, file_url: db.storage.from("tutorials").getPublicUrl(path).data.publicUrl, file_name: file.name, file_ext: ext, file_size: file.size };
    }
    const row = { title: $("tTitle").value.trim(), app_name: $("tApp").value.trim() || null, description: $("tDesc").value.trim() || null, link_url: link || null, ...(fi || {}) };
    const save = r => tutEditing ? db.from("tutorials").update(r).eq("id", tutEditing.id) : db.from("tutorials").insert(r);
    row.category = $("tCat").value;
    let { error } = await save(row);
    if (error && /category/i.test(error.message || "")) { // kolom kategori belum ada: simpan tanpa kategori
      delete row.category; ({ error } = await save(row));
      if (!error) msg("Tersimpan tanpa kategori: jalankan supabase_tutorial_category_migration.sql di Supabase dulu.", "err");
    }
    $("tSave").disabled = false;
    if (error) { if (fi) await db.storage.from("tutorials").remove([fi.file_path]); msg("Gagal menyimpan tutorial: " + error.message, "err"); return; }
    if (fi && tutEditing && tutEditing.file_path) await db.storage.from("tutorials").remove([tutEditing.file_path]);
    const was = !!tutEditing; tutReset(); if (row.category) msg(was ? "Tutorial diperbarui." : "Tutorial ditambahkan.", "ok"); loadTutorials();
  });
  // ===== Request & Komentar =====
  let fbFilter = "all";
  $("fbFilter").addEventListener("click", e => {
    const b = e.target.closest(".fb-tab"); if (!b) return;
    fbFilter = b.dataset.f; document.querySelectorAll(".fb-tab").forEach(x => x.classList.toggle("active", x === b)); loadFeedback();
  });
  async function loadFeedback() {
    const { data, error } = await db.from("feedback").select("*").order("created_at", { ascending: false });
    const list = $("fbList"); list.replaceChildren();
    if (error) { msg("Gagal memuat request/komentar: " + error.message + " (sudah menjalankan SQL feedback?)", "err"); return; }
    const rows = data.filter(x => fbFilter === "all" || (fbFilter === "pending" ? (x.type === "comment" && !x.approved) : x.type === fbFilter));
    if (!rows.length) { const p = document.createElement("p"); p.className = "admin-sub"; p.textContent = "Belum ada data."; list.append(p); return; }
    rows.forEach(x => {
      const item = document.createElement("div"); item.className = "admin-item fb-item";
      const head = document.createElement("div"); head.className = "fb-head";
      const badge = document.createElement("span"); badge.className = "fb-badge" + (x.type === "comment" ? (x.approved ? " ok" : " wait") : ""); badge.textContent = x.type === "request" ? "REQUEST" : (x.approved ? "KOMENTAR · TAMPIL" : "KOMENTAR · DISEMBUNYIKAN");
      const who = document.createElement("strong"); who.textContent = x.name || "Anonim";
      const meta = document.createElement("small"); meta.textContent = [x.contact, new Date(x.created_at).toLocaleString("id-ID")].filter(Boolean).join(" · ");
      head.append(badge, who, meta);
      item.append(head);
      if (x.subject) { const s = document.createElement("h3"); s.textContent = x.subject; item.append(s); }
      const body = document.createElement("div"); body.className = "fb-body"; body.textContent = x.message; item.append(body);
      const acts = document.createElement("div"); acts.className = "fb-acts";
      if (x.type === "comment") {
        const t = document.createElement("button"); t.type = "button"; t.textContent = x.approved ? "Sembunyikan" : "Tampilkan lagi";
        t.addEventListener("click", async () => { const { error: er } = await db.from("feedback").update({ approved: !x.approved }).eq("id", x.id); if (er) msg("Gagal mengubah: " + er.message, "err"); else loadFeedback(); });
        acts.append(t);
      }
      if (x.type === "request") { // komentar hanya bisa disembunyikan, tidak bisa dihapus
        const d = document.createElement("button"); d.type = "button"; d.className = "del"; d.textContent = "Hapus";
        d.addEventListener("click", async () => { if (!confirm("Hapus pesan ini?")) return; const { error: er } = await db.from("feedback").delete().eq("id", x.id); if (er) msg("Gagal menghapus: " + er.message, "err"); else loadFeedback(); });
        acts.append(d);
      }
      item.append(acts); list.append(item);
    });
  }

  // ===== Rating & Ulasan (hanya bisa disembunyikan) =====
  async function loadReviews() {
    const list = $("rvList"); if (!list) return; list.replaceChildren();
    const { data, error } = await db.from("app_reviews").select("*").order("created_at", { ascending: false }).limit(200);
    if (error) { const p = document.createElement("p"); p.className = "admin-sub"; p.textContent = "Ulasan belum bisa dimuat (sudah menjalankan SQL supabase_reviews_migration.sql?)"; list.append(p); return; }
    if (!data.length) { const p = document.createElement("p"); p.className = "admin-sub"; p.textContent = "Belum ada ulasan."; list.append(p); return; }
    data.forEach(x => {
      const item = document.createElement("div"); item.className = "admin-item fb-item";
      const head = document.createElement("div"); head.className = "fb-head";
      const badge = document.createElement("span"); badge.className = "fb-badge" + (x.hidden ? " wait" : " ok"); badge.textContent = (x.hidden ? "DISEMBUNYIKAN" : "TAMPIL") + " · " + "★".repeat(x.rating);
      const who = document.createElement("strong"); who.textContent = (x.name || "Anonim") + " → " + x.app_name;
      const meta = document.createElement("small"); meta.textContent = new Date(x.created_at).toLocaleString("id-ID");
      head.append(badge, who, meta); item.append(head);
      if (x.message) { const b = document.createElement("div"); b.className = "fb-body"; b.textContent = x.message; item.append(b); }
      const acts = document.createElement("div"); acts.className = "fb-acts";
      const t = document.createElement("button"); t.type = "button"; t.textContent = x.hidden ? "Tampilkan lagi" : "Sembunyikan";
      t.addEventListener("click", async () => { const { error: er } = await db.from("app_reviews").update({ hidden: !x.hidden }).eq("id", x.id); if (er) msg("Gagal mengubah: " + er.message, "err"); else loadReviews(); });
      acts.append(t); item.append(acts); list.append(item);
    });
  }

  // Penghitung kata/karakter untuk semua kolom deskripsi (batas 30.000 karakter, sekitar 4.000 kata)
  const counters = ["aDesc", "aLongDesc", "uNotes", "tDesc"].map(id => {
    const t = $(id), s = document.createElement("small"); s.className = "field-help"; t.after(s);
    const upd = () => { const w = (t.value.trim().match(/\S+/g) || []).length; s.textContent = w.toLocaleString("id-ID") + " kata · " + t.value.length.toLocaleString("id-ID") + " dari 30.000 karakter"; };
    t.addEventListener("input", upd); upd(); return upd;
  });
  setInterval(() => counters.forEach(f => f()), 400);

  checkAdmin();
})();

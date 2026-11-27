(() => {
  const cfg = window.PRAD_CONFIG;
  const db = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  const $ = id => document.getElementById(id);
  let editingId = null;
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
    if (error) { msg("Gagal memeriksa hak admin: " + error.message + " (sudah menjalankan supabase_setup.sql?)", "err"); show("login"); return; }
    if (data !== true) {
      await db.auth.signOut();
      msg("Akun ini bukan admin.", "err");
      show("login");
      return;
    }
    $("whoami").textContent = "Masuk sebagai " + session.user.email;
    show("dash");
    loadApps();
    loadUpdates();
  }

  $("loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    msg("");
    $("loginBtn").disabled = true;
    const { error } = await db.auth.signInWithPassword({ email: $("email").value.trim(), password: $("password").value });
    $("loginBtn").disabled = false;
    if (error) { msg("Login gagal: " + error.message, "err"); return; }
    $("password").value = "";
    checkAdmin();
  });

  $("logoutBtn").addEventListener("click", async () => {
    await db.auth.signOut();
    msg("Berhasil keluar.", "ok");
    show("login");
  });

  async function loadApps() {
    const { data, error } = await db.from("apps").select("*").order("created_at", { ascending: false });
    const list = $("appList");
    list.replaceChildren();
    if (error) { msg("Gagal memuat aplikasi: " + error.message, "err"); return; }
    $("appNames").replaceChildren(...data.map(a => { const o = document.createElement("option"); o.value = a.name; return o; }));
    if (!data.length) {
      const p = document.createElement("p");
      p.className = "admin-sub";
      p.textContent = "Belum ada aplikasi.";
      list.append(p);
      return;
    }
    data.forEach(app => {
      const item = document.createElement("div");
      item.className = "admin-item";
      const info = document.createElement("div");
      const h = document.createElement("h3");
      h.textContent = app.name;
      const s = document.createElement("small");
      s.textContent = `${app.category} · ${app.status}`;
      info.append(h, s);
      if (app.description) {
        const d = document.createElement("small");
        d.style.display = "block";
        d.textContent = app.description;
        info.append(d);
      }
      const actions = document.createElement("div");
      actions.style.cssText = "display:flex;gap:8px;flex-shrink:0";
      const edit = document.createElement("button");
      edit.textContent = "Edit";
      edit.className = "edit-btn";
      edit.addEventListener("click", () => startEdit(app));
      const del = document.createElement("button");
      del.textContent = "Hapus";
      del.addEventListener("click", async () => {
        if (!confirm(`Hapus "${app.name}"?`)) return;
        const { error: err } = await db.from("apps").delete().eq("id", app.id);
        if (err) msg("Gagal menghapus: " + err.message, "err"); else { msg("Aplikasi dihapus.", "ok"); loadApps(); }
      });
      actions.append(edit, del);
      item.append(info, actions);
      list.append(item);
    });
  }

  function startEdit(app) {
    editingId = app.id;
    $("aName").value = app.name || "";
    $("aCategory").value = app.category || "Education";
    $("aDesc").value = app.description || "";
    $("aStatus").value = app.status || "Coming Soon";
    $("aUrl").value = app.download_url || "";
    $("saveBtn").textContent = "Simpan perubahan";
    $("cancelBtn").hidden = false;
    msg("Mengedit: " + app.name + ". Kosongkan kolom yang ingin dihapus, lalu simpan.", "ok");
    $("appForm").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetForm() {
    editingId = null;
    $("appForm").reset();
    $("saveBtn").textContent = "Tambah aplikasi";
    $("cancelBtn").hidden = true;
  }

  $("cancelBtn").addEventListener("click", () => { resetForm(); msg(""); });

  $("appForm").addEventListener("submit", async e => {
    e.preventDefault();
    msg("");
    const url = $("aUrl").value.trim();
    if (url && !/^https:\/\//i.test(url)) { msg("Link unduhan harus diawali https://", "err"); return; }
    const row = {
      name: $("aName").value.trim(),
      category: $("aCategory").value,
      description: $("aDesc").value.trim() || null,
      status: $("aStatus").value,
      download_url: url || null
    };
    const wasEditing = !!editingId;
    const { error } = wasEditing
      ? await db.from("apps").update(row).eq("id", editingId)
      : await db.from("apps").insert(row);
    if (error) { msg("Gagal menyimpan: " + error.message, "err"); return; }
    resetForm();
    msg(wasEditing ? "Perubahan disimpan." : "Aplikasi ditambahkan.", "ok");
    loadApps();
  });

  async function loadUpdates() {
    const { data, error } = await db.from("app_updates").select("*").order("created_at", { ascending: false });
    const list = $("updList");
    list.replaceChildren();
    if (error) { msg("Gagal memuat pembaruan: " + error.message + " (sudah menjalankan SQL app_updates?)", "err"); return; }
    if (!data.length) { const p = document.createElement("p"); p.className = "admin-sub"; p.textContent = "Belum ada pembaruan."; list.append(p); return; }
    data.forEach(u => {
      const item = document.createElement("div"); item.className = "admin-item";
      const info = document.createElement("div");
      const h = document.createElement("h3"); h.textContent = u.app_name + (u.version ? " · " + u.version : "");
      const n = document.createElement("small"); n.style.display = "block"; n.textContent = u.notes || "";
      info.append(h, n);
      const del = document.createElement("button"); del.textContent = "Hapus";
      del.addEventListener("click", async () => {
        if (!confirm("Hapus pembaruan ini?")) return;
        const { error: err } = await db.from("app_updates").delete().eq("id", u.id);
        if (err) msg("Gagal menghapus: " + err.message, "err"); else { msg("Pembaruan dihapus.", "ok"); loadUpdates(); }
      });
      item.append(info, del); list.append(item);
    });
  }

  $("updForm").addEventListener("submit", async e => {
    e.preventDefault(); msg("");
    const { error } = await db.from("app_updates").insert({ app_name: $("uApp").value.trim(), version: $("uVer").value.trim() || null, notes: $("uNotes").value.trim() || null });
    if (error) { msg("Gagal menambah pembaruan: " + error.message, "err"); return; }
    e.target.reset(); msg("Pembaruan ditambahkan.", "ok"); loadUpdates();
  });

  checkAdmin();
})();

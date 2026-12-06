(() => {
  const $ = s => document.querySelector(s);
  const grid = $('#grid'), modal = $('#modal'), form = $('#form'), confirmBox = $('#confirm'), loginBox = $('#loginBox');
  let items = [], editingId = null, deleteId = null;
  let key = sessionStorage.getItem('adminKey') || '';
  let admin = false;

  /* ---------- Komunikasi dengan server (REST API) ---------- */
  async function api(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: {'Content-Type': 'application/json', 'x-admin-key': key},
      body: body ? JSON.stringify(body) : undefined
    });
    if (res.status === 401) { setAdmin(false); throw new Error('Sesi admin tidak valid.'); }
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Terjadi kesalahan.');
    return res.status === 204 ? null : res.json();
  }
  async function refresh() {          // READ
    try { items = await api('GET', '/api/projects'); } catch (e) { toast(e.message); }
    render();
  }

  function setAdmin(on, newKey) {
    admin = on; key = on ? newKey ?? key : '';
    if (on) sessionStorage.setItem('adminKey', key); else sessionStorage.removeItem('adminKey');
    $('#loginBtn').textContent = on ? 'Keluar' : 'Masuk admin';
    render();
  }

  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2400); }
  const safeLink = u => /^https?:\/\//i.test(u) ? u : '';

  function render() {
    const q = $('#search').value.trim().toLowerCase(), cat = $('#filter').value;
    const list = items.filter(p => (!cat || p.category === cat) &&
      (!q || (p.title + ' ' + p.tech.join(' ') + ' ' + p.category).toLowerCase().includes(q)));
    grid.innerHTML = list.map(p => `
      <article class="card">
        <div class="meta"><span class="tag">${esc(p.category)}</span><span>${esc(p.year)}</span></div>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.desc)}</p>
        <div class="chips">${p.tech.map(t => `<span>${esc(t)}</span>`).join('')}</div>
        <div class="card-actions">
          ${safeLink(p.link) ? `<a href="${esc(safeLink(p.link))}" target="_blank" rel="noopener">Buka</a>` : ''}
          ${admin ? `<button data-edit="${p.id}">Ubah</button><button class="del" data-del="${p.id}">Hapus</button>` : ''}
        </div>
      </article>`).join('');
    $('#empty').hidden = list.length > 0;
    $('#addBtn').hidden = !admin;
    const cats = [...new Set(items.map(p => p.category))].sort();
    $('#filter').innerHTML = '<option value="">Semua kategori</option>' + cats.map(c => `<option ${c === cat ? 'selected' : ''}>${esc(c)}</option>`).join('');
    $('#statTotal').textContent = items.length;
    $('#statTech').textContent = new Set(items.flatMap(p => p.tech.map(t => t.toLowerCase()))).size;
    $('#statYear').textContent = items.length ? Math.max(...items.map(p => +p.year)) : '-';
  }

  /* ---------- CREATE & UPDATE ---------- */
  function openForm(p) {
    editingId = p ? p.id : null;
    $('#modalTitle').textContent = p ? 'Ubah projek' : 'Tambah projek';
    form.reset();
    form.year.value = p ? p.year : new Date().getFullYear();
    if (p) { form.title.value = p.title; form.category.value = p.category; form.desc.value = p.desc; form.tech.value = p.tech.join(', '); form.link.value = p.link; }
    modal.showModal();
  }
  form.addEventListener('submit', async () => {
    const data = {
      title: form.title.value.trim(), category: form.category.value.trim(), year: +form.year.value,
      desc: form.desc.value.trim(), link: form.link.value.trim(),
      tech: form.tech.value.split(',').map(t => t.trim()).filter(Boolean)
    };
    try {
      editingId ? await api('PUT', '/api/projects/' + editingId, data) : await api('POST', '/api/projects', data);
      toast(editingId ? 'Projek diperbarui' : 'Projek ditambahkan');
      refresh();
    } catch (e) { toast(e.message); }
  });

  /* ---------- DELETE ---------- */
  grid.addEventListener('click', e => {
    const ed = e.target.closest('[data-edit]'), dl = e.target.closest('[data-del]');
    if (ed) openForm(items.find(p => p.id === +ed.dataset.edit));
    if (dl) { deleteId = +dl.dataset.del; $('#confirmText').textContent = `“${items.find(p => p.id === deleteId).title}” akan dihapus permanen.`; confirmBox.showModal(); }
  });
  $('#yesBtn').onclick = async () => {
    confirmBox.close();
    try { await api('DELETE', '/api/projects/' + deleteId); toast('Projek dihapus'); refresh(); } catch (e) { toast(e.message); }
  };
  $('#noBtn').onclick = () => confirmBox.close();
  $('#cancelBtn').onclick = () => modal.close();
  $('#addBtn').onclick = () => openForm(null);
  $('#search').oninput = render;
  $('#filter').onchange = render;

  /* ---------- Login admin ---------- */
  $('#loginBtn').onclick = () => { if (admin) { setAdmin(false); toast('Sudah keluar'); } else { $('#pw').value = ''; $('#loginErr').textContent = ''; loginBox.showModal(); } };
  $('#loginCancel').onclick = () => loginBox.close();
  $('#loginForm').addEventListener('submit', async e => {
    const pw = $('#pw').value;
    try {
      const res = await fetch('/api/login', {method: 'POST', headers: {'x-admin-key': pw}});
      if (!res.ok) throw 0;
      setAdmin(true, pw); toast('Berhasil masuk sebagai admin');
    } catch (err) { e.preventDefault(); $('#loginErr').textContent = 'Password salah.'; }
  });

  /* ---------- Tema ---------- */
  const root = document.documentElement;
  try { const t = localStorage.getItem('tema'); if (t) root.dataset.theme = t; } catch (e) {}
  $('#themeBtn').onclick = () => {
    const light = getComputedStyle(root).getPropertyValue('--bg').trim() === '#f6f2ff';
    root.dataset.theme = light ? 'dark' : 'light';
    try { localStorage.setItem('tema', root.dataset.theme); } catch (e) {}
  };

  // Mulai: pulihkan sesi admin bila password tersimpan masih valid
  (async () => {
    if (key) { try { const r = await fetch('/api/login', {method: 'POST', headers: {'x-admin-key': key}}); admin = r.ok; } catch (e) {} if (!admin) key = ''; }
    $('#loginBtn').textContent = admin ? 'Keluar' : 'Masuk admin';
    refresh();
  })();
})();

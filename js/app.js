'use strict';
const GAS = (window.APP_CONFIG || {}).GAS_URL, $ = (s, r = document) => r.querySelector(s), app = $('#app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = { get(k) { try { return JSON.parse(localStorage.getItem('vs:' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('vs:' + k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem('vs:' + k); } catch (e) {} } };
const IC = {
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  play: '<path d="M7 5l12 7-12 7z"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.3 6.8A17 17 0 0 0 2 12s4 7 10 7a10 10 0 0 0 4-.9"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12l5 5 9-10"/>', alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16h.01"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>', refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>', dash: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  vid: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M10 9l5 3-5 3z"/>', out: '<path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M16 8l4 4-4 4M20 12H9"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
};
const ic = (n, s = 20) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;
const S = { view: '', vids: [], players: {}, perm: 'ask', cur: null, more: 8, adm: null, f: {}, q: { q: '', p: '', s: '', pg: 1 }, add: { urls: '', items: [], desk: '', on: true } };
const rid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const fmt = (iso, t) => { try { return new Date(iso).toLocaleString('id-ID', Object.assign({ day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Makassar' }, t ? { hour: '2-digit', minute: '2-digit' } : {})); } catch (e) { return ''; } };
const num = n => Number(n || 0).toLocaleString('id-ID');
function toast(m, t = 'info') { const e = document.createElement('div'); e.className = 'toast ' + t; e.textContent = m; $('#toasts').appendChild(e); setTimeout(() => e.remove(), 3800); }
function det() {
  const u = navigator.userAgent, mac = /Macintosh/.test(u), tab = /iPad|Tablet|Android(?!.*Mobile)/i.test(u) || (mac && navigator.maxTouchPoints > 1), hp = /Mobi|iPhone|Android.*Mobile/i.test(u);
  const os = /Windows/.test(u) ? 'Windows' : /iPhone|iPad|iPod/.test(u) || (mac && tab) ? 'iOS' : /Android/.test(u) ? 'Android' : mac ? 'macOS' : /CrOS/.test(u) ? 'ChromeOS' : /Linux/.test(u) ? 'Linux' : 'Lainnya';
  const br = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'Lainnya';
  return { dev: tab ? 'Tablet' : hp ? 'HP' : (os === 'Windows' || os === 'Linux') && screen.width > 1680 ? 'PC' : 'Laptop', os, br };
}

// ===== API: timeout, retry, reqId (aman diulang) =====
async function api(action, data = {}) {
  const read = /^(adminBoot|visits|cek)$/.test(action), max = action === 'cek' ? 1 : 3, to = action === 'cek' || !read ? 90000 : 25000;
  const body = JSON.stringify(Object.assign({ action, token: LS.get('tok'), reqId: read ? undefined : rid() }, data));
  for (let i = 0; i < max; i++) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), to);
    try {
      const r = await fetch(GAS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, signal: ac.signal });
      clearTimeout(t); const j = await r.json();
      if (j.code === 401) logout(true);
      return j;
    } catch (e) {
      clearTimeout(t);
      if (i === max - 1) return { success: false, message: navigator.onLine ? 'Server lambat atau tidak dapat dihubungi' : 'Anda sedang offline' };
      await new Promise(r => setTimeout(r, 700 * (i + 1)));
    }
  }
}

// ===== Router =====
const ROUTES = { '': landing, 'masuk': login, 'admin': dash, 'admin/video': vids, 'admin/tambah': tambah };
function route() {
  const h = location.hash.replace(/^#\/?/, ''); closeM();
  if (h.startsWith('admin') && !LS.get('tok')) { location.hash = '#/masuk'; return; }
  (ROUTES[h] || landing)();
}
addEventListener('hashchange', route);
function logout(exp) { LS.del('tok'); LS.del('adm'); S.adm = null; location.hash = '#/'; if (exp) toast('Sesi berakhir, silakan masuk lagi', 'warn'); }

// ===== Landing publik =====
const cid = () => S.cur || (S.vids[0] || {}).id;
const thumb = (v, lock) => `<div class="tw"><span class="tt">${esc(v.judul)}</span>${v.thumb ? `<img src="${esc(v.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}${lock ? `<span class="lk">${ic('lock')}</span>` : ''}</div>`;
const MEDIA_RE = /\.(mp4|webm|ogg|ogv|mov|m4v)(\?|#|$)/i;
function capFrame(src) { // ambil 1 frame dari file video langsung (hanya berhasil jika situs memberi izin CORS)
  return new Promise(res => {
    const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = true; v.playsInline = true; v.preload = 'auto';
    let t; const done = d => { clearTimeout(t); v.onerror = v.onseeked = v.onloadedmetadata = null; v.removeAttribute('src'); v.load(); res(d); };
    t = setTimeout(() => done(''), 15000); v.onerror = () => done('');
    v.onloadedmetadata = () => { v.currentTime = Math.min(1.5, (v.duration || 3) * 0.1); };
    v.onseeked = () => {
      try {
        const w = 480, h = Math.max(1, Math.round(w * (v.videoHeight || 9) / (v.videoWidth || 16))), c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(v, 0, 0, w, h); let d = c.toDataURL('image/jpeg', .7); if (d.length > 44000) d = c.toDataURL('image/jpeg', .45);
        done(d.length <= 45000 ? d : '');
      } catch (e) { done(''); }
    };
    v.src = src;
  });
}
function nodes() { return ((window.APP_CONFIG || {}).PROXY_NODES || []).map(x => String(x).trim().replace(/\/+$/, '')).filter(x => /^https:\/\/[^\s]+$/.test(x)); }
const probe = async n => { const t0 = performance.now(), r = await fetch(n + '/ping', { cache: 'no-store', signal: AbortSignal.timeout(5000) }); if (!r.ok) throw 0; return { n, ms: performance.now() - t0 }; };
async function pickNode(next) { // jalur (relay) yang paling cepat merespons; hasil disimpan 10 menit
  const ns = nodes(); if (!ns.length) return '';
  if (next) { // "Ganti jalur": uji semua, pindah ke yang tercepat berikutnya
    const all = (await Promise.allSettled(ns.map(probe))).filter(x => x.status === 'fulfilled').map(x => x.value).sort((a, b) => a.ms - b.ms).map(x => x.n);
    if (!all.length) return ''; S.node = all[(all.indexOf(S.node) + 1) % all.length]; LS.set('node', { n: S.node, t: Date.now() }); return S.node;
  }
  const c = LS.get('node'); if (c && Date.now() - c.t < 6e5 && ns.includes(c.n)) return S.node = c.n;
  try { const w = await Promise.any(ns.map(probe)); LS.set('node', { n: w.n, t: Date.now() }); return S.node = w.n; } catch (e) { return ''; }
}
async function relayUrl(src) { const n = await pickNode(); return n ? n + '/v?u=' + encodeURIComponent(src) : ''; }
async function setFrame(box, src, px, id) { // px = video perlu VPN: muat lewat relay tercepat
  if (!box) return; box.dataset.src = src; box.dataset.fid = id || '';
  if (!px) { box.innerHTML = frame(src, id); return; }
  box.innerHTML = '<div class="gate" style="position:absolute;inset:0"><div class="gc card"><div class="spin"></div><b>Mencari jalur tercepat…</b></div></div>';
  const u = await relayUrl(src); if (!box.isConnected) return;
  box.innerHTML = u ? frame(u, id) + (nodes().length > 1 ? '<button class="btn rl" data-act="relay">Ganti jalur</button>' : '') : '<div class="empty" style="position:absolute;inset:0;display:grid;place-items:center">Video ini memerlukan relay (VPN) yang belum aktif. Hubungi admin.</div>';
}
const TRUST = /^https:\/\/(www\.youtube\.com|drive\.google\.com|www\.facebook\.com|player\.vimeo\.com|www\.tiktok\.com)\//;
const frame = (src, id) => `<iframe${id ? ` id="${id}"` : ''} src="${esc(src)}" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"${TRUST.test(src) ? '' : ' sandbox="allow-scripts allow-same-origin allow-presentation"'}></iframe>`;
function landing() {
  S.view = 'land'; if (!S.vids.length) S.vids = LS.get('pub') || [];
  app.innerHTML = `<header class="top"><b class="brand">Video Showcase</b><a class="ib" href="#/masuk" aria-label="Login admin">${ic('lock')}</a></header><main class="wrap"><div id="hero"></div><div class="sh"><h2>Video Lainnya <span class="pill" id="lp">Terkunci</span></h2><span class="cap" id="cnt"></span></div><div class="grid" id="grid"></div><div class="mc"><button class="btn" id="more" data-act="more">Lihat lebih banyak</button></div></main><div class="priv">${ic('info', 16)} Kami mencatat lokasi dan jenis perangkat kunjungan Anda. <a href="#" data-act="priv">Pelajari selengkapnya</a></div><footer class="ft"><nav><a href="#" data-act="priv">Tentang</a><a href="#" data-act="priv">Kebijakan Privasi</a><a href="#" data-act="priv">Kontak</a></nav><span class="cap">© 2026 Video Showcase</span></footer>`;
  S.pub = loadPublic(); drawLand(); if (S.perm !== 'ok' && S.perm !== 'verif') askLoc();
}
async function loadPublic() {
  try { const r = await (await fetch(GAS + '?action=publicBoot')).json(); if (r.success && JSON.stringify(r.videos) !== JSON.stringify(S.vids)) { S.vids = r.videos; LS.set('pub', r.videos); } } catch (e) {}
  S.loaded = true; drawLand();
}
function drawLand() { if (S.view === 'land') { drawHero(); drawGrid(); } }
function drawHero() {
  const el = $('#hero'); if (!el) return;
  const cur = S.vids.find(v => v.id === cid()), ok = S.perm === 'ok' && cur && S.players[cur.id];
  const key = [S.perm, cur && cur.id, ok ? 1 : 0, S.vids.length, S.loaded, S.err].join('|'); if (el.dataset.k === key) return; el.dataset.k = key;
  if (!cur) { el.innerHTML = S.loaded ? `<div class="empty card">${ic('vid', 32)}<p>Belum ada video untuk ditampilkan</p></div>` : '<div class="player sk"></div>'; return; }
  if (ok) { el.innerHTML = `<div class="hero"><div class="player" id="pbox"></div><div class="info"><span class="pill ac"><i class="dot"></i>Sedang diputar</span><h1>${esc(cur.judul)}</h1><p>${esc(cur.deskripsi)}</p><button class="btn p" data-act="tonton">${ic('play', 16)} Tonton</button></div></div>`; setFrame($('#pbox'), S.players[cur.id], !!(S.px || {})[cur.id], 'pf'); }
  else el.innerHTML = `<div class="player gate">${cur.thumb ? `<img class="bg" src="${esc(cur.thumb)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<div class="gc card">${S.perm === 'verif' ? '<div class="spin"></div><h3>Memverifikasi lokasi…</h3>' : `<div class="gi">${ic('pin')}</div><h3>Izin Lokasi Diperlukan</h3><p>Akses lokasi Anda diperlukan untuk memutar video. Silakan aktifkan izin lokasi pada browser Anda untuk melanjutkan.</p>${S.err ? `<p class="err">${esc(S.err)}</p>` : ''}<button class="btn p w" data-act="loc">Izinkan Lokasi</button><button class="lnk" data-act="loc">Coba lagi</button>`}</div></div>`;
}
function drawGrid() {
  const el = $('#grid'); if (!el) return; const ok = S.perm === 'ok';
  $('#cnt').textContent = S.vids.length ? S.vids.length + ' video' : ''; $('#lp').style.display = ok ? 'none' : '';
  el.innerHTML = !S.vids.length && !S.loaded ? Array(8).fill('<div class="vc sk"><div class="tw"></div></div>').join('') :
    S.vids.slice(0, S.more).map(v => { const on = ok && v.id === cid(); return `<button class="vc${ok ? '' : ' lock'}${on ? ' on' : ''}" data-act="play" data-id="${esc(v.id)}">${thumb(v, !ok)}<div class="vb"><b>${esc(v.judul)}</b><div class="mt"><span class="pill">${esc(v.platform)}</span>${on ? '<span class="pill ac">Sedang diputar</span>' : `<span class="cap">${fmt(v.tgl)}</span>`}</div></div></button>`; }).join('');
  $('#more').style.display = S.vids.length > S.more ? '' : 'none';
}
function askLoc() {
  S.perm = 'ask'; S.err = '';
  if (!navigator.geolocation) { S.perm = 'denied'; S.err = 'Browser Anda tidak mendukung lokasi.'; return drawLand(); }
  drawLand();
  navigator.geolocation.getCurrentPosition(async p => { S.pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) }; S.perm = 'verif'; drawLand(); await visit(); },
    e => { S.perm = 'denied'; S.err = e.code === 1 ? 'Izin lokasi ditolak. Aktifkan lewat pengaturan browser, lalu coba lagi.' : 'Lokasi tidak dapat dibaca. Pastikan lokasi perangkat aktif, lalu coba lagi.'; drawLand(); },
    { enableHighAccuracy: true, timeout: 25000, maximumAge: 300000 });
}
async function visit(id) {
  await S.pub; id = id || cid() || ''; const d = det();
  const r = await api('logVisit', { lat: S.pos.lat, lng: S.pos.lng, acc: S.pos.acc, dev: d.dev, os: d.os, br: d.br, vid: id });
  if (r.success) { S.players = r.players || {}; S.px = r.px || {}; S.perm = 'ok'; S.err = ''; } else { S.perm = 'denied'; S.err = r.message || 'Gagal memverifikasi lokasi'; }
  drawLand();
}
function privInfo() { modal(`<div class="mh"><h3>Data yang kami catat</h3><button class="ib" data-act="close">${ic('x')}</button></div><div class="mb2"><p>Saat Anda menonton video, kami mencatat: <b>koordinat lokasi beserta perkiraan alamatnya</b> (negara, provinsi, kota, kecamatan, kelurahan, dan jalan), <b>jenis perangkat</b>, <b>sistem operasi</b>, <b>browser</b>, waktu, dan <b>video yang diputar</b>.</p><p style="margin-top:10px;color:var(--t2)">Data hanya dilihat oleh admin untuk statistik kunjungan dan dihapus otomatis setelah 30 hari (hanya jumlah kunjungan harian yang disimpan). Anda dapat menolak izin lokasi, tetapi video tidak dapat diputar tanpa izin tersebut.</p></div><div class="mf"><button class="btn p" data-act="close">Mengerti</button></div>`, 480); }

// ===== Login =====
function login() {
  S.view = 'login'; if (LS.get('tok')) { location.hash = '#/admin'; return; }
  app.innerHTML = `<div class="lw"><form class="card lc" id="lf"><div class="lb"><span class="lg">${ic('play', 18)}</span><b>Video Showcase</b></div><hr><h2>Login Admin</h2><label>Email<input name="e" type="email" autocomplete="username" required placeholder="admin@email.com"></label><label>Kata Sandi<span class="pw"><input name="p" type="password" autocomplete="current-password" required placeholder="Masukkan kata sandi"><button type="button" class="ib" data-act="eye" aria-label="Tampilkan sandi">${ic('eye')}</button></span></label><div class="err" id="le" hidden></div><button class="btn p w" id="lbtn">Masuk</button></form><a class="lnk" href="#/">Kembali ke Halaman Utama</a></div>`;
  $('#lf').onsubmit = async e => {
    e.preventDefault(); const f = e.target, b = $('#lbtn'); b.disabled = true; b.textContent = 'Memeriksa…';
    const r = await api('login', { email: f.e.value, password: f.p.value }); b.disabled = false; b.textContent = 'Masuk';
    if (r.success) { LS.set('tok', r.token); location.hash = '#/admin'; } else { const x = $('#le'); x.hidden = false; x.textContent = r.message || 'Gagal masuk'; }
  };
}

// ===== Admin: shell & data =====
function shell(a, title, body, act = '') {
  app.innerHTML = `<div class="adm" id="adm"><div class="bd" data-act="menu"></div><aside class="sb"><div class="lb"><span class="lg">${ic('play', 18)}</span><div><b>Video Showcase</b><div class="cap">Admin Panel</div></div></div><nav><a href="#/admin" class="${a === 'd' ? 'on' : ''}">${ic('dash')} Dashboard Kunjungan</a><a href="#/admin/video" class="${a !== 'd' ? 'on' : ''}">${ic('vid')} Kelola Video</a><button class="nv" data-act="pw">${ic('key')} Ubah Password</button></nav><button class="nv out" data-act="logout">${ic('out')} Keluar</button></aside><div class="mn"><header class="tb"><button class="ib mb" data-act="menu" aria-label="Menu">${ic('menu')}</button><h1>${title}</h1><div class="ta">${act}</div></header><main class="ct">${body}</main></div></div>`;
}
async function loadAdm() {
  if (S.admL) return;
  if (!S.adm) { const c = LS.get('adm'); if (c) { S.adm = c; redraw(); } }
  S.admL = true; const r = await api('adminBoot'); S.admL = false;
  if (r.success) { S.adm = r; LS.set('adm', r); redraw(); } else if (r.code !== 401) toast(r.message || 'Gagal memuat data', 'err');
}
function redraw() { if (S.view === 'dash') drawDash(); else if (S.view === 'vids') drawVids(); }
const refreshBtn = `<button class="btn" data-act="refresh">${ic('refresh', 16)} <span>Perbarui</span></button>`;

// ===== Admin: dashboard =====
function dash() { S.view = 'dash'; drawDash(); loadAdm(); }
function drawDash() {
  if (S.view !== 'dash') return; const A = S.adm;
  if (!A) return shell('d', 'Dashboard Kunjungan', '<div class="sg">' + '<div class="card sk h"></div>'.repeat(4) + '</div><div class="card sk" style="height:340px"></div>');
  const v = A.visits, st = v.stats, mob = st.dev.HP + st.dev.Tablet, dsk = st.dev.Laptop + st.dev.PC, pc = n => (st.total ? Math.round(n * 100 / st.total) : 0) + '%', mx = Math.max(1, ...Object.values(st.dev)), pages = Math.max(1, Math.ceil(v.total / v.per)), f = S.f;
  const card = (l, n, p) => `<div class="card stc"><span class="cap">${l}</span><b>${num(n)}</b>${p ? `<span class="pill">${p}</span>` : ''}</div>`;
  shell('d', 'Dashboard Kunjungan', `<div class="sg">${card('Total Kunjungan', st.total, st.arsip ? 'termasuk ' + num(st.arsip) + ' terarsip' : '')}${card('Kunjungan Hari Ini', st.hari)}${card('Perangkat Mobile', mob, pc(mob))}${card('Perangkat Desktop', dsk, pc(dsk))}</div>
<div class="card fb"><label>Dari tanggal<input type="date" id="ff" value="${esc(f.from || '')}"></label><label>Sampai tanggal<input type="date" id="ft" value="${esc(f.to || '')}"></label><label>Video<select id="fv"><option value="">Semua Video</option>${A.videos.map(x => `<option value="${esc(x.id)}"${f.vid === x.id ? ' selected' : ''}>${esc(x.judul)}</option>`).join('')}</select></label><label>Perangkat<select id="fd"><option value="">Semua Perangkat</option>${['HP', 'Laptop', 'PC', 'Tablet'].map(x => `<option${f.dev === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label><button class="btn p" data-act="apply">Terapkan</button></div>
<div class="card" style="margin-bottom:16px"><h3>Kunjungan per Perangkat <span class="cap">Total: ${num(st.total)}</span></h3><div class="bars">${Object.keys(st.dev).map(k => `<div class="bc"><span class="cap">${num(st.dev[k])}</span><div class="bar" style="height:${Math.round(st.dev[k] / mx * 85)}%"></div></div>`).join('')}</div><div class="bl">${Object.keys(st.dev).map(k => `<span>${k}</span>`).join('')}</div></div>
<div class="card"><h3>Riwayat Kunjungan Terbaru <span class="cap">${num(v.total)} data</span></h3><p class="cap" style="margin:-6px 0 12px">Alamat diperkirakan dari koordinat pengunjung. HP dengan GPS biasanya akurat; laptop/PC hanya perkiraan dari jaringan sehingga bisa meleset jauh (lihat kolom Akurasi). Data rinci disimpan ${v.ret || 30} hari, lalu dihapus otomatis dan hanya jumlah harian yang diarsipkan.</p><div class="tbw"><table class="wide"><thead><tr><th>Waktu</th><th>Negara</th><th>Provinsi</th><th>Kota/Kab.</th><th>Kecamatan / Kelurahan</th><th>Jalan / Alamat</th><th>Akurasi</th><th>Perangkat</th><th>Sistem Operasi</th><th>Browser</th><th>Video yang Diputar</th></tr></thead><tbody>${v.rows.length ? v.rows.map(r => `<tr><td>${fmt(r.w, 1)}</td><td>${esc(r.neg || '-')}</td><td>${esc(r.prov || '-')}</td><td>${esc(r.kota || '-')}</td><td>${esc([r.kec && 'Kec. ' + r.kec, r.kel && 'Kel. ' + r.kel].filter(Boolean).join(', ') || '-')}</td><td style="min-width:240px"><b style="font-weight:500">${esc(r.jalan || '-')}</b>${r.alamat ? `<div class="cap" style="white-space:normal">${esc(r.alamat)}</div>` : ''}</td><td>${r.acc !== '' && r.acc != null ? '±' + num(r.acc) + ' m' : '-'}</td><td>${esc(r.dev)}</td><td>${esc(r.os)}</td><td>${esc(r.br)}</td><td>${esc(r.video)}</td></tr>`).join('') : '<tr><td colspan="11" class="empty">Belum ada data kunjungan pada rentang ini</td></tr>'}</tbody></table></div><div class="pg"><span class="cap">Halaman ${v.page} dari ${pages}</span><div><button class="btn" data-act="vpg" data-id="${v.page - 1}"${v.page <= 1 ? ' disabled' : ''}>‹</button><button class="btn" data-act="vpg" data-id="${v.page + 1}"${v.page >= pages ? ' disabled' : ''}>›</button></div></div></div>`, refreshBtn);
  }
async function fetchVisits(pg) {
  S.f.page = pg || 1; const r = await api('visits', S.f);
  if (r.success) { S.adm.visits = r; drawDash(); } else toast(r.message || 'Gagal memuat kunjungan', 'err');
}

// ===== Admin: kelola video =====
function vids() { S.view = 'vids'; drawVids(); loadAdm(); }
function drawVids() {
  if (S.view !== 'vids') return;
  shell('v', 'Kelola Video', `<p class="cap" style="margin-bottom:16px">Daftar semua video yang ditampilkan pada halaman publik.</p><div class="card fb" style="grid-template-columns:1fr"><label style="margin:0"><input id="vq" placeholder="Cari judul..." value="${esc(S.q.q)}"></label><div class="pl" style="margin:0"><select id="vp"><option value="">Semua Platform</option>${[...new Set(((S.adm || {}).videos || []).map(v => v.platform))].sort().map(x => `<option${S.q.p === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select><select id="vs"><option value="">Status: Semua</option><option${S.q.s === 'Aktif' ? ' selected' : ''}>Aktif</option><option${S.q.s === 'Nonaktif' ? ' selected' : ''}>Nonaktif</option></select></div></div><div class="card"><div class="tbw"><table><thead><tr><th>Thumbnail</th><th>Judul</th><th>Platform</th><th>Tanggal Unggah</th><th>Status</th><th>Aksi</th></tr></thead><tbody id="vr"></tbody></table></div><div class="pg" id="vg"></div></div>`, `<a class="btn p" href="#/admin/tambah">+ <span>Tambah Video</span></a>`);
  drawRows();
}
function drawRows() {
  const A = S.adm, el = $('#vr'); if (!el) return;
  if (!A) { el.innerHTML = '<tr><td colspan="6"><div class="sk" style="height:120px"></div></td></tr>'; return; }
  const q = S.q, l = A.videos.filter(v => (!q.q || v.judul.toLowerCase().includes(q.q.toLowerCase())) && (!q.p || v.platform === q.p) && (!q.s || v.status === q.s)), per = 8, pages = Math.max(1, Math.ceil(l.length / per)); q.pg = Math.min(q.pg, pages);
  el.innerHTML = l.length ? l.slice((q.pg - 1) * per, q.pg * per).map(v => `<tr><td>${thumb(v)}</td><td style="min-width:200px;font-weight:500">${esc(v.judul)}</td><td><span class="pill">${esc(v.platform)}</span>${v.px ? ' <span class="pill ac" title="Diputar lewat relay (VPN otomatis)">VPN</span>' : ''}</td><td>${fmt(v.tgl)}</td><td><span class="pill ${v.status === 'Aktif' ? 'ok' : ''}">${esc(v.status)}</span></td><td><div class="ac2"><button class="ib" data-act="edit" data-id="${esc(v.id)}" aria-label="Ubah">${ic('edit')}</button><button class="ib" data-act="tgl" data-id="${esc(v.id)}" aria-label="Aktifkan/nonaktifkan">${ic(v.status === 'Aktif' ? 'eye' : 'eyeoff')}</button><button class="ib dn" data-act="del" data-id="${esc(v.id)}" aria-label="Hapus">${ic('trash')}</button></div></td></tr>`).join('') : `<tr><td colspan="6" class="empty">${A.videos.length ? 'Tidak ada video yang cocok' : 'Belum ada video. Tempel tautan video pertama Anda.'}</td></tr>`;
  $('#vg').innerHTML = `<span class="cap">Menampilkan ${l.length} dari ${A.videos.length} video</span><div><button class="btn" data-act="qpg" data-id="${q.pg - 1}"${q.pg <= 1 ? ' disabled' : ''}>‹</button><span class="cap">${q.pg}/${pages}</span><button class="btn" data-act="qpg" data-id="${q.pg + 1}"${q.pg >= pages ? ' disabled' : ''}>›</button></div>`;
}
function setVids(r) { if (r.success) { S.adm = Object.assign(S.adm || {}, { videos: r.videos }); LS.set('adm', S.adm); } }

// ===== Admin: tambah video =====
function tambah() { S.view = 'add'; drawAdd(); if (!S.adm) loadAdm(); }
function drawAdd() {
  const a = S.add;
  shell('v', 'Tambah Video', `<p class="cap" style="margin-bottom:14px"><a href="#/admin/video">← Kembali</a> &nbsp;/&nbsp; Kelola Video &gt; Tambah Video</p><div class="card" style="margin-bottom:16px"><h3>Tautan Video</h3><label>Tempel tautan video (satu per baris)<textarea id="au" rows="4" placeholder="https://situs-anda.com/embed/abc123">${esc(a.urls)}</textarea></label><p class="cap" style="margin:-6px 0 12px">Mendukung YouTube, Google Drive, Facebook, serta tautan embed (iframe) atau file video (MP4/WebM) dari situs mana pun yang diawali https://</p><button class="btn" id="bc" data-act="cek">${ic('link', 16)} Periksa Tautan</button></div>
${a.items.length ? `<div class="card" style="margin-bottom:16px"><h3>Pratinjau <span class="pill">${a.items.length} Tautan Terdeteksi</span></h3><div class="pl">${a.items.map((i, n) => `<div class="pc${i.ok ? '' : i.soft ? ' soft' : ' bad'}"><div class="ph"><span class="pill">${esc(i.platform || '?')}</span><span class="st ${i.ok ? 'ok' : i.soft ? 'wa' : 'no'}">${ic(i.ok ? 'check' : i.soft ? 'alert' : 'x', 14)} ${i.ok ? 'Dapat diputar' : i.soft ? 'Belum terverifikasi' : 'Gagal diputar'}</span></div>${i.ok || i.soft ? `${i.soft ? `<div class="cap" style="color:var(--wa);margin-bottom:8px">${esc(i.msg)}</div>` : ''}<div class="pv" data-act="prev" data-id="${n}">${thumb({ judul: i.judul || 'Pratinjau', thumb: i.thumb })}<span class="pb">${ic('play', 24)}</span></div><label style="margin:0">Judul <span class="pill ac">Otomatis</span><input data-j="${n}" value="${esc(i.judul)}" maxlength="120"></label><label style="margin:10px 0 0">URL gambar thumbnail <span class="pill ${i.thumb ? 'ac' : ''}">${i.thumb ? 'Otomatis' : 'Opsional'}</span><input data-th="${n}" placeholder="https://.../gambar.jpg" value="${esc(/^https:/.test(i.thumb || '') ? i.thumb : '')}"></label>${i.media && !i.thumb ? '<div class="cap" style="margin-top:6px">Mengambil frame dari video…</div>' : ''}<label class="ck"><input type="checkbox" data-px="${n}"${i.px ? ' checked' : ''}> Butuh VPN (relay otomatis)</label>` : `<div class="pv err">${ic('alert', 24)}<p class="err">${esc(i.msg)}</p></div>`}<div class="cap u" style="margin-top:8px">${esc(i.url)}</div></div>`).join('')}</div></div>
<div class="card"><h3>Detail Video</h3><label>Deskripsi (berlaku untuk semua tautan)<textarea id="ad" rows="3" maxlength="500" placeholder="Tambahkan deskripsi singkat mengenai video ini...">${esc(a.desk)}</textarea></label><div class="tgl"><div><b>Tampilkan di Landing Page</b><div class="cap">Video akan langsung terlihat oleh pengunjung publik.</div></div><button class="sw${a.on ? ' on' : ''}" data-act="sw" aria-label="Tampilkan di landing page"></button></div></div><div class="sa"><a class="btn" href="#/admin/video">Batal</a><button class="btn p" id="bs" data-act="save">Simpan</button></div>` : ''}`);
}

// ===== Modal & aksi =====
function modal(h, w = 480) { closeM(); const o = document.createElement('div'); o.className = 'ov'; o.id = 'ov'; o.innerHTML = `<div class="md card" style="max-width:${w}px" role="dialog">${h}</div>`; o.onclick = e => { if (e.target === o) closeM(); }; document.body.appendChild(o); }
const closeM = () => { const o = $('#ov'); if (o) o.remove(); };
addEventListener('keydown', e => { if (e.key === 'Escape') closeM(); });
const vById = id => ((S.adm || {}).videos || []).find(v => v.id === id);
async function autoThumbs() { // file video langsung tanpa gambar sampul: ambil frame di browser admin
  const items = S.add.items;
  for (let n = 0; n < items.length; n++) {
    const i = items[n]; if (!(i.media && !i.thumb && (i.ok || i.soft))) continue;
    const d = await capFrame(i.src); if (d) i.thumb = d;
    if (S.view !== 'add' || S.add.items !== items) return;
    const pv = $(`.pv[data-id="${n}"]`); if (pv && d) { const w = pv.querySelector('.tw'); if (w) w.outerHTML = thumb({ judul: i.judul || 'Pratinjau', thumb: d }); }
    const inp = $(`[data-th="${n}"]`); if (inp) { const c = inp.closest('label').nextElementSibling; if (c && c.classList.contains('cap')) c.textContent = d ? 'Thumbnail diambil dari frame video.' : 'Frame video tidak dapat diambil (situs tidak mengizinkan). Isi URL gambar thumbnail jika ada.'; }
  }
}
const ACT = {
  pw() {
    const f = (n, l, ac) => `<label>${l}<span class="pw"><input name="${n}" type="password" autocomplete="${ac}" required maxlength="100"><button type="button" class="ib" data-act="eye" aria-label="Tampilkan sandi">${ic('eye')}</button></span></label>`;
    modal(`<form id="pwf"><div class="mh"><h3>Ubah Password</h3><button type="button" class="ib" data-act="close" aria-label="Tutup">${ic('x')}</button></div><div class="mb2">${f('o', 'Kata sandi saat ini', 'current-password')}${f('n', 'Kata sandi baru', 'new-password')}${f('c', 'Ulangi kata sandi baru', 'new-password')}<p class="cap" style="margin-top:-4px">Minimal 10 karakter dan mengandung huruf serta angka. Perangkat lain yang sedang login akan otomatis keluar.</p><div class="err" id="pwe" hidden style="margin-top:12px"></div></div><div class="mf"><button type="button" class="btn" data-act="close">Batal</button><button class="btn p" id="pwb">Simpan Kata Sandi</button></div></form>`, 460);
    $('#pwf').onsubmit = async e => {
      e.preventDefault(); const f = e.target, x = $('#pwe'), n = f.n.value, err = m => { x.hidden = false; x.textContent = m; };
      if (n !== f.c.value) return err('Ulangi kata sandi baru dengan benar');
      if (n.length < 10 || !/[A-Za-z]/.test(n) || !/\d/.test(n)) return err('Kata sandi baru minimal 10 karakter dan harus mengandung huruf serta angka');
      const b = $('#pwb'); b.disabled = true; b.textContent = 'Menyimpan…'; x.hidden = true;
      const r = await api('changePassword', { oldPassword: f.o.value, newPassword: n });
      if (r.success) { LS.set('tok', r.token); closeM(); toast('Kata sandi berhasil diubah', 'ok'); } else { b.disabled = false; b.textContent = 'Simpan Kata Sandi'; err(r.message || 'Gagal mengubah kata sandi'); }
    };
  },
  async relay(t) { const box = t.closest('.player, .pv'); if (!box) return; t.disabled = true; await pickNode(true); setFrame(box, box.dataset.src, true, box.dataset.fid || undefined); },
  close: closeM, priv: privInfo, more() { S.more += 8; drawGrid(); }, loc: askLoc,
  tonton() { const f = $('#pf'); if (f) { if (TRUST.test(f.src)) f.src = f.src + (f.src.includes('?') ? '&' : '?') + 'autoplay=1'; f.scrollIntoView({ behavior: 'smooth', block: 'center' }); } },
  play(t, id) {
    if (S.perm !== 'ok') { toast('Aktifkan izin lokasi untuk memutar video', 'warn'); return askLoc(); }
    S.cur = id; drawLand(); scrollTo({ top: 0, behavior: 'smooth' });
    const d = det(); api('logVisit', { lat: S.pos.lat, lng: S.pos.lng, acc: S.pos.acc, dev: d.dev, os: d.os, br: d.br, vid: id });
  },
  eye(t) { const i = t.previousElementSibling; i.type = i.type === 'password' ? 'text' : 'password'; },
  menu() { $('#adm').classList.toggle('open'); }, logout() { logout(); }, refresh() { loadAdm(); toast('Memperbarui data…'); },
  apply() { S.f = { from: $('#ff').value, to: $('#ft').value, vid: $('#fv').value, dev: $('#fd').value }; fetchVisits(1); }, vpg(t, p) { fetchVisits(Number(p)); },
  qpg(t, p) { S.q.pg = Number(p); drawRows(); },
  async tgl(t, id) {
    const v = vById(id), old = v.status; v.status = old === 'Aktif' ? 'Nonaktif' : 'Aktif'; drawRows();
    const r = await api('toggleVideo', { id }); if (r.success) { setVids(r); toast(v.status === 'Aktif' ? 'Video ditampilkan' : 'Video disembunyikan', 'ok'); } else { v.status = old; drawRows(); toast(r.message, 'err'); }
  },
  del(t, id) { const v = vById(id); modal(`<div class="dl"><div class="gi">${ic('trash')}</div><h3>Hapus video ini?</h3><p>Tindakan ini tidak dapat dibatalkan. Video “${esc(v.judul)}” akan dihapus permanen dari daftar showcase.</p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-act="close">Batal</button><button class="btn d" data-act="delok" data-id="${esc(id)}">Hapus</button></div></div>`, 420); },
  async delok(t, id) {
    closeM(); const keep = S.adm.videos; S.adm.videos = keep.filter(v => v.id !== id); drawRows();
    const r = await api('deleteVideo', { id }); if (r.success) { setVids(r); toast('Video dihapus', 'ok'); } else { S.adm.videos = keep; drawRows(); toast(r.message, 'err'); }
  },
  edit(t, id) {
    const v = vById(id);
    modal(`<div class="mh"><h3>Ubah Video</h3><button class="ib" data-act="close" aria-label="Tutup">${ic('x')}</button></div><div class="mb2"><div class="player sm" id="mpb"></div><label>Judul<input id="ej" value="${esc(v.judul)}" maxlength="120"></label><label>Deskripsi<textarea id="ed" rows="3" maxlength="500">${esc(v.deskripsi)}</textarea></label><label>Tautan Asli<span class="pw"><input readonly value="${esc(v.link)}"><button type="button" class="ib" data-act="copy" data-id="${esc(v.link)}" aria-label="Salin">${ic('copy')}</button></span></label><div class="tr2"><div id="et">${thumb(v)}</div><div style="flex:1"><b>Thumbnail</b><div class="cap">Diambil otomatis dari tautan</div></div><button class="btn" data-act="regen" data-id="${esc(id)}">${ic('refresh', 16)} Ganti Thumbnail Otomatis</button></div><label class="ck"><input type="checkbox" id="epx"${v.px ? ' checked' : ''}> Butuh VPN (relay otomatis)</label><label style="margin-top:12px">URL gambar thumbnail (opsional)<input id="eth" placeholder="https://.../gambar.jpg" value="${esc(/^https:/.test(v.thumb || '') ? v.thumb : '')}"></label></div><div class="mf"><button class="btn" data-act="close">Batal</button><button class="btn p" data-act="saveEdit" data-id="${esc(id)}">Simpan Perubahan</button></div>`, 720);
    setFrame($('#mpb'), v.embed, v.px);
  },
  copy(t, v) { navigator.clipboard.writeText(v).then(() => toast('Tautan disalin', 'ok'), () => toast('Gagal menyalin', 'err')); },
  async regen(t, id) {
    t.disabled = true; const v = vById(id); let r;
    if (MEDIA_RE.test(v.embed)) { const d = await capFrame(v.embed); r = d ? await api('updateVideo', { id, thumb: d }) : { success: false, message: 'Frame video tidak dapat diambil (situs tidak mengizinkan). Isi URL gambar thumbnail secara manual.' }; }
    else r = await api('updateVideo', { id, regen: true });
    t.disabled = false;
    if (r.success) { setVids(r); $('#et').innerHTML = thumb(vById(id)); drawRows(); toast('Thumbnail diperbarui', 'ok'); } else toast(r.message, 'err');
  },
  async saveEdit(t, id) {
    const v = vById(id), j = $('#ej').value.trim(), d = $('#ed').value.trim(); if (!j) return toast('Judul wajib diisi', 'warn');
    const th = ($('#eth') || {}).value ? $('#eth').value.trim() : '', nt = /^https:\/\//.test(th) && th !== v.thumb ? th : undefined;
    const px = $('#epx').checked, old = { j: v.judul, d: v.deskripsi, t: v.thumb, p: v.px }; v.judul = j; v.deskripsi = d; v.px = px; if (nt) v.thumb = nt; closeM(); drawRows();
    const r = await api('updateVideo', { id, judul: j, deskripsi: d, thumb: nt, px }); if (r.success) { setVids(r); toast('Perubahan disimpan', 'ok'); } else { v.judul = old.j; v.deskripsi = old.d; v.thumb = old.t; v.px = old.p; drawRows(); toast(r.message, 'err'); }
  },
  async cek(t) {
    const urls = S.add.urls.split('\n').map(x => x.trim()).filter(Boolean); if (!urls.length) return toast('Tempel minimal satu tautan', 'warn');
    t.disabled = true; t.textContent = 'Memeriksa…'; const r = await api('cek', { urls, origin: location.origin });
    if (r.success) { S.add.items = r.items.map(i => Object.assign(i, { judul: i.judul || (i.platform ? 'Video ' + i.platform : '') })); drawAdd(); autoThumbs(); } else { toast(r.message, 'err'); t.disabled = false; t.textContent = 'Periksa Tautan'; }
  },
  prev(t, n) { const i = S.add.items[n]; t.className = 'pv'; t.removeAttribute('data-act'); setFrame(t, i.embed, !!i.px); },
  sw(t) { S.add.on = !S.add.on; t.classList.toggle('on', S.add.on); },
  async save(t) {
    const ok = S.add.items.filter(i => i.ok || i.soft); if (!ok.length) return toast('Tidak ada tautan yang dapat diputar', 'warn');
    t.disabled = true; t.textContent = 'Menyimpan…';
    const r = await api('addVideos', { items: ok.map(i => ({ url: i.url, judul: i.judul, deskripsi: S.add.desk, thumb: i.thumb, src: i.src, px: !!i.px, tampil: S.add.on })) });
    if (r.success) { setVids(r); S.add = { urls: '', items: [], desk: '', on: true }; toast(r.n + ' video ditambahkan', 'ok'); location.hash = '#/admin/video'; } else { toast(r.message, 'err'); t.disabled = false; t.textContent = 'Simpan'; }
  }
};
document.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (!t) return; const a = ACT[t.dataset.act]; if (!a) return; if (t.tagName === 'A') e.preventDefault(); a(t, t.dataset.id); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'au') S.add.urls = t.value; else if (t.id === 'ad') S.add.desk = t.value; else if (t.dataset.j !== undefined) S.add.items[t.dataset.j].judul = t.value;
  else if (t.dataset.th !== undefined) S.add.items[t.dataset.th].thumb = t.value.trim();
  else if (t.id === 'vq') { S.q.q = t.value; S.q.pg = 1; drawRows(); }
});
document.addEventListener('change', e => { if (e.target.dataset.px !== undefined) S.add.items[e.target.dataset.px].px = e.target.checked; else if (e.target.id === 'vp') { S.q.p = e.target.value; S.q.pg = 1; drawRows(); } else if (e.target.id === 'vs') { S.q.s = e.target.value; S.q.pg = 1; drawRows(); } });

// ===== Mulai =====
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
if (!GAS || /GANTI/.test(GAS)) app.innerHTML = '<div class="empty">Isi <code>GAS_URL</code> di <code>js/config.js</code> terlebih dahulu.</div>'; else route();

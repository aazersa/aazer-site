// يقرأ المحتوى من Firebase (Firestore) ويعرضه في الموقع.
// إذا ما فيه إعدادات أو صار خطأ، يبقى المحتوى الثابت الموجود في الصفحة.
(function () {
  const cfg = window.AAZER_FIREBASE || {};
  if (!cfg.projectId || !cfg.apiKey) return;

  const ICONS = {
    pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    bulb: '<circle cx="12" cy="10" r="6"/><path d="M9 20h6M10 16v4M14 16v4"/>',
    chair: '<path d="M4 12h16v5H4zM6 17v3M18 17v3M6 12V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4"/>',
    doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7"/>',
    book: '<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
    people: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14a5 5 0 0 1 5 5"/>',
    screen: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20h8M12 16v4"/>',
    list: '<path d="M4 7h16M4 12h10M4 17h7"/><circle cx="18" cy="16" r="3"/>',
    tablet: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    award: '<circle cx="12" cy="9" r="5"/><path d="M9 13l-2 8 5-3 5 3-2-8"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'
  };

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => (/^https:\/\//i.test(String(u || '')) ? esc(u) : '');
  const safeImg = (u) => (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(String(u || '')) ? u : safeUrl(u));
  const icon = (k) => '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#8E4245" stroke-width="1.6">' + (ICONS[k] || ICONS.shield) + '</svg>';
  const ytId = (u) => { const m = String(u || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : ''; };

  // تحويل حقول Firestore إلى قيم عادية
  const val = (f) => f == null ? null : ('stringValue' in f ? f.stringValue : 'integerValue' in f ? +f.integerValue : 'doubleValue' in f ? f.doubleValue : 'booleanValue' in f ? f.booleanValue : null);
  const get = (col) =>
    fetch('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(cfg.projectId) + '/databases/(default)/documents/' + col + '?pageSize=300&key=' + encodeURIComponent(cfg.apiKey))
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => (j.documents || []).map((d) => { const o = { _id: d.name.split('/').pop() }; for (const k in d.fields) o[k] = val(d.fields[k]); return o; })
        .filter((o) => o.published !== false)
        .sort((a, b) => (a.sort || 0) - (b.sort || 0)));

  // الإعدادات: بيانات التواصل والعناوين
  fetch('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(cfg.projectId) + '/databases/(default)/documents/settings/site?key=' + encodeURIComponent(cfg.apiKey))
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => {
      const o = {}; for (const k in d.fields || {}) o[k] = val(d.fields[k]);
      document.querySelectorAll('[data-t]').forEach((el) => { const t = o['t_' + el.dataset.t]; if (typeof t === 'string' && t.trim()) el.textContent = t.trim(); });
      const wa = String(o.wa || '').replace(/\D/g, '');
      if (wa.length >= 9) {
        window.AAZER_WA = wa;
        const ph = document.getElementById('c_phone');
        if (ph) { ph.href = 'https://wa.me/' + wa; ph.textContent = o.phone || ('+' + wa); }
      }
      const mail = String(o.email || '').trim();
      if (/^[^@\s<>"]+@[^@\s<>"]+\.[^@\s<>"]+$/.test(mail)) {
        const m = document.getElementById('c_mail');
        if (m) { m.href = 'mailto:' + mail; m.textContent = mail; }
      }
      const x = String(o.x || '').replace(/^@/, '');
      if (/^[A-Za-z0-9_]{1,15}$/.test(x)) {
        const a = document.getElementById('c_x');
        if (a) { a.href = 'https://x.com/' + x; a.textContent = '@' + x; }
      }
      document.dispatchEvent(new Event('aazer:settings'));
    }).catch(() => {});

  const fmt = (d) => { if (!d) return ''; const t = new Date(d + 'T12:00:00'); return isNaN(t) ? esc(d) : t.toLocaleDateString('ar-SA-u-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const soon = (text) => '<p style="grid-column:1/-1;text-align:center;color:#7A5A58;padding:24px 0">' + text + '</p>';
  const media = (r, ph) => {
    const id = ytId(r.video);
    const pic = safeImg(r.image) || (id ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : '');
    const inner = pic ? '<img src="' + pic + '" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block">' : ph;
    const play = id ? '<span aria-hidden="true" style="position:absolute;inset:0;margin:auto;width:58px;height:58px;border-radius:50%;background:rgba(142,66,69,.9);display:grid;place-items:center"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#fff"/></svg></span>' : '';
    const box = '<div class="ph" style="position:relative;' + (pic ? 'padding:0;' : '') + '">' + inner + play + '</div>';
    return id ? '<button type="button" data-yt="' + id + '" aria-label="تشغيل الفيديو" style="display:block;width:100%;padding:0;border:0;background:none;cursor:pointer">' + box + '</button>' : box;
  };


  // مشغل الفيديو داخل الموقع
  let modal = null, last = null;
  const closeVideo = () => { if (!modal) return; modal.remove(); modal = null; document.body.style.overflow = ''; if (last) last.focus(); };
  const openVideo = (id, from) => {
    last = from;
    modal = document.createElement('div');
    modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', 'الفيديو');
    modal.style.cssText = 'position:fixed;inset:0;z-index:100;background:rgba(30,15,16,.85);display:grid;place-items:center;padding:16px';
    modal.innerHTML = '<div style="position:relative;width:min(960px,100%)"><button type="button" data-close aria-label="إغلاق" style="position:absolute;top:-48px;inset-inline-end:0;width:40px;height:40px;border-radius:50%;border:0;background:#fff;color:#3A1D1E;font-size:22px;cursor:pointer">×</button><div style="position:relative;aspect-ratio:16/9;background:#000;border-radius:12px;overflow:hidden"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0" title="فيديو" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe></div></div>';
    modal.addEventListener('click', (e) => { if (e.target === modal || e.target.closest('[data-close]')) closeVideo(); });
    document.body.appendChild(modal); document.body.style.overflow = 'hidden';
    modal.querySelector('[data-close]').focus();
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-yt]');
    if (b && /^[A-Za-z0-9_-]{11}$/.test(b.dataset.yt)) { e.preventDefault(); openVideo(b.dataset.yt, b); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeVideo(); });

  // الخدمات
  const svcGrid = document.querySelector('#services .grid');
  if (svcGrid) get('services').then((rows) => {
    if (!rows.length) return;
    svcGrid.innerHTML = rows.map((r) => '<article class="svc"><span class="ic">' + icon(r.icon) + '</span><p>' + esc(r.title) + '</p></article>').join('');
  }).catch(() => {});

  // المشاريع
  const pjHome = document.querySelector('#projects .pj');
  const pjPage = document.querySelector('[data-cms="projects"]');
  if (pjHome || pjPage) get('projects').then((rows) => {
    if (pjHome) {
      pjHome.innerHTML = rows.length
        ? rows.slice(0, 3).map((r) => '<article class="pjc">' + media(r, 'صورة المشروع') + '<div class="bd"><small>' + esc(r.category) + '</small><h3>' + esc(r.title) + '</h3></div></article>').join('')
        : soon('تُضاف المشاريع قريباً');
    }
    if (pjPage) {
      const chips = document.querySelector('.chips');
      const note = document.querySelector('.note');
      if (note) note.remove();
      if (!rows.length) { pjPage.innerHTML = soon('تُضاف المشاريع قريباً'); if (chips) chips.remove(); return; }
      pjPage.innerHTML = rows.map((r) => '<article class="card" data-c="' + esc(r.category) + '">' + media(r, 'صورة المشروع') + '<div class="bd"><small>' + esc(r.category) + '</small><h3>' + esc(r.title) + '</h3><p>' + esc(r.summary) + '</p></div></article>').join('');
      if (chips) {
        const cats = [...new Set(rows.map((r) => r.category).filter(Boolean))];
        if (cats.length < 2) { chips.remove(); return; }
        chips.innerHTML = '<button type="button" data-c="all" aria-pressed="true">الكل</button>' + cats.map((c) => '<button type="button" data-c="' + esc(c) + '" aria-pressed="false">' + esc(c) + '</button>').join('');
        const btns = [...chips.querySelectorAll('button')];
        btns.forEach((b) => b.addEventListener('click', () => {
          btns.forEach((x) => x.setAttribute('aria-pressed', x === b));
          pjPage.querySelectorAll('.card').forEach((k) => { k.hidden = !(b.dataset.c === 'all' || k.dataset.c === b.dataset.c); });
        }));
      }
    }
  }).catch(() => {});

  // الأخبار والمقالات
  const posts = document.querySelector('[data-cms="posts"]');
  if (posts) get('posts').then((rows) => {
    const chips = document.querySelector('.chips');
    const note = document.querySelector('.note');
    if (note) note.remove();
    if (!rows.length) { posts.innerHTML = soon('تُضاف الأخبار والمقالات قريباً'); if (chips) chips.remove(); return; }
    posts.innerHTML = rows.map((r) => {
      const kind = r.kind === 'article' ? 'a' : 'n';
      const label = (kind === 'a' ? 'مقال' : 'خبر') + (r.date ? ' · ' + fmt(r.date) : '') + (r.author ? ' · ' + esc(r.author) : '');
      const href = 'article.html?id=' + encodeURIComponent(r._id);
      return '<article class="card" data-c="' + kind + '"><a href="' + href + '" style="display:block;color:inherit;text-decoration:none">' + media(Object.assign({}, r, { video: '', image: r.image || (ytId(r.video) ? 'https://i.ytimg.com/vi/' + ytId(r.video) + '/hqdefault.jpg' : '') }), kind === 'a' ? 'صورة المقال' : 'صورة الخبر') + '</a><div class="bd"><small>' + label + '</small><h3>' + esc(r.title) + '</h3><p>' + esc(r.summary) + '</p><a class="more" href="' + href + '">' + (kind === 'a' ? 'اقرأ المقال' : 'اقرأ الخبر') + ' ←</a></div></article>';
    }).join('');
    if (chips) {
      const has = new Set(rows.map((r) => (r.kind === 'article' ? 'a' : 'n')));
      if (has.size < 2) { chips.remove(); return; }
      const btns = [...chips.querySelectorAll('button')];
      btns.forEach((b) => b.addEventListener('click', () => {
        btns.forEach((x) => x.setAttribute('aria-pressed', x === b));
        posts.querySelectorAll('.card').forEach((k) => { k.hidden = !(b.dataset.c === 'all' || k.dataset.c === b.dataset.c); });
      }));
    }
  }).catch(() => {});

  // مؤازرة
  const mzCard = (r) => {
    const href = 'article.html?c=muazara&id=' + encodeURIComponent(r._id);
    const id = ytId(r.video);
    const pic = { image: r.image || (id ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : ''), video: '' };
    return '<a href="' + href + '" style="display:block;color:inherit;text-decoration:none">' + media(pic, 'صورة') + '</a>' +
      '<div class="bd"><small>' + (r.date ? fmt(r.date) : 'مؤازرة') + (id ? ' · فيديو' : '') + '</small><h3><a href="' + href + '">' + esc(r.title) + '</a></h3>' + (r.summary ? '<p>' + esc(r.summary) + '</p>' : '') + '</div>';
  };
  const mzHome = document.querySelector('[data-cms-home="muazara"]');
  const mzPage = document.querySelector('[data-cms="muazara"]');
  if (mzHome || mzPage) get('muazara').then((rows) => {
    if (mzHome && rows.length) {
      mzHome.innerHTML = rows.slice(0, 3).map((r) => '<article class="pjc">' + mzCard(r) + '</article>').join('');
      const box = document.getElementById('mzList'); if (box) box.hidden = false;
    }
    if (mzPage) {
      const note = document.querySelector('.note'); if (note) note.remove();
      mzPage.innerHTML = rows.length ? rows.map((r) => '<article class="card">' + mzCard(r) + '</article>').join('') : soon('يُضاف محتوى مؤازرة قريباً');
    }
  }).catch(() => {});

  // التثقيف
  const edu = document.querySelector('#edu .edu');
  if (edu) get('edu').then((rows) => {
    edu.innerHTML = rows.length
      ? rows.map((r) => {
          const id = ytId(r.video);
          const link = id ? 'https://www.youtube.com/watch?v=' + id : safeUrl(r.link);
          const pic = safeImg(r.image) || (id ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : '');
          return '<article class="educ">' +
            (pic ? (id ? '<button type="button" data-yt="' + id + '" aria-label="تشغيل الفيديو" style="display:block;width:100%;padding:0;border:0;background:none;cursor:pointer">' : '') + '<img src="' + pic + '" alt="" loading="lazy" style="width:100%;aspect-ratio:16/10;border-radius:14px;object-fit:cover;display:block">' + (id ? '</button>' : '') : '<span class="ic">' + icon('book') + '</span>') +
            '<h3>' + esc(r.title) + '</h3><p>' + esc(r.summary) + '</p>' +
            (id ? '<button type="button" data-yt="' + id + '" style="font:inherit;font-weight:500;color:#8E4245;background:none;border:0;cursor:pointer;padding:6px 0">▶ شاهد الفيديو</button>' : (link ? '<a href="' + link + '" target="_blank" rel="noopener" style="font-weight:500;text-decoration:none">اقرأ المزيد ←</a>' : '')) +
            '</article>';
        }).join('')
      : soon('يُضاف المحتوى التثقيفي قريباً');
  }).catch(() => {});
})();

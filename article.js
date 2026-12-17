// يعرض خبر أو مقال واحد من Firebase حسب ?id= في الرابط
(function () {
  const box = document.getElementById('art');
  const q = new URLSearchParams(location.search);
  const col = q.get('c') === 'muazara' ? 'muazara' : 'posts';
  const back = col === 'muazara' ? '<a class="back" href="muazara.html">→ كل محتوى مؤازرة</a>' : '<a class="back" href="news.html">→ كل الأخبار والمقالات</a>';
  const fail = (t) => { box.innerHTML = back + '<p class="state">' + t + '</p>'; };
  const cfg = window.AAZER_FIREBASE || {};
  const id = q.get('id') || '';
  if (!cfg.projectId || !cfg.apiKey) return fail('المحتوى غير متاح حالياً.');
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return fail('ما لقينا هذا المحتوى.');

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeImg = (u) => (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(String(u || '')) ? u : (/^https:\/\//i.test(String(u || '')) ? esc(u) : ''));
  const ytId = (u) => { const m = String(u || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : ''; };
  const val = (f) => f == null ? null : ('stringValue' in f ? f.stringValue : 'integerValue' in f ? +f.integerValue : 'booleanValue' in f ? f.booleanValue : null);
  const fmt = (d) => { if (!d) return ''; const t = new Date(d + 'T12:00:00'); return isNaN(t) ? esc(d) : t.toLocaleDateString('ar-SA-u-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' }); };

  fetch('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(cfg.projectId) + '/databases/(default)/documents/' + col + '/' + id + '?key=' + encodeURIComponent(cfg.apiKey))
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => {
      const r = {}; for (const k in d.fields) r[k] = val(d.fields[k]);
      if (r.published === false) return fail('ما لقينا هذا المحتوى.');
      document.title = (r.title || '') + ' | آزر للاستشارات التربوية والتعليمية';
      const kind = col === 'muazara' ? 'مؤازرة' : (r.kind === 'article' ? 'مقال' : 'خبر');
      const meta = [kind, fmt(r.date), esc(r.author)].filter(Boolean).join(' · ');
      const yt = ytId(r.video), pic = safeImg(r.image);
      const top = yt
        ? '<div class="hero vid"><iframe src="https://www.youtube-nocookie.com/embed/' + yt + '" title="فيديو" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>'
        : (pic ? '<div class="hero"><img src="' + pic + '" alt=""></div>' : '');
      const body = String(r.body || r.summary || '').split(/\n+/).map((p) => p.trim()).filter(Boolean).map((p) => '<p>' + esc(p) + '</p>').join('');
      box.innerHTML = back + '<small>' + meta + '</small><h1>' + esc(r.title) + '</h1>' + top +
        (yt && pic ? '<div class="hero"><img src="' + pic + '" alt=""></div>' : '') +
        '<div class="body">' + body + '</div>';
    })
    .catch(() => fail('ما لقينا هذا المحتوى.'));
})();

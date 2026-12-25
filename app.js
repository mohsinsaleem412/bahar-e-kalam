'use strict';
const DATA = Array.isArray(window.KALAM_DATA) ? window.KALAM_DATA : [];
const CATS = [
  { key: 'all', label: 'سب' },
  { key: 'hamd', label: 'حمد' },
  { key: 'naat', label: 'نعت' },
  { key: 'manqabat', label: 'منقبت' },
  { key: 'nazm', label: 'نظم' },
  { key: 'kalam', label: 'کلام' },
  { key: 'rubai', label: 'رباعی' },
  { key: 'fav', label: 'پسندیدہ' },
];
const SECTIONS = ['hamd', 'naat', 'manqabat', 'nazm', 'kalam', 'rubai'];
const THEMES = [
  { key: 'emerald', label: 'زمردی' },
  { key: 'sunset', label: 'سنہری' },
  { key: 'blue', label: 'نیلی' },
  { key: 'purple', label: 'جامنی' },
];
let theme = THEMES.some(t => t.key === localStorage.getItem('bahar-theme'))
  ? localStorage.getItem('bahar-theme') : 'emerald';
const catLabel = k => (CATS.find(c => c.key === k) || {}).label || k;
const svgI = inner => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
const SECTION_ICONS = {
  hamd: svgI('<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'),
  naat: svgI('<path d="M19 14.5A8 8 0 1 1 9.5 5a6.5 6.5 0 0 0 9.5 9.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M18.5 3.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z" fill="currentColor"/>'),
  manqabat: svgI('<path d="M12 3.5l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>'),
  nazm: svgI('<path d="M5 6h14M5 10h10M5 14h14M5 18h7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'),
  kalam: svgI('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.7A1.7 1.7 0 0 0 5 19.7Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M5 18V4.5M19 18H6.7A1.7 1.7 0 0 0 5 19.7a1.7 1.7 0 0 0 1.7 1.8H19Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>'),
  rubai: svgI('<path d="M12 3l7 9-7 9-7-9Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>'),
};
const verseCount = d => (d.text || '').split('\n').map(x => x.trim()).filter(Boolean).length;

let activeCat = 'all';
let query = '';
let current = null;
let currentView = 'home';
let fontSize = Math.min(40, Math.max(18, parseInt(localStorage.getItem('bahar-font') || '25', 10) || 25));

const favs = () => { try { return new Set(JSON.parse(localStorage.getItem('bahar-favs') || '[]')); } catch { return new Set(); } };
const saveFavs = s => localStorage.setItem('bahar-favs', JSON.stringify([...s]));

const $ = id => document.getElementById(id);
const norm = s => (s || '').toString().replace(/[ً-ٰٟـ‌]/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ہ').replace(/ؤ/g, 'و').replace(/إ|أ|آ/g, 'ا').replace(/ى/g, 'ی').trim().toLowerCase();
const escapeHtml = s => (s || '').toString().replace(/[&<>"']/g, m =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const firstLine = d => ((d.text || '').split('\n').map(s => s.trim()).filter(Boolean)[0] || '');

function counts() {
  const f = favs(), c = { all: DATA.length, fav: DATA.filter(d => f.has(d.id)).length };
  SECTIONS.forEach(k => { c[k] = DATA.filter(d => d.category === k).length; });
  return c;
}

function renderCounts() {
  const c = counts();
  $('totalPill').innerHTML = 'کل کلام <span class="num">' + DATA.length + '</span>';
  $('heroFavs').innerHTML = '♥ پسندیدہ <span class="num">' + c.fav + '</span>';
  const badge = $('favBadge');
  badge.hidden = c.fav === 0;
  badge.textContent = c.fav;
}
function renderHeroDate() {
  const el = $('heroDate');
  try {
    const parts = new Intl.DateTimeFormat('ur-PK-u-ca-islamic', { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(new Date());
    el.innerHTML = parts.map(pt => /\d/.test(pt.value) ? '<span class="num">' + pt.value + '</span>' : escapeHtml(pt.value)).join('');
  } catch { el.hidden = true; }
}
function renderOnline() {
  const on = navigator.onLine;
  $('heroOffline').textContent = on ? 'آف لائن تیار' : 'آف لائن چل رہی ہے';
  $('heroOffline').classList.toggle('is-off', !on);
  const st = $('offlineStatus'); if (st) st.textContent = on ? 'آف لائن تیار ہے — نیٹ بند کر کے بھی کھلے گی' : 'ابھی آف لائن چل رہی ہے';
  const dot = $('statusDot'); if (dot) dot.classList.toggle('is-off', !on);
}
window.addEventListener('online', renderOnline);
window.addEventListener('offline', renderOnline);

/* فوری چپس: سب / پسندیدہ / تازہ */
function renderQuickChips() {
  const c = counts();
  const chips = [
    { key: 'all', label: 'سب کلام', n: c.all },
    { key: 'fav', label: '♥ پسندیدہ', n: c.fav },
  ];
  $('quickChips').innerHTML = chips.map(ch =>
    `<button class="quick-chip${activeCat === ch.key ? ' active' : ''}" data-quick="${ch.key}" aria-pressed="${activeCat === ch.key}">${ch.label} <span class="num">${ch.n}</span></button>`
  ).join('') + (query ? `<button class="quick-chip clear" data-quick="clear">تلاش صاف کریں ✕</button>` : '');
  $('quickChips').querySelectorAll('[data-quick]').forEach(b => b.onclick = () => {
    if (b.dataset.quick === 'clear') { $('clearSearch').click(); return; }
    activeCat = b.dataset.quick; currentView = 'home';
    renderChips(); renderList(); syncNav();
  });
}

/* چھ حصے برابر گرڈ میں (3 + 3)، اسمارٹ خانے */
function renderChips() {
  const c = counts();
  $('sectionGrid').innerHTML = SECTIONS.map((k, i) =>
    `<button class="section-card${activeCat === k ? ' active' : ''}" data-cat="${k}" aria-pressed="${activeCat === k}" style="--i:${i}">
       <span class="sicon">${SECTION_ICONS[k] || ''}</span>
       <span class="slabel">${catLabel(k)}</span>
       <span class="scount"><span class="num">${c[k]}</span> کلام</span>
     </button>`
  ).join('');
  $('sectionGrid').querySelectorAll('.section-card').forEach(b => b.onclick = () => {
    activeCat = activeCat === b.dataset.cat ? 'all' : b.dataset.cat;
    renderChips(); renderList(); syncNav();
  });
  $('listTitle').textContent =
    query ? 'تلاش کا نتیجہ' :
    activeCat === 'all' ? 'تازہ کلام' :
    activeCat === 'fav' ? 'پسندیدہ کلام' : catLabel(activeCat);
  renderContinue(); renderQuickChips(); renderCounts();
}

/* آخری پڑھا ہوا کلام یاد رہے */
function renderContinue() {
  const card = $('continueCard');
  const lastId = localStorage.getItem('bahar-last');
  const d = DATA.find(x => x.id === lastId);
  if (!d || query || activeCat !== 'all') { card.hidden = true; return; }
  card.hidden = false;
  $('continueTitle').textContent = d.title || '';
  $('continueSub').textContent = catLabel(d.category) + (d.poet ? ' · ' + d.poet : '');
  card.onclick = () => openKalam(d.id);
}

function filtered() {
  const f = favs(), q = norm(query);
  let items = DATA.filter(d => {
    if (activeCat === 'fav' && !f.has(d.id)) return false;
    if (activeCat !== 'all' && activeCat !== 'fav' && d.category !== activeCat) return false;
    if (!q) return true;
    return norm(d.title).includes(q) || norm(d.poet).includes(q) ||
           norm(d.text).includes(q) || norm(d.arabic).includes(q);
  });
  /* تازہ کلام پہلے: جو آخر میں شامل ہوا وہ اوپر */
  if (activeCat === 'all' && !q) items = items.slice().reverse();
  return items;
}

function renderList() {
  const items = filtered(), f = favs();
  const list = $('list'), empty = $('empty');
  list.innerHTML = items.map((d, i) => `
    <button class="kalam-card" data-id="${escapeHtml(d.id)}" style="--i:${Math.min(i, 8)}">
      <span class="meta">
        <span class="title">${escapeHtml(d.title)}</span>
        ${firstLine(d) ? `<span class="first-line">${escapeHtml(firstLine(d))}</span>` : ''}
        <span class="sub"><span class="chip">${catLabel(d.category)}</span>${d.poet ? '<span class="poet-name">' + escapeHtml(d.poet) + '</span>' : ''}<span class="verse-n"><span class="num">${verseCount(d)}</span> مصرعے</span></span>
      </span>
      <span class="card-end">${f.has(d.id) ? '<span class="heart" aria-label="پسندیدہ">♥</span>' : ''}<span class="chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span>
    </button>`).join('');
  list.querySelectorAll('.kalam-card').forEach(b => b.onclick = () => openKalam(b.dataset.id));

  $('listCount').textContent = items.length;
  if (items.length) { empty.hidden = true; return; }
  empty.hidden = false;
  if (DATA.length === 0) {
    empty.innerHTML = `<div class="empty-medal" aria-hidden="true"><svg viewBox="0 0 64 64"><path d="M42 6a26 26 0 1 0 16 34A30 30 0 0 1 42 6Z" fill="#e8c476"/><path d="M50 10l2.2 5.8L58 18l-5.8 2.2L50 26l-2.2-5.8L42 18l5.8-2.2Z" fill="#f4dc9a"/></svg></div>
      <p class="big">ابھی کلام شامل نہیں ہوا</p>
      <p>حمد، نعت، منقبت، نظم، کلام اور رباعی — کلام شامل ہوتے ہی اسی جگہ نظر آئے گا، ان شاء اللہ۔</p>
      <div class="empty-chips">${SECTIONS.map(k => `<span>${catLabel(k)}</span>`).join('')}</div>`;
  } else if (activeCat === 'fav' && !query) {
    empty.innerHTML = `<div class="empty-mark" aria-hidden="true">♡</div>
      <p class="big">پسندیدہ خالی ہے</p>
      <p>کسی کلام کو کھول کر پسندیدہ کا بٹن دبائیں، وہ یہاں محفوظ ہو جائے گا۔</p>
      <button class="empty-btn" id="emptyGoHome">سب کلام دیکھیں</button>`;
    const g = $('emptyGoHome'); if (g) g.onclick = () => { activeCat = 'all'; renderChips(); renderList(); syncNav(); };
  } else {
    empty.innerHTML = `<div class="empty-mark" aria-hidden="true">✦</div>
      <p class="big">کچھ نہیں ملا</p>
      <p>تلاش کا لفظ بدل کر دیکھیں، یا تلاش صاف کر دیں۔</p>
      <button class="empty-btn" id="emptyClear">تلاش صاف کریں</button>`;
    const g = $('emptyClear'); if (g) g.onclick = () => $('clearSearch').click();
  }
}

function show(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  $('bottomBar').hidden = view === 'read';
  window.scrollTo({ top: 0 });
}

function applyTheme() {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('bahar-theme', theme);
  $('themeGrid').innerHTML = THEMES.map(t =>
    `<button class="theme-box thumb-${t.key}${theme === t.key ? ' active' : ''}" data-theme="${t.key}" aria-pressed="${theme === t.key}" aria-label="تھیم ${t.label}"><span class="thumb-mock" aria-hidden="true"><i class="tm-hero"></i><i class="tm-line"></i><i class="tm-line short"></i><i class="tm-bar"></i></span><span class="thumb-label">${t.label}${theme === t.key ? ' ✓' : ''}</span></button>`
  ).join('');
  $('themeGrid').querySelectorAll('.theme-box').forEach(b => b.onclick = () => {
    theme = b.dataset.theme; applyTheme();
  });
}

/* اشعار: خالی سطر سے بند الگ، ہر مصرع الگ سطر، کھلی جگہ */
function renderVerses(text) {
  const stanzas = (text || '').split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
  const blocks = stanzas.length ? stanzas : [text || ''];
  $('readText').innerHTML = blocks.map(block =>
    '<div class="stanza">' + block.split('\n').map(line => line.trim()).filter(Boolean)
      .map(line => `<p class="misra">${escapeHtml(line)}</p>`).join('') + '</div>'
  ).join('');
}

function updateReadProgress() {
  const bar = $('readProgress'); if (!bar) return;
  const doc = document.documentElement;
  const max = doc.scrollHeight - window.innerHeight;
  const pct = max > 40 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 100;
  bar.style.width = pct + '%';
}
window.addEventListener('scroll', () => { if (!$('view-read').classList.contains('active')) return; requestAnimationFrame(updateReadProgress); }, { passive: true });

function setChrome(visible) {
  document.body.classList.toggle('immersive', !visible);
}

function openKalam(id) {
  current = DATA.find(d => d.id === id);
  if (!current) return;
  localStorage.setItem('bahar-last', current.id);
  $('readCat').textContent = catLabel(current.category);
  $('readTitle').textContent = current.title || '';
  $('readPoet').textContent = current.poet || '';
  $('readPoet').hidden = !current.poet;
  const ar = $('readArabic');
  ar.hidden = !current.arabic;
  ar.textContent = current.arabic || '';
  renderVerses(current.text || '');
  applyFont();
  renderFavBtn();
  $('toast').hidden = true;
  setChrome(true);
  show('read');
  requestAnimationFrame(updateReadProgress);
  history.pushState({ read: id }, '');
}

/* پڑھتے ہوئے اسکرین چھوئیں تو بٹن چھپ جائیں، صرف کلام رہے */
$('readCard').addEventListener('click', () => {
  setChrome(document.body.classList.contains('immersive'));
});

function renderFavBtn() {
  const on = current && favs().has(current.id);
  const b = $('favBtn');
  b.textContent = on ? '♥ پسندیدہ' : '♡ پسندیدہ';
  b.classList.toggle('faved', !!on);
}

function applyFont() {
  $('readText').style.fontSize = fontSize + 'px';
  $('fontSizeNum').textContent = fontSize;
  $('setFontSizeNum').textContent = fontSize;
  const prev = document.querySelector('.fp-title');
  if (prev) prev.style.fontSize = Math.round(fontSize * 1.15) + 'px';
  const prevLine = document.querySelector('.fp-line');
  if (prevLine) prevLine.style.fontSize = Math.max(13, Math.round(fontSize * 0.62)) + 'px';
  localStorage.setItem('bahar-font', String(fontSize));
}

function toast(msg) {
  const t = $('toast');
  t.textContent = msg; t.hidden = false;
  setTimeout(() => { t.hidden = true; }, 2200);
}

function kalamPlainText() {
  if (!current) return '';
  return [current.title, current.poet ? 'شاعر: ' + current.poet : '',
          current.arabic || '', current.text || '', '— بہارِ کلام']
    .filter(Boolean).join('\n\n');
}

$('fontPlus').onclick = () => { fontSize = Math.min(40, fontSize + 2); applyFont(); };
$('fontMinus').onclick = () => { fontSize = Math.max(18, fontSize - 2); applyFont(); };
$('setFontPlus').onclick = $('fontPlus').onclick;
$('setFontMinus').onclick = $('fontMinus').onclick;
$('favBtn').onclick = () => {
  if (!current) return;
  const f = favs();
  f.has(current.id) ? f.delete(current.id) : f.add(current.id);
  saveFavs(f); renderFavBtn(); renderChips(); renderList();
  toast(f.has(current.id) ? 'پسندیدہ میں شامل ہو گیا' : 'پسندیدہ سے ہٹا دیا گیا');
};
$('copyBtn').onclick = async () => {
  try { await navigator.clipboard.writeText(kalamPlainText()); toast('کاپی ہو گیا'); }
  catch {
    const ta = document.createElement('textarea');
    ta.value = kalamPlainText(); document.body.appendChild(ta);
    ta.select(); document.execCommand('copy'); ta.remove(); toast('کاپی ہو گیا');
  }
};
$('shareBtn').onclick = async () => {
  const text = kalamPlainText();
  if (navigator.share) {
    try { await navigator.share({ title: current.title, text }); } catch { /* user cancelled */ }
  } else {
    try { await navigator.clipboard.writeText(text); toast('شیئر کے لیے کاپی ہو گیا'); }
    catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta);
        ta.select(); document.execCommand('copy'); ta.remove();
        toast('شیئر کے لیے کاپی ہو گیا');
      } catch { toast('شیئر نہیں ہو سکا'); }
    }
  }
};
$('backBtn').onclick = () => history.back();
window.addEventListener('popstate', () => {
  setChrome(true);
  currentView = 'home'; show('home'); renderChips(); renderList(); syncNav();
});

const searchInput = $('search');
searchInput.addEventListener('input', () => {
  query = searchInput.value;
  $('clearSearch').hidden = !query;
  renderChips(); renderList();
});
$('clearSearch').onclick = () => {
  searchInput.value = ''; query = ''; $('clearSearch').hidden = true;
  renderChips(); renderList(); searchInput.focus();
};

function syncNav() {
  document.querySelectorAll('.nav-btn').forEach(b =>
    b.classList.toggle('active',
      b.dataset.nav === currentView ||
      (b.dataset.nav === 'fav' && currentView === 'home' && activeCat === 'fav') ||
      (b.dataset.nav === 'home' && currentView === 'home' && activeCat !== 'fav')));
}
document.querySelectorAll('.nav-btn').forEach(b => b.onclick = () => {
  const nav = b.dataset.nav;
  if (nav === 'settings' || nav === 'about') { currentView = nav; show(nav); syncNav(); return; }
  currentView = 'home';
  activeCat = nav === 'fav' ? 'fav' : 'all';
  /* ہوم/پسندیدہ پر آتے ہی پرانی تلاش صاف، تاکہ فہرست اور آگے پڑھیں درست دکھیں */
  query = ''; searchInput.value = ''; $('clearSearch').hidden = true;
  show('home'); renderChips(); renderList(); syncNav();
});

let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredInstall = e; $('installBtn').hidden = false; $('installBtn2').hidden = false;
});
const doInstall = async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null; $('installBtn').hidden = true; $('installBtn2').hidden = true;
};
$('installBtn').onclick = doInstall;
$('installBtn2').onclick = doInstall;

applyTheme(); applyFont(); renderHeroDate(); renderOnline(); renderCounts(); renderChips(); renderList(); syncNav();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () =>
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then(r => r.update()).catch(() => {}));
}

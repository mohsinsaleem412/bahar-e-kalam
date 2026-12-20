'use strict';
const DATA = Array.isArray(window.KALAM_DATA) ? window.KALAM_DATA : [];
const CATS = [
  { key: 'all', label: 'سب' },
  { key: 'hamd', label: 'حمد', badge: 'ح' },
  { key: 'naat', label: 'نعت', badge: 'ع' },
  { key: 'nazm', label: 'نظم', badge: 'ن' },
  { key: 'kalam', label: 'کلام', badge: 'ک' },
  { key: 'manqabat', label: 'منقبت', badge: 'م' },
  { key: 'rubai', label: 'رباعی', badge: 'ر' },
  { key: 'fav', label: 'پسندیدہ', badge: '♥' },
];
const SECTIONS = ['hamd', 'naat', 'nazm', 'kalam', 'manqabat', 'rubai'];
const THEMES = [
  { key: 'emerald', label: 'زمردی رات' },
  { key: 'sunset', label: 'سنہری غروب' },
  { key: 'blue', label: 'نیلی سحر' },
  { key: 'purple', label: 'شاہی جامنی' },
];
let theme = THEMES.some(t => t.key === localStorage.getItem('bahar-theme'))
  ? localStorage.getItem('bahar-theme') : 'emerald';
const catLabel = k => (CATS.find(c => c.key === k) || {}).label || k;
const catBadge = k => (CATS.find(c => c.key === k) || {}).badge || '✦';

let activeCat = 'all';
let query = '';
let current = null;
let fontSize = Math.min(40, Math.max(18, parseInt(localStorage.getItem('bahar-font') || '24', 10) || 24));

const favs = () => { try { return new Set(JSON.parse(localStorage.getItem('bahar-favs') || '[]')); } catch { return new Set(); } };
const saveFavs = s => localStorage.setItem('bahar-favs', JSON.stringify([...s]));

const $ = id => document.getElementById(id);
const norm = s => (s || '').toString().replace(/[ً-ٰٟ]/g, '').replace(/ی/g, 'ی').trim().toLowerCase();

function counts() {
  const f = favs();
  return {
    all: DATA.length,
    hamd: DATA.filter(d => d.category === 'hamd').length,
    naat: DATA.filter(d => d.category === 'naat').length,
    nazm: DATA.filter(d => d.category === 'nazm').length,
    kalam: DATA.filter(d => d.category === 'kalam').length,
    manqabat: DATA.filter(d => d.category === 'manqabat').length,
    rubai: DATA.filter(d => d.category === 'rubai').length,
    fav: DATA.filter(d => f.has(d.id)).length,
  };
}

function renderCounts() {
  $('totalPill').innerHTML = 'کل کلام <span class="num">' + DATA.length + '</span>';
}

/* چھ حصے برابر گرڈ میں (3 + 3) */
function renderChips() {
  const c = counts();
  $('sectionGrid').innerHTML = SECTIONS.map(k =>
    `<button class="section-card${activeCat === k ? ' active' : ''}" data-cat="${k}" aria-pressed="${activeCat === k}">
       <span class="badge">${catBadge(k)}</span>
       <span class="slabel">${catLabel(k)}</span>
       <span class="scount"><span class="num">${c[k]}</span> کلام</span>
     </button>`
  ).join('');
  $('sectionGrid').querySelectorAll('.section-card').forEach(b => b.onclick = () => {
    activeCat = activeCat === b.dataset.cat ? 'all' : b.dataset.cat;
    renderChips(); renderList(); syncNav();
  });
  $('allBtn').classList.toggle('on', activeCat === 'all');
  $('listTitle').textContent =
    activeCat === 'all' ? 'تمام کلام' :
    activeCat === 'fav' ? 'پسندیدہ کلام' : catLabel(activeCat);
}

function filtered() {
  const f = favs();
  const q = norm(query);
  return DATA.filter(d => {
    if (activeCat === 'fav' && !f.has(d.id)) return false;
    if (activeCat !== 'all' && activeCat !== 'fav' && d.category !== activeCat) return false;
    if (!q) return true;
    return norm(d.title).includes(q) || norm(d.poet).includes(q) ||
           norm(d.text).includes(q) || norm(d.arabic).includes(q);
  });
}

function renderList() {
  const items = filtered();
  const f = favs();
  const list = $('list'), empty = $('empty');
  list.innerHTML = items.map(d => `
    <button class="kalam-card" data-id="${d.id}">
      <span class="badge">${catBadge(d.category)}</span>
      <span class="meta">
        <span class="title">${escapeHtml(d.title)}</span>
        <span class="sub">${catLabel(d.category)}${d.poet ? ' · ' + escapeHtml(d.poet) : ''}</span>
      </span>
      ${f.has(d.id) ? '<span class="heart">♥</span>' : ''}
    </button>`).join('');
  list.querySelectorAll('.kalam-card').forEach(b => b.onclick = () => openKalam(b.dataset.id));

  $('listCount').textContent = items.length;
  if (items.length) { empty.hidden = true; return; }
  empty.hidden = false;
  if (DATA.length === 0) {
    empty.innerHTML = `<p class="big">ابھی کلام شامل نہیں ہوا</p>
      <p>کلام شامل ہوتے ہی یہاں نظر آئے گا، ان شاء اللہ۔</p>`;
  } else if (activeCat === 'fav' && !query) {
    empty.innerHTML = `<p class="big">پسندیدہ خالی ہے</p>
      <p>کسی کلام کو کھول کر پسندیدہ کا بٹن دبائیں، وہ یہاں محفوظ ہو جائے گا۔</p>`;
  } else {
    empty.innerHTML = `<p class="big">کچھ نہیں ملا</p>
      <p>تلاش کا لفظ بدل کر دیکھیں۔</p>`;
  }
}

function escapeHtml(s) {
  return (s || '').toString().replace(/[&<>"']/g, m =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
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
    `<button class="theme-box thumb-${t.key}${theme === t.key ? ' active' : ''}" data-theme="${t.key}" aria-pressed="${theme === t.key}"><span>${t.label}</span></button>`
  ).join('');
  $('themeGrid').querySelectorAll('.theme-box').forEach(b => b.onclick = () => {
    theme = b.dataset.theme; applyTheme();
  });
}

function openKalam(id) {
  current = DATA.find(d => d.id === id);
  if (!current) return;
  $('readCat').textContent = catLabel(current.category);
  $('readTitle').textContent = current.title || '';
  $('readPoet').textContent = current.poet ? 'شاعر: ' + current.poet : '';
  const ar = $('readArabic');
  ar.hidden = !current.arabic;
  ar.textContent = current.arabic || '';
  $('readText').textContent = current.text || '';
  applyFont();
  renderFavBtn();
  $('toast').hidden = true;
  show('read');
  history.pushState({ read: id }, '');
}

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
$('allBtn').onclick = () => { activeCat = 'all'; renderChips(); renderList(); syncNav(); };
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
    catch { toast('شیئر نہیں ہو سکا'); }
  }
};
$('backBtn').onclick = () => history.back();
window.addEventListener('popstate', () => { currentView = 'home'; show('home'); renderChips(); renderList(); syncNav(); });

const searchInput = $('search');
searchInput.addEventListener('input', () => {
  query = searchInput.value;
  $('clearSearch').hidden = !query;
  renderList();
});
$('clearSearch').onclick = () => {
  searchInput.value = ''; query = ''; $('clearSearch').hidden = true;
  renderList(); searchInput.focus();
};

let currentView = 'home';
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

applyTheme(); applyFont(); renderCounts(); renderChips(); renderList(); syncNav();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () =>
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then(r => r.update()).catch(() => {}));
}

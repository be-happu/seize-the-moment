// ===== Админка Seize the moment: ответы на тикеты, заявки и идеи =====
const C = window.STM;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
let KEY = ls.get('stm_admin_key', ''), NAME = ls.get('stm_admin_name', '');

let toastT;
function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2600); }

async function api(action, body = {}) {
  const r = await fetch(C.API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: C.KEY, Authorization: `Bearer ${C.KEY}` },
    body: JSON.stringify({ action, key: KEY, name: NAME, ...body }),
  });
  let j = {}; try { j = await r.json(); } catch {}
  if (r.status === 401 && action !== 'admin_login') { logout(); throw new Error('Пароль не подходит, войди снова'); }
  if (!r.ok || j.error) throw new Error(j.error || `Ошибка ${r.status}`);
  return j;
}

// ---------- вход ----------
$('lName').value = NAME;
$('login').onsubmit = async e => {
  e.preventDefault();
  $('lBtn').disabled = true; $('lErr').textContent = '';
  KEY = $('lKey').value; NAME = $('lName').value.trim();
  try {
    await api('admin_login');
    ls.set('stm_admin_key', KEY); ls.set('stm_admin_name', NAME);
    $('lKey').value = '';
    start();
  } catch (err) { $('lErr').textContent = err.message; KEY = ''; }
  $('lBtn').disabled = false;
};
function logout() {
  ls.del('stm_admin_key'); KEY = '';
  clearInterval(listT); clearInterval(chatT);
  $('app').hidden = true; $('login').hidden = false;
}
$('logout').onclick = logout;

// ---------- список ----------
const TYPE = { verify: ['✍️', 'Заявка'], complaint: ['⚠️', 'Жалоба'], question: ['❓', 'Вопрос'] };
let tab = 'tickets', filter = 'all', tickets = [], ideas = [], openId = null, listT, chatT, sort = 'new';
const seenMap = () => ls.get('stm_admin_seen', {});
const markSeen = (id, t) => { const s = seenMap(); s[id] = t; ls.set('stm_admin_seen', s); };
const ago = iso => {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return 'сейчас'; if (s < 3600) return Math.floor(s / 60) + ' мин';
  if (s < 86400) return Math.floor(s / 3600) + ' ч'; return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
};

function start() {
  $('login').hidden = true; $('app').hidden = false;
  $('meName').textContent = NAME || 'Руководство';
  loadList(); loadIdeas(); loadPlayers();
  clearInterval(listT); listT = setInterval(() => { loadList(); if (tab === 'ideas') loadIdeas(); if (tab === 'players') loadPlayers(); }, 8000);
}

async function loadList() {
  try { tickets = (await api('admin_list')).tickets; renderList(); }
  catch (e) { toast(e.message); }
}
function renderList() {
  const seen = seenMap();
  const unread = tickets.filter(t => !seen[t.id] || seen[t.id] < t.last).length;
  $('cTickets').textContent = unread || '';
  if (tab !== 'tickets') return;
  const list = tickets.filter(t => filter === 'all' || t.type === filter);
  $('list').innerHTML = list.length ? list.map(t => {
    const [ic, label] = TYPE[t.type] || ['🎫', t.type];
    const nu = !seen[t.id] || seen[t.id] < t.last;
    const who = t.name.replace(/^(заявка|жалоба|вопрос)-/, '');
    return `<button class="item${t.id === openId ? ' on' : ''}" data-id="${t.id}">
      <span class="av">${ic}</span>
      <span class="tx"><b>${esc(who)}</b><small>${label}${t.site ? ' · 🌐 с сайта' : ''}</small></span>
      <span class="tm">${ago(t.last)}</span>${nu ? '<span class="dot"></span>' : ''}</button>`;
  }).join('') : '<p class="none">Открытых тикетов нет 🎉</p>';
}
$('list').onclick = e => {
  const b = e.target.closest('[data-id]'); if (!b) return;
  if (tab === 'tickets') openTicket(b.dataset.id);
  if (tab === 'players') openPlayer(b.dataset.id);
};
document.querySelectorAll('.tab').forEach(b => b.onclick = () => {
  tab = b.dataset.tab;
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === b));
  $('filters').hidden = tab !== 'tickets';
  $('pfilters').hidden = tab !== 'players';
  if (tab === 'ideas') { $('list').innerHTML = '<p class="none">Идеи открыты справа →</p>'; showIdeas(); }
  else if (tab === 'players') { openId = null; clearInterval(chatT); renderPlayers(); if (openPlayerId) openPlayer(openPlayerId); else showEmpty(); loadPlayers(); }
  else { renderList(); if (openId) openTicket(openId); else showEmpty(); }
});
$('filters').onclick = e => {
  const b = e.target.closest('[data-f]'); if (!b) return;
  filter = b.dataset.f;
  $('filters').querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
  renderList();
};

function showEmpty() { $('empty').hidden = false; $('chatview').hidden = true; $('ideasview').hidden = true; $('playerview').hidden = true; $('app').classList.remove('open'); $('empty').querySelector('p').textContent = tab === 'players' ? 'Выбери игрока слева' : 'Выбери тикет слева'; }
$('back3').onclick = () => { openPlayerId = null; showEmpty(); renderPlayers(); };
$('back').onclick = $('back2').onclick = () => { openId = null; clearInterval(chatT); showEmpty(); renderList(); if (tab === 'ideas') { tab = 'tickets'; document.querySelector('[data-tab=tickets]').click(); } };

// ---------- чат ----------
let shown = new Set(), current = null;
const QUICK = ['Привет! Смотрим твою заявку 👀', 'Заходи в войс, поговорим', 'Разберёмся, спасибо что написал', 'Нужны скрины — кинь сюда', 'Вопрос решён, закрываю тикет'];

async function openTicket(id) {
  const changed = openId !== id;
  openId = id; renderList();
  $('empty').hidden = true; $('ideasview').hidden = true; $('playerview').hidden = true; $('chatview').hidden = false; $('app').classList.add('open');
  if (changed) { shown = new Set(); $('msgs').innerHTML = '<p class="none">Загружаю…</p>'; $('cActs').innerHTML = ''; }
  $('quick').innerHTML = QUICK.map(q => `<button class="chip" type="button">${esc(q)}</button>`).join('');
  await loadChat(true);
  clearInterval(chatT); chatT = setInterval(() => loadChat(false), 4000);
  if (changed) $('msgInput').focus({ preventScroll: true });
}
async function loadChat(first) {
  const id = openId; if (!id) return;
  try {
    const r = await api('admin_messages', { id });
    if (id !== openId) return;
    current = r.ticket;
    const [ic, label] = TYPE[r.ticket.type] || ['🎫', ''];
    $('cTitle').textContent = `${ic} ${r.ticket.user}`;
    $('cSub').textContent = `${label} · #${r.ticket.name}`;
    if (first || !$('cActs').innerHTML) $('cActs').innerHTML =
      (r.ticket.type === 'verify' && !r.messages.some(m => m.who === 'bot' && /^(✅ Принят|❌ Отклонено)/.test(m.text))
        ? '<button class="btn ok" data-do="accept">✅ Принять</button><button class="btn no" data-do="reject">❌ Отклонить</button>' : '')
      + '<button class="btn" data-do="close">🔒 Закрыть</button>';
    if (first) $('msgs').innerHTML = '';
    const box = $('msgs'); const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    for (const m of r.messages) {
      if (shown.has(m.id)) continue; shown.add(m.id);
      document.querySelector('.msg.pending')?.remove();
      const el = document.createElement('div'); el.className = 'msg ' + m.who;
      const time = new Date(m.time).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      el.innerHTML = `${m.name && m.who !== 'bot' ? `<span class="who">${esc(m.name)}</span>` : ''}<p>${esc(m.text)}</p><span class="t">${time}</span>`;
      box.appendChild(el);
    }
    if (first || atBottom) box.scrollTop = 1e9;
    const last = tickets.find(t => t.id === id)?.last; if (last) { markSeen(id, last); renderList(); }
  } catch (e) {
    if (id !== openId) return;
    clearInterval(chatT);
    $('msgs').innerHTML = `<p class="none">${esc(e.message)}</p>`; $('cActs').innerHTML = '';
    loadList();
  }
}

async function send(text) {
  text = text.trim(); if (!text || !openId) return;
  const el = document.createElement('div'); el.className = 'msg staff pending';
  el.innerHTML = `<p>${esc(text)}</p>`; $('msgs').appendChild(el); $('msgs').scrollTop = 1e9;
  try { await api('admin_send', { id: openId, text }); loadChat(false); }
  catch (e) { el.remove(); toast('Не отправилось: ' + e.message); $('msgInput').value = text; }
}
$('composer').onsubmit = e => { e.preventDefault(); const v = $('msgInput').value; $('msgInput').value = ''; grow(); send(v); };
$('msgInput').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('composer').requestSubmit(); } });
const grow = () => { const t = $('msgInput'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; };
$('msgInput').addEventListener('input', grow);
$('quick').onclick = e => { const b = e.target.closest('.chip'); if (b) { $('msgInput').value = b.textContent; grow(); $('msgInput').focus(); } };

$('cActs').onclick = async e => {
  const b = e.target.closest('[data-do]'); if (!b || !current) return;
  const what = { accept: `Принять ${current.user} в клан?`, reject: `Отклонить заявку ${current.user}?`, close: 'Закрыть тикет? Канал в Discord удалится.' }[b.dataset.do];
  if (!confirm(what)) return;
  b.disabled = true;
  try {
    await api('admin_action', { id: openId, do: b.dataset.do });
    toast({ accept: 'Принят ✅', reject: 'Отклонено', close: 'Тикет закрыт' }[b.dataset.do]);
    if (b.dataset.do === 'close') { openId = null; clearInterval(chatT); showEmpty(); loadList(); }
    else { $('cActs').innerHTML = '<button class="btn" data-do="close">🔒 Закрыть</button>'; loadChat(false); }
  } catch (err) { toast(err.message); b.disabled = false; }
};

// ---------- идеи ----------
async function loadIdeas() {
  try {
    ideas = (await api('admin_ideas')).ideas;
    $('cIdeas').textContent = ideas.filter(i => !i.status).length || '';
    if (!$('ideasview').hidden) renderIdeas();
  } catch (e) { console.warn(e); }
}
function showIdeas() {
  openId = null; clearInterval(chatT);
  $('empty').hidden = true; $('chatview').hidden = true; $('playerview').hidden = true; $('ideasview').hidden = false; $('app').classList.add('open');
  renderIdeas(); loadIdeas();
}
function renderIdeas() {
  const list = [...ideas].sort((a, b) => sort === 'top' ? (b.up - b.down) - (a.up - a.down) : b.time.localeCompare(a.time));
  $('ideas').innerHTML = list.length ? list.map(i => `<article class="idea">
      <header><span>${esc(i.author)}</span><span>${ago(i.time)}</span></header>
      <p>${esc(i.text)}</p>
      <div class="votes"><span>👍 ${i.up}</span><span>👎 ${i.down}</span></div>
      ${i.status ? `<span class="status">${esc(i.status)}</span>` : ''}
      <div class="acts" data-id="${i.id}">
        <button class="btn ok" data-do="accept">✅ Принять</button>
        <button class="btn" data-do="work">🛠️ В работе</button>
        <button class="btn no" data-do="reject">❌ Отклонить</button>
        <button class="btn" data-do="delete">🗑️</button>
      </div></article>`).join('') : '<p class="none">Идей пока нет</p>';
}
$('ideasview').addEventListener('click', async e => {
  const s = e.target.closest('[data-sort]');
  if (s) { sort = s.dataset.sort; $('ideasview').querySelectorAll('[data-sort]').forEach(x => x.classList.toggle('on', x === s)); return renderIdeas(); }
  const b = e.target.closest('[data-do]'); if (!b) return;
  const id = b.parentElement.dataset.id;
  if (b.dataset.do === 'delete' && !confirm('Удалить идею из Discord?')) return;
  b.disabled = true;
  try { await api('admin_idea', { id, do: b.dataset.do }); toast('Готово'); loadIdeas(); }
  catch (err) { toast(err.message); b.disabled = false; }
});

// ---------- игроки ----------
let players = [], pfilter = 'all', openPlayerId = null, playersAt = 0;
async function loadPlayers(force) {
  if (!force && Date.now() - playersAt < 30000 && players.length) return;
  try {
    players = (await api('admin_players')).players; playersAt = Date.now();
    $('cPlayers').textContent = players.length || '';
    if (tab === 'players') { renderPlayers(); if (openPlayerId && !$('playerview').hidden) openPlayer(openPlayerId); }
  } catch (e) { toast(e.message); }
}
const roleTag = p => p.staff ? (p.roles.find(r => /Основатель|Зам|Модер/.test(r)) || 'Руководство') : p.clan ? '🔥 STM' : p.green ? '🟢 Зелёный' : 'Гость';
function renderPlayers() {
  if (tab !== 'players') return;
  const q = $('pSearch').value.trim().toLowerCase();
  const list = players.filter(p =>
    (pfilter === 'all' || (pfilter === 'site' ? p.site : p[pfilter])) &&
    (!q || p.display.toLowerCase().includes(q) || p.name.toLowerCase().includes(q)));
  $('list').innerHTML = !players.length ? '<p class="none">Загружаю…</p>' : list.length ? list.map(p => `<button class="item${p.id === openPlayerId ? ' on' : ''}" data-id="${p.id}">
      <span class="av"><img src="${esc(p.avatar)}" alt="" loading="lazy"></span>
      <span class="tx"><b>${esc(p.display)}</b><span class="tags"><span class="tg${p.staff || p.clan ? ' w' : ''}">${esc(roleTag(p))}</span>${p.site ? '<span class="tg">🌐 сайт</span>' : ''}${p.tickets ? `<span class="tg">🎫 ${p.tickets}</span>` : ''}</span></span></button>`).join('')
    : '<p class="none">Никого не нашлось</p>';
}
$('pSearch').addEventListener('input', renderPlayers);
$('pfilters').querySelector('.filters').onclick = e => {
  const b = e.target.closest('[data-pf]'); if (!b) return;
  pfilter = b.dataset.pf;
  $('pfilters').querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
  renderPlayers();
};
const date = iso => iso ? new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
function openPlayer(id) {
  const p = players.find(x => x.id === id); if (!p) return;
  openPlayerId = id; renderPlayers();
  $('empty').hidden = true; $('chatview').hidden = true; $('ideasview').hidden = true; $('playerview').hidden = false; $('app').classList.add('open');
  $('pSub').textContent = '@' + p.name;
  const days = Math.max(0, Math.floor((Date.now() - new Date(p.joined)) / 864e5));
  const own = tickets.filter(t => t.owner === id);
  $('pcard').innerHTML = `
    <div class="phead"><div class="pa"><img class="pava" src="${esc(p.avatar)}" alt=""></div>
      <div><h2>${esc(p.display)}</h2><small>@${esc(p.name)}</small></div></div>
    <div class="pgrid">
      <div><small>Статус</small><b>${esc(roleTag(p))}</b></div>
      <div><small>На сервере</small><b>${days} дн.</b></div>
      <div><small>Зашёл</small><b>${date(p.joined)}</b></div>
      <div><small>На сайте</small><b>${p.site ? ago(p.site) : 'не был'}</b></div>
      <div class="copy" data-copy="${p.id}" title="Скопировать"><small>Discord ID</small><b>${p.id}</b></div>
    </div>
    <div class="psec"><h3>Роли</h3><div class="tags">${p.roles.length ? p.roles.map(r => `<span class="tg">${esc(r)}</span>`).join('') : '<span class="tg">нет ролей клана</span>'}</div></div>
    <div class="psec"><h3>Тикеты</h3>${own.length ? own.map(t => { const [ic, label] = TYPE[t.type] || ['🎫', t.type]; return `<button class="item" data-ticket="${t.id}"><span class="av">${ic}</span><span class="tx"><b>${label}</b><small>#${esc(t.name)}</small></span><span class="tm">${ago(t.last)}</span></button>`; }).join('') : '<p class="tg" style="display:inline-block">открытых тикетов нет</p>'}</div>
    <div class="psec"><h3>Действия</h3><div class="pacts">
      ${p.clan ? '<button class="btn no" data-pdo="clan_remove">Убрать из клана</button>' : '<button class="btn ok" data-pdo="clan_add">🔥 Принять в клан</button>'}
      <a class="btn" style="display:inline-grid;place-items:center;text-decoration:none" href="https://discord.com/users/${p.id}" target="_blank" rel="noopener">Профиль в Discord ↗</a>
    </div></div>`;
}
$('pcard').onclick = async e => {
  const c = e.target.closest('[data-copy]');
  if (c) { navigator.clipboard?.writeText(c.dataset.copy).then(() => toast('ID скопирован')); return; }
  const t = e.target.closest('[data-ticket]');
  if (t) { document.querySelector('[data-tab=tickets]').click(); openTicket(t.dataset.ticket); return; }
  const b = e.target.closest('[data-pdo]'); if (!b) return;
  const p = players.find(x => x.id === openPlayerId); if (!p) return;
  if (!confirm(b.dataset.pdo === 'clan_add' ? `Выдать ${p.display} роль 🔥 STM?` : `Снять у ${p.display} роль 🔥 STM?`)) return;
  b.disabled = true;
  try { await api('admin_player', { id: p.id, do: b.dataset.pdo }); toast('Готово'); await loadPlayers(true); openPlayer(p.id); }
  catch (err) { toast(err.message); b.disabled = false; }
};

if (KEY) api('admin_login').then(start).catch(() => logout());

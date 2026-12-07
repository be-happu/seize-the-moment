const C = window.STM;
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const BORN = Date.now();

let toastT;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
let islandT;
function island(text, ms = 2000) {
  $('islandText').textContent = text; $('island').classList.add('big');
  clearTimeout(islandT); islandT = setTimeout(() => { $('island').classList.remove('big'); $('islandText').textContent = 'seize the moment'; }, ms);
}

// ================= ЗАСТАВКА (как в «Лаунчере для ПК») =================
(async function intro() {
  const el = $('intro'), txt = $('bootText'), title = $('bootTitle'), label = $('bootLabel'), scene = $('bootScene');
  let done = false;
  const finish = () => {
    if (done) return; done = true;
    el.classList.add('out'); document.body.classList.remove('booting');
    if (window.STM_SCENE) window.STM_SCENE.boost = 1.2;
    setTimeout(() => el.remove(), 600);
    setTimeout(() => island('добро пожаловать', 2200), 700);
    if (!/access_token/.test(location.hash)) setTimeout(maybeTour, 1500);
  };
  $('introSkip').onclick = finish;
  addEventListener('keydown', function k(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { finish(); removeEventListener('keydown', k); } });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || /access_token|error=/.test(location.hash)) { finish(); return; }

  const PHRASES = ['hello world', 'welcome back', 'seize the moment', 'лови момент', 'system online', 'ready when you are', 'all systems go', 'press start', 'back in the game', 'no lag today', 'game on', 'приплыли', 'one more round?', 'level up'];
  const GAME = ['the cake is a lie', 'do a barrel roll!', 'press F to pay respects', 'praise the sun', "it's dangerous to go alone", 'hey, listen!', 'leeroy jenkins!', 'all your base are belong to us', 'gg ez', 'respawning...', 'git gud', 'you died. jk', 'skill issue'];
  const ACH = ['Зашёл на сайт · +10 XP', 'Ранняя пташка · +25 XP', 'Поймал момент · +50 XP', 'Нашёл пасхалку · +50 XP'];
  const SECRETS = ['you found a secret', '1 in 100. lucky you', 'nothing to see here', 'hi, i live here now'];
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const wait = ms => done ? Promise.reject() : sleep(ms);
  const special = () => {
    const d = new Date(), h = d.getHours(), m = d.getMonth() + 1, day = d.getDate();
    if (m === 10 && day === 31) return 'boo! happy halloween';
    if ((m === 12 && day === 31) || (m === 1 && day === 1)) return 'happy new year';
    if (h < 5) return 'go to sleep, gamer';
    if (d.getDay() === 5 && h >= 18) return 'weekend mode: on';
    return '';
  };
  const type = async (s, speed) => { const ch = Array.from(s); for (let k = 1; k <= ch.length; k++) { await wait(speed + Math.random() * 40); txt.textContent = ch.slice(0, k).join(''); } };
  const erase = async () => { let ch = Array.from(txt.textContent); while (ch.length) { await wait(22); ch.pop(); txt.textContent = ch.join(''); } };

  try {
    const r = Math.random();
    const mode = r < 0.01 ? 'secret' : r < 0.03 ? 'error' : r < 0.06 ? 'ach' : 'normal';
    await wait(900);
    if (mode === 'error') {
      await type('FATAL ERROR 0x0000DEAD', 45); await wait(200);
      $('bootGlitch').classList.add('on'); title.classList.add('err'); label.textContent = '[ !!! ]';
      await wait(700); await erase();
      $('bootGlitch').classList.remove('on'); title.classList.remove('err'); label.textContent = '';
      await wait(200); await type('just kidding :)', 90);
    } else if (mode === 'secret') {
      await type(rnd(SECRETS), 110);
      scene.classList.add('inv'); label.textContent = '[ SECRET ]';
      $('bootStars').innerHTML = [[26, 37], [72, 41], [33, 59], [66, 57], [50, 31]].map(([x, y], i) => `<i style="left:${x}%;top:${y}%;animation-delay:${i * .3}s"></i>`).join('');
      await wait(900);
    } else {
      if (mode === 'ach') setTimeout(() => { $('bootAch').textContent = rnd(ACH); $('bootToast').classList.add('on'); }, 300);
      await type(special() || rnd(Math.random() < .5 ? GAME : PHRASES), 85);
      if (mode === 'ach') await wait(1200);
    }
    await wait(300);
    el.classList.add('final');
    await wait(3400);
    finish();
  } catch { /* пропустили */ }
})();

// ================= ВРЕМЯ И ВИДЖЕТЫ =================
function tick() {
  const d = new Date();
  $('statusTime').textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  $('wClock').textContent = d.toLocaleTimeString('ru-RU', { hour12: false });
  $('wDate').textContent = d.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  const lost = Math.floor((Date.now() - BORN) / 1000) + 1;
  $('wLost').textContent = lost.toLocaleString('ru-RU');
  const c = $('lostCount'); if (c) c.textContent = lost.toLocaleString('ru-RU');
}
tick(); setInterval(tick, 1000);

// главный виджет — всегда рыбка «приплыли», меняются только боковые
const MAIN = Math.max(0, C.MEMES.indexOf(C.MAIN_MEME));
$('wMeme0').src = `${C.MEMES[MAIN]}.jpg`; $('wMeme0').closest('[data-photo]').dataset.photo = MAIN;
const slots = [1, 2, 3].map(i => $('wMeme' + i));
let order = C.MEMES.map((_, i) => i).filter(i => i !== MAIN);
slots.forEach((img, i) => { img.src = `${C.MEMES[order[i]]}.jpg`; img.closest('[data-photo]').dataset.photo = order[i]; });
let rot = 0;
setInterval(() => {
  const slot = rot++ % slots.length, img = slots[slot];
  const used = slots.map(s => +s.closest('[data-photo]').dataset.photo);
  const free = order.filter(i => !used.includes(i));
  const next = free[Math.floor(Math.random() * free.length)];
  img.style.opacity = 0;
  setTimeout(() => { img.src = `${C.MEMES[next]}.jpg`; img.closest('[data-photo]').dataset.photo = next; img.style.opacity = 1; }, 450);
}, 3500);

// блик стекла за курсором
addEventListener('pointermove', e => {
  for (const el of document.querySelectorAll('.w,.dock,.island')) {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }
}, { passive: true });

// ================= АККАУНТ: вход через Discord =================
let SESS = store.get('stm_session', ''), ME = null;
try { localStorage.removeItem('stm_threads'); localStorage.removeItem('stm_discord'); } catch {}

async function api(body) {
  const r = await fetch(C.API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: C.KEY, Authorization: `Bearer ${C.KEY}` },
    body: JSON.stringify({ session: SESS, ...body }),
  });
  let j = {}; try { j = await r.json(); } catch {}
  if (j.auth) { logout(true); }
  if (!r.ok || j.error) throw new Error(j.error || `Ошибка ${r.status}`);
  return j;
}

function login() {
  const state = Math.random().toString(36).slice(2) + Date.now().toString(36);
  try { sessionStorage.setItem('stm_state', state); sessionStorage.setItem('stm_after', current || ''); } catch {}
  const p = new URLSearchParams({ client_id: C.CLIENT_ID, response_type: 'token', scope: 'identify', redirect_uri: location.origin + location.pathname.replace(/index\.html$/, ''), state, prompt: 'none' });
  location.href = 'https://discord.com/oauth2/authorize?' + p;
}
function logout(silent) {
  SESS = ''; ME = null; store.set('stm_session', '');
  renderAccount();
  if (!silent) { toast('Ты вышел из аккаунта'); if (current) openApp(current); }
}

// вернулись из Discord: #access_token=...&state=...
(async function finishLogin() {
  if (!location.hash.includes('access_token')) return;
  const h = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', location.pathname + location.search);
  let state = ''; try { state = sessionStorage.getItem('stm_state'); sessionStorage.removeItem('stm_state'); } catch {}
  if (!state || h.get('state') !== state) { toast('Вход не удался, попробуй ещё раз'); return; }
  try {
    const r = await api({ action: 'login', access_token: h.get('access_token') });
    SESS = r.session; store.set('stm_session', SESS);
    ME = r; renderAccount();
    island(`привет, ${r.user.display}`, 2600);
    let after = ''; try { after = sessionStorage.getItem('stm_after'); } catch {}
    openApp(after && APPS[after] ? after : 'profile');
  } catch (e) { toast(e.message); }
})();
if (location.hash.includes('error=')) { history.replaceState(null, '', location.pathname); toast('Вход через Discord отменён'); }

async function refreshMe() {
  if (!SESS) { ME = null; renderAccount(); return null; }
  try { ME = await api({ action: 'me' }); } catch (e) { console.warn(e); }
  renderAccount(); return ME;
}
function renderAccount() {
  const a = $('acct');
  a.innerHTML = ME ? `<img src="${esc(ME.user.avatar)}" alt=""><span>${esc(ME.user.display)}</span>` : (SESS ? '<span>…</span>' : '<span>Войти</span>');
  $('wProfName').textContent = ME ? ME.user.display : 'Войти';
  $('wProfSub').textContent = ME ? (ME.inClan ? '🔥 в клане' : ME.member ? 'на сервере' : 'ещё не на сервере') : 'через Discord';
  $('wProfImg').src = ME ? ME.user.avatar : C.MEMES[0] + '.jpg';
  $('wProfImg').hidden = !ME;
  const n = ME ? ME.tickets.length : 0;
  $('wTickets').textContent = n; $('badge').hidden = !n; $('badge').textContent = n;
}
renderAccount(); refreshMe();
setInterval(() => { if (SESS && !document.hidden) refreshMe(); }, 60000);

// ================= ОКНА =================
let current = null, poller = null;
const TYPES = { verify: ['✍️', 'Заявка'], complaint: ['⚠️', 'Жалоба'], question: ['❓', 'Вопрос'] };
const loginCard = why => `<div class="login-card">
    <div class="login-card__ic"><svg viewBox="0 0 24 24"><path d="M8.5 16.5c-2 0-3.5-1-3.5-1 0-4 1.5-7.5 1.5-7.5S8 6.6 10 6.5l.4.8M15.5 16.5c2 0 3.5-1 3.5-1 0-4-1.5-7.5-1.5-7.5S16 6.6 14 6.5l-.4.8M7 15c3 1.5 7 1.5 10 0"/><circle cx="9.5" cy="12" r="1"/><circle cx="14.5" cy="12" r="1"/></svg></div>
    <h3>Вход через Discord</h3><p>${why}</p>
    <button class="pill" data-login>Войти через Discord</button>
    <small>Мы видим только твой ник и аватарку. Пароль Discord сайт не получает.</small></div>`;

const APPS = {
  memes: { title: 'Мемы', render: () => `<h3 class="big-title">Все фото</h3><div class="photos">${C.MEMES.map((m, i) => `<button data-photo="${i}"><img src="${m}.jpg" alt="Мем ${i + 1}" loading="lazy"></button>`).join('')}</div><p class="center" style="margin-top:14px">${C.MEMES.length} фото</p>` },
  rules: { title: 'Заметки', render: () => `<div class="note"><h3>Правила</h3><small>${new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</small><ol>${C.RULES.map(r => `<li>${esc(r)}</li>`).join('')}</ol></div>` },
  about: { title: 'О клане', render: () => `<h3 class="big-title">Seize the moment</h3><div class="list">
      <div class="row"><span class="sq">🔥</span><b>Название</b><span class="r">Seize the moment</span></div>
      <div class="row"><span class="sq">🏷️</span><b>Тег</b><span class="r">STM</span></div>
      <div class="row"><span class="sq">💬</span><b>Где живём</b><span class="r">Discord</span></div>
      <div class="row"><span class="sq">📶</span><b>Набор</b><span class="r">открыт</span></div></div>
      <p class="sub">Девиз</p><div class="list"><div class="row"><b>Лови момент — второго не будет.</b></div></div>` },
  roles: { title: 'Роли', render: () => `<h3 class="big-title">Роли</h3><div class="list">
      <div class="row"><span class="sq">👑</span><b>Основатель</b><span class="r">всё</span></div>
      <div class="row"><span class="sq">⚔️</span><b>Зам</b><span class="r">правая рука</span></div>
      <div class="row"><span class="sq">🛡️</span><b>Модер</b><span class="r">порядок</span></div>
      <div class="row"><span class="sq">🔥</span><b>STM</b><span class="r">в клане</span></div>
      <div class="row"><span class="sq">🟢</span><b>Зелёный</b><span class="r">новичок</span></div></div>
      <p class="sub">Как стать STM</p><div class="list"><button class="row" data-open="guide"><span class="sq">📖</span><b>Инструкция для новичков</b><span class="r">›</span></button></div>` },
  moment: { title: 'Момент', render: () => `<p class="counter" id="lostCount">0</p><p class="center">моментов ты уже упустил, пока сидишь на сайте</p><div style="text-align:center;margin-top:26px"><button class="pill" data-open="apply">Хватит упускать</button></div>` },
  guide: { title: 'Новичкам', render: renderGuide },
  profile: { title: 'Профиль', render: renderProfile, start: () => refreshMe().then(() => current === 'profile' && ($('sheetBody').innerHTML = renderProfile())) },
  apply: { title: 'Заявка', start: () => openThread('apply') },
  tickets: { title: 'Тикеты', render: renderTicketList, start: () => refreshMe().then(() => current === 'tickets' && ($('sheetBody').innerHTML = renderTicketList())) },
};

function openApp(key, opts = {}) {
  const a = APPS[key]; if (!a) return;
  stopPoll(); current = key; chatRun++;
  $('sheetTitle').textContent = opts.title || a.title;
  $('sheetRight').textContent = '';
  $('composer').hidden = true; $('chips').innerHTML = '';
  $('sheetBody').innerHTML = a.render ? a.render() : '';
  const s = $('sheet'); s.hidden = false; s.classList.remove('closing');
  document.body.classList.add('app-open');
  if (a.start) a.start(); tick();
}
function closeSheet() {
  const s = $('sheet'); if (s.hidden) return;
  stopPoll(); current = null; chatRun++;
  document.body.classList.remove('app-open');
  s.classList.add('closing'); setTimeout(() => { s.hidden = true; s.classList.remove('closing'); }, 330);
}
$('sheetBack').onclick = closeSheet;
$('homeInd').onclick = closeSheet;
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) closeSheet(); });

document.addEventListener('click', e => {
  if (e.target.closest('[data-login]')) { e.preventDefault(); login(); return; }
  if (e.target.closest('[data-logout]')) { e.preventDefault(); logout(); return; }
  const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); openApp(o.dataset.open); return; }
  const p = e.target.closest('[data-photo]'); if (p) { openViewer(+p.dataset.photo); return; }
  const t = e.target.closest('[data-thread]'); if (t) { openThread(t.dataset.thread); return; }
  if (e.target.closest('[data-discord]')) { e.preventDefault(); goDiscord(); }
});
function goDiscord() {
  if (C.DISCORD_INVITE) { open(C.DISCORD_INVITE, '_blank', 'noopener'); island('открываю Discord'); }
  else toast('Ссылка на Discord скоро появится');
}

// ---------- профиль ----------
function renderProfile() {
  if (!SESS) return loginCard('Войди, чтобы подавать заявку, писать тикеты и видеть ответы руководства с любого устройства.');
  if (!ME) return '<p class="center" style="margin-top:40px">Загружаю профиль…</p>';
  const joined = ME.joined ? new Date(ME.joined).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  const status = ME.inClan ? '🔥 Ты в клане' : ME.member ? '🟢 На сервере, ещё не в клане' : '⚪ Ещё не на сервере';
  return `<div class="prof">
      <img class="prof__ava" src="${esc(ME.user.avatar)}" alt="">
      <h3>${esc(ME.user.display)}</h3><p>@${esc(ME.user.name)}</p>
      <span class="prof__status">${status}</span>
    </div>
    ${ME.roles.length ? `<p class="sub">Роли на сервере</p><div class="tags">${ME.roles.map(r => `<span>${esc(r)}</span>`).join('')}</div>` : ''}
    <p class="sub">Аккаунт</p><div class="list">
      <div class="row"><span class="sq">🆔</span><b>Discord</b><span class="r">@${esc(ME.user.name)}</span></div>
      <div class="row"><span class="sq">📅</span><b>На сервере с</b><span class="r">${joined}</span></div>
    </div>
    ${myTicketsList()}
    <p class="sub">Действия</p><div class="list">
      ${!ME.member ? '<button class="row" data-discord><span class="sq">💬</span><b>Зайти на сервер</b><span class="r">›</span></button>' : ''}
      ${!ME.inClan ? '<button class="row" data-open="apply"><span class="sq">✍️</span><b>Подать заявку в клан</b><span class="r">›</span></button>' : ''}
      <button class="row" data-open="tickets"><span class="sq">🎫</span><b>Тикеты</b><span class="r">›</span></button>
      <button class="row" data-open="guide"><span class="sq">📖</span><b>Инструкция</b><span class="r">›</span></button>
      <button class="row danger" data-logout><span class="sq">⎋</span><b>Выйти</b></button>
    </div>`;
}
function myTicketsList() {
  if (!ME || !ME.tickets.length) return '';
  return `<p class="sub">Мои тикеты</p><div class="list">${ME.tickets.map(t => {
    const [ic, label] = TYPES[t.type] || ['🎫', t.type];
    return `<button class="row" data-thread="${t.id}"><span class="sq">${ic}</span><b>${label}</b><span class="r">${new Date(t.last).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })} ›</span></button>`;
  }).join('')}</div>`;
}

// ---------- инструкция ----------
function renderGuide() {
  const step = (n, title, text, btn = '') => `<div class="step"><span class="step__n">${n}</span><div><b>${title}</b><p>${text}</p>${btn}</div></div>`;
  const done = ok => ok ? ' <em class="ok">✓</em>' : '';
  return `<h3 class="big-title">Как попасть в STM</h3>
    <button class="tour-again" data-tour>▶ Пройти обучение по сайту</button>
    <div class="steps">
      ${step(1, 'Войди через Discord' + done(ME), 'Кнопка «Войти» вверху справа. Так мы сразу знаем твой ник, ничего вводить не надо.', !SESS ? '<button class="chip main" data-login>Войти через Discord</button>' : '')}
      ${step(2, 'Зайди на наш сервер' + done(ME && ME.member), 'Без этого заявку не принять: роли выдаются на сервере.', '<button class="chip" data-discord>Открыть Discord</button>')}
      ${step(3, 'Прочитай правила', 'Их немного, но за нарушения выгоняют.', '<button class="chip" data-open="rules">Правила</button>')}
      ${step(4, 'Подай заявку' + done(ME && ME.tickets.some(t => t.type === 'verify')), 'Заполни анкету из 4 разделов. Сразу получишь роль 🟢 Зелёный — откроются временный чат и войс.', '<button class="chip" data-open="apply">Подать заявку</button>')}
      ${step(5, 'Жди ответа', 'Руководство ответит в чате заявки — тут на сайте и в Discord. Можно переписываться.')}
      ${step(6, 'Приняли — ты STM 🔥' + done(ME && ME.inClan), 'Роль 🔥 STM открывает клановый чат, основной войс, мемы и сборы.')}
    </div>
    <p class="sub">Частые вопросы</p>
    <div class="faq">
      <details><summary>Хочу пожаловаться на игрока</summary><p>Тикеты → ⚠️ Жалоба. Её видит только руководство, тот, на кого жалуешься, — нет.</p></details>
      <details><summary>Есть вопрос к руководству</summary><p>Тикеты → ❓ Вопрос. Ответ придёт прямо в чат тикета.</p></details>
      <details><summary>Есть идея для клана</summary><p>В Discord канал 💡┃идеи → кнопка «Предложить идею». Все голосуют 👍 / 👎.</p></details>
      <details><summary>Что значат роли?</summary><p>👑 Основатель, ⚔️ Зам и 🛡️ Модер — руководство. 🔥 STM — участник клана. 🟢 Зелёный — новичок, ждёт решения по заявке.</p></details>
      <details><summary>Заявку отклонили, что делать?</summary><p>Спроси в чате заявки, что не так. Позже можно подать новую.</p></details>
      <details><summary>Зачем входить через Discord?</summary><p>Чтобы никто не подал заявку или жалобу от твоего имени. Сайт видит только ник и аватарку.</p></details>
    </div>`;
}

// ---------- тикеты ----------
function renderTicketList() {
  if (!SESS) return loginCard('Тикеты создаются от твоего Discord-аккаунта — так руководство сразу видит, кто пишет.');
  const has = t => ME && ME.tickets.find(x => x.type === t);
  return `<h3 class="big-title">Тикеты</h3>
    <p class="sub">Новый тикет</p>
    <div class="list">
      <button class="row" data-thread="${has('complaint') ? has('complaint').id : 'complaint'}"><span class="sq">⚠️</span><b>Жалоба</b><span class="r">${has('complaint') ? 'открыт ›' : '›'}</span></button>
      <button class="row" data-thread="${has('question') ? has('question').id : 'question'}"><span class="sq">❓</span><b>Вопрос руководству</b><span class="r">${has('question') ? 'открыт ›' : '›'}</span></button>
    </div>
    ${myTicketsList() || `<p class="sub">${ME ? 'Открытых тикетов нет' : 'Загружаю…'}</p>`}
    <p class="center" style="margin-top:22px;font-size:13px">Руководство отвечает в Discord, ответы появляются здесь.</p>`;
}

// ================= ЧАТЫ =================
let chatRun = 0, seen = new Set();
const TITLES = { apply: 'Заявка в STM', complaint: 'Жалоба', question: 'Вопрос руководству', verify: 'Заявка в STM' };

function chatShell(title) {
  $('sheetTitle').textContent = title;
  $('sheetRight').textContent = '';
  $('sheetBody').innerHTML = `<div class="chat" id="chat"><span class="day">${new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}</span></div>`;
  $('composer').hidden = false; $('composer').classList.remove('locked');
  $('msgInput').value = ''; $('chips').innerHTML = ''; $('composer').onsubmit = e => e.preventDefault();
}
function bubble(cls, text, who, time) {
  const chat = $('chat'); if (!chat) return;
  const m = document.createElement('div'); m.className = 'msg ' + cls;
  m.innerHTML = `${who ? `<span class="who">${esc(who)}</span>` : ''}<p>${esc(text)}</p>${time ? `<span class="t">${time}</span>` : ''}`;
  chat.appendChild(m); $('sheetBody').scrollTop = 1e9; return m;
}
async function botSays(run, text, ms = 550) {
  if (run !== chatRun) return;
  const chat = $('chat'); const t = document.createElement('div'); t.className = 'typing'; t.innerHTML = '<i></i><i></i><i></i>';
  chat.appendChild(t); $('sheetBody').scrollTop = 1e9;
  await sleep(ms); t.remove();
  if (run === chatRun) bubble('them', text);
}
// ждём ответ пользователя (текст или нажатие на подсказку)
function ask(run, chips = [], placeholder = 'Сообщение') {
  return new Promise(resolve => {
    $('msgInput').placeholder = placeholder;
    $('chips').innerHTML = chips.map((c, i) => `<button type="button" class="chip${i === 0 ? ' main' : ''}" data-v="${esc(c)}">${esc(c)}</button>`).join('');
    const done = v => { $('composer').onsubmit = e => e.preventDefault(); $('chips').onclick = null; $('chips').innerHTML = ''; resolve(run === chatRun ? v : null); };
    $('chips').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { bubble('me', b.dataset.v); done(b.dataset.v); } };
    $('composer').onsubmit = e => { e.preventDefault(); const v = $('msgInput').value.trim(); if (!v) return; $('msgInput').value = ''; bubble('me', v); done(v); };
    $('msgInput').focus({ preventScroll: true });
  });
}

// key: 'apply' | 'complaint' | 'question' — новый; или id канала — открытый тикет
async function openThread(key) {
  stopPoll();
  const s = $('sheet'); if (s.hidden) { s.hidden = false; s.classList.remove('closing'); document.body.classList.add('app-open'); }
  current = key === 'apply' ? 'apply' : 'tickets';
  const run = ++chatRun; seen = new Set();
  const type = key === 'apply' ? 'verify' : key;
  const existing = ME && (/^\d+$/.test(key) ? ME.tickets.find(t => t.id === key) : ME.tickets.find(t => t.type === type));
  chatShell(TITLES[existing ? existing.type : key] || 'Тикет');
  if (/^\d+$/.test(key)) return liveThread(run, key, existing ? existing.type : 'question');

  if (!SESS) {
    await botSays(run, key === 'apply' ? 'Привет! Чтобы подать заявку, войди через Discord — так мы сразу увидим твой ник.' : 'Чтобы написать руководству, войди через Discord.');
    $('composer').classList.add('locked');
    $('chips').innerHTML = '<button type="button" class="chip main" data-login>Войти через Discord</button><button type="button" class="chip" data-open="guide">Что это?</button>';
    return;
  }
  if (!ME) { bubble('sys', 'Загружаю профиль…'); await refreshMe(); if (run !== chatRun) return; document.querySelector('.msg.sys')?.remove(); }
  if (!ME) { bubble('sys', 'Не получилось загрузить профиль. Попробуй позже.'); return; }
  const ex = ME.tickets.find(t => t.type === type);
  if (ex) return liveThread(run, ex.id, ex.type);
  return key === 'apply' ? applyFlow(run) : ticketFlow(run, key);
}

async function needMember(run) {
  while (ME && !ME.member) {
    await botSays(run, 'Ты ещё не на нашем Discord-сервере. Зайди, потом нажми «Я зашёл».');
    const v = await ask(run, ['Я зашёл', 'Открыть Discord']); if (v === null) return false;
    if (v === 'Открыть Discord') goDiscord();
    await refreshMe(); if (run !== chatRun) return false;
  }
  return !!ME;
}

// ---------- заявка: обычная анкета, а не чат ----------
const DRAFT = 'stm_apply_draft';
const ls = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
function applyFlow(run) {
  $('composer').hidden = true;
  $('sheetTitle').textContent = 'Заявка в STM';
  if (ME.inClan) { $('sheetBody').innerHTML = '<div class="form-done"><b>🔥</b><p>Ты уже в клане — заявка не нужна 😉</p></div>'; return; }
  if (!ME.member) {
    $('sheetBody').innerHTML = `<div class="form-done"><b>💬</b><p>Сначала зайди на наш Discord-сервер — без этого заявку не принять. Потом нажми «Я зашёл».</p>
      <div class="form-btns"><button class="chip main" data-discord>Открыть Discord</button><button class="chip" id="fJoined">Я зашёл</button></div></div>`;
    $('fJoined').onclick = async e => { e.target.disabled = true; e.target.textContent = 'Проверяю…'; await refreshMe(); if (run === chatRun) applyFlow(run); };
    return;
  }
  const d = ls.get(DRAFT, {});
  let n = 0;
  const field = it => {
    n++;
    const v = d[it.id] ?? '';
    const head = `<label class="fq" for="f_${it.id}"><span>${n}</span>${esc(it.q)}</label>`;
    if (it.type === 'rate') return `<div class="fi" data-id="${it.id}">${head}<div class="rate">${Array.from({ length: 10 }, (_, i) => `<button type="button" data-v="${i + 1}" class="${String(i + 1) === String(v) ? 'on' : ''}">${i + 1}</button>`).join('')}</div></div>`;
    if (it.type === 'pick') return `<div class="fi" data-id="${it.id}">${head}<div class="pick">${it.opts.map(o => `<button type="button" data-v="${esc(o)}" class="${o === v ? 'on' : ''}">${esc(o)}</button>`).join('')}</div></div>`;
    const attrs = `id="f_${it.id}" name="${it.id}" maxlength="${it.max}" placeholder="${esc(it.ph || 'Ответ')}"${it.num ? ' inputmode="numeric"' : ''}`;
    return `<div class="fi" data-id="${it.id}">${head}${it.type === 'area' ? `<textarea ${attrs} rows="3">${esc(v)}</textarea>` : `<input ${attrs} value="${esc(v)}" autocomplete="off">`}</div>`;
  };
  $('sheetBody').innerHTML = `<form class="aform" id="aform" novalidate>
    <div class="aform__who"><img src="${esc(ME.user.avatar)}" alt=""><div><b>${esc(ME.user.display)}</b><small>заявка уйдёт от @${esc(ME.user.name)}</small></div></div>
    ${C.FORM.map((s, i) => `<fieldset><legend><em>Раздел ${i + 1}</em>${esc(s.title)}</legend>${s.items.map(field).join('')}</fieldset>`).join('')}
    <p class="aform__err" id="fErr"></p>
    <button class="aform__send" id="fSend">Отправить заявку</button>
    <p class="center" style="font-size:12px;margin-top:10px">Черновик сохраняется сам — можно закрыть и вернуться позже.</p>
  </form>`;
  const form = $('aform');
  const save = () => ls.set(DRAFT, collect());
  const collect = () => {
    const a = {};
    form.querySelectorAll('.fi').forEach(f => {
      const el = f.querySelector('input,textarea'), on = f.querySelector('button.on');
      a[f.dataset.id] = el ? el.value.trim() : on ? on.dataset.v : '';
    });
    return a;
  };
  form.addEventListener('input', save);
  form.addEventListener('click', e => {
    const b = e.target.closest('.rate button,.pick button'); if (!b) return;
    b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    b.closest('.fi').classList.remove('bad'); save();
  });
  form.onsubmit = async e => {
    e.preventDefault();
    const a = collect();
    const miss = [...form.querySelectorAll('.fi')].filter(f => !a[f.dataset.id]);
    form.querySelectorAll('.fi').forEach(f => f.classList.toggle('bad', miss.includes(f)));
    if (miss.length) {
      $('fErr').textContent = `Заполни все поля — осталось ${miss.length}`;
      miss[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    $('fErr').textContent = ''; $('fSend').disabled = true; $('fSend').textContent = 'Отправляю…';
    try {
      const r = await api({ action: 'apply', answers: a });
      ls.del(DRAFT); island('заявка отправлена', 1800); refreshMe();
      if (run !== chatRun) return;
      chatShell('Заявка в STM');
      bubble('sys', 'Заявка отправлена ✅ Ответ руководства придёт сюда и в Discord. Можно переписываться.');
      liveThread(run, r.id, 'verify', true);
    } catch (err) {
      $('fErr').textContent = '😢 ' + err.message;
      $('fSend').disabled = false; $('fSend').textContent = 'Отправить заявку';
    }
  };
}

async function ticketFlow(run, key) {
  await botSays(run, key === 'complaint' ? 'Жалоба уйдёт только руководству. Тот, на кого жалуешься, её не увидит.' : `Задай вопрос, ${ME.user.display} — ответит руководство.`);
  if (!(await needMember(run))) return;
  await botSays(run, key === 'complaint' ? 'На кого жалоба и что случилось? Ссылки на скрины тоже сюда.' : 'Пиши вопрос.');
  const text = await ask(run, [], 'опиши подробно'); if (!text) return;
  await submit(run, key, { action: 'ticket', type: key, text });
}

async function submit(run, type, body) {
  $('composer').classList.add('locked');
  const t = document.createElement('div'); t.className = 'typing'; t.innerHTML = '<i></i><i></i><i></i>'; $('chat').appendChild(t);
  try {
    const r = await api(body);
    t.remove();
    await botSays(run, type === 'verify' ? 'Заявка отправлена ✅ Ответ руководства придёт прямо сюда (и в Discord).' : 'Тикет создан ✅ Ответ появится здесь — можешь закрыть сайт и зайти позже, он в профиле.');
    island('отправлено', 1800);
    refreshMe();
    if (run === chatRun) liveThread(run, r.id, type, true);
  } catch (e) {
    t.remove(); $('composer').classList.remove('locked');
    await botSays(run, '😢 ' + e.message, 300);
    const again = await ask(run, ['Попробовать снова', 'Начать заново']);
    if (again === 'Попробовать снова') return submit(run, type, body);
    if (again) openThread(type === 'verify' ? 'apply' : type);
  }
}

// живой чат: сообщения из канала-тикета в Discord
async function liveThread(run, id, type, fresh) {
  $('sheetTitle').textContent = TITLES[type] || 'Тикет';
  $('composer').classList.remove('locked');
  $('msgInput').placeholder = 'Сообщение руководству';
  $('sheetRight').textContent = ME ? '@' + ME.user.name : '';
  $('composer').onsubmit = async e => {
    e.preventDefault();
    const v = $('msgInput').value.trim(); if (!v) return;
    $('msgInput').value = '';
    const b = bubble('me pending', v);
    try { const r = await api({ action: 'send', id, text: v }); if (r.id) seen.add(r.id); b.classList.remove('pending'); }
    catch (err) { b.remove(); toast('Не отправилось: ' + err.message); }
  };
  if (!fresh) bubble('sys', 'Загружаю переписку…');
  const load = async () => {
    if (run !== chatRun) return;
    try {
      const r = await api({ action: 'messages', id });
      if (run !== chatRun) return;
      document.querySelectorAll('.msg.sys').forEach(x => x.textContent === 'Загружаю переписку…' && x.remove());
      if (r.closed) {
        stopPoll(); refreshMe();
        bubble('sys', type === 'verify' ? 'Заявка закрыта руководством.' : 'Тикет закрыт.');
        $('composer').classList.add('locked');
        $('chips').innerHTML = `<button type="button" class="chip main" data-thread="${type === 'verify' ? 'apply' : type}">${type === 'verify' ? 'Новая заявка' : 'Новый тикет'}</button>`;
        return;
      }
      for (const m of r.messages) {
        if (seen.has(m.id)) continue; seen.add(m.id);
        const time = new Date(m.time).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
        if (m.who === 'me') { if (fresh) continue; bubble('me', m.text, '', time); }
        else if (m.who === 'staff') { bubble('them staff', m.text, m.name, time); if (!fresh) island('новое сообщение', 2000); }
        else bubble('sys', m.text);
      }
      fresh = false;
    } catch (err) {
      console.warn(err);
      if (run === chatRun && /не твой|Войди/.test(err.message)) { stopPoll(); bubble('sys', err.message); }
    }
  };
  await load();
  if (run !== chatRun) return;
  stopPoll(); poller = setInterval(load, 4000);
}
function stopPoll() { if (poller) clearInterval(poller); poller = null; }

// ================= ПРОСМОТР ФОТО =================
let cur = 0;
function showPhoto(i) { cur = (i + C.MEMES.length) % C.MEMES.length; $('viewerImg').src = `${C.MEMES[cur]}.jpg`; $('vCount').textContent = `${cur + 1} из ${C.MEMES.length}`; }
function openViewer(i) { showPhoto(i); $('viewer').hidden = false; }
function closeViewer() { $('viewer').hidden = true; }
$('vPrev').onclick = () => showPhoto(cur - 1);
$('vNext').onclick = () => showPhoto(cur + 1);
$('vClose').onclick = closeViewer;
$('viewer').addEventListener('click', e => { if (e.target === $('viewer')) closeViewer(); });
let vx = null;
$('viewer').addEventListener('touchstart', e => { vx = e.touches[0].clientX; }, { passive: true });
$('viewer').addEventListener('touchend', e => { if (vx === null) return; const d = e.changedTouches[0].clientX - vx; if (Math.abs(d) > 50) showPhoto(cur + (d < 0 ? 1 : -1)); vx = null; });

addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('viewer').hidden) closeViewer(); else closeSheet(); }
  if (!$('viewer').hidden && e.key === 'ArrowLeft') showPhoto(cur - 1);
  if (!$('viewer').hidden && e.key === 'ArrowRight') showPhoto(cur + 1);
});

// ================= ФИШКИ =================
let light = false;
$('flashlight').addEventListener('click', e => { e.stopPropagation(); light = !light; $('flashLayer').hidden = !light; island(light ? 'фонарик включён' : 'фонарик выключен', 1400); });
addEventListener('pointermove', e => { if (light) { $('flashLayer').style.setProperty('--fx', e.clientX + 'px'); $('flashLayer').style.setProperty('--fy', e.clientY + 'px'); } }, { passive: true });

let lp;
$('board').addEventListener('pointerdown', e => { if (e.target.closest('.app')) lp = setTimeout(() => { document.body.classList.add('wiggle'); island('режим редактирования', 1500); }, 650); });
['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => $('board').addEventListener(ev, () => clearTimeout(lp)));
document.addEventListener('click', e => { if (document.body.classList.contains('wiggle') && !e.target.closest('.app')) document.body.classList.remove('wiggle'); });
$('island').addEventListener('click', () => island(new Date().toLocaleTimeString('ru-RU') + ' — лови момент', 1800));

// ================= ОБУЧАЛКА (подсветка по шагам) =================
const TOUR = [
  [null, 'Добро пожаловать 👋', 'Это сайт клана Seize the moment. За минуту покажу, что тут где.'],
  ['#acct', 'Аккаунт', 'Сначала войди через Discord. Заявки и тикеты пишутся от твоего аккаунта — ник вводить не надо.'],
  ['.w-recruit', 'Заявка в клан', 'Заполни анкету. Руководство решит, ответ придёт прямо сюда и в Discord.'],
  ['.w[data-open="tickets"]', 'Тикеты', 'Жалоба или вопрос руководству. Переписка как в мессенджере — ответы из Discord видны тут.'],
  ['.app[data-open="guide"]', 'Новичкам', 'Пошаговая инструкция и частые вопросы. Загляни, если что-то непонятно.'],
  ['.w-prof', 'Профиль', 'Твой статус в клане, роли на сервере и все открытые тикеты.'],
  ['.dock', 'Док', 'Быстрые кнопки: заявка, тикеты, профиль и наш Discord.'],
  ['#island', 'Уведомления', 'Здесь всплывают новости: например, что руководство ответило на твой тикет.'],
  [null, 'Готово 🔥', 'Лови момент. Обучение можно пройти заново в разделе «Новичкам».'],
];
let tourI = 0;
function maybeTour() {
  let done = false; try { done = localStorage.getItem('stm_tour_done'); } catch {}
  if (!done && $('sheet').hidden) startTour();
}
function startTour() {
  closeSheet(); tourI = 0;
  $('tour').hidden = false;
  $('tourDots').innerHTML = TOUR.map(() => '<i></i>').join('');
  showTour();
}
function endTour() {
  $('tour').hidden = true;
  try { localStorage.setItem('stm_tour_done', '1'); } catch {}
}
function showTour() {
  const [sel, title, text] = TOUR[tourI];
  const el = sel && [...document.querySelectorAll(sel)].find(x => x.getBoundingClientRect().width > 0);
  const hole = $('tourHole'), card = $('tourCard');
  $('tourStep').textContent = `${tourI + 1} / ${TOUR.length}`;
  $('tourTitle').textContent = title; $('tourText').textContent = text;
  $('tourPrev').style.visibility = tourI ? 'visible' : 'hidden';
  $('tourNext').textContent = tourI === TOUR.length - 1 ? 'Погнали' : 'Далее';
  [...$('tourDots').children].forEach((d, i) => d.classList.toggle('on', i === tourI));
  card.classList.remove('pulse'); void card.offsetWidth; card.classList.add('pulse');
  const place = () => {
    const cw = card.offsetWidth, ch = card.offsetHeight, W = innerWidth, H = innerHeight, m = 12;
    if (!el) {
      hole.classList.add('none');
      card.style.left = (W - cw) / 2 + 'px'; card.style.top = (H - ch) / 2 + 'px'; return;
    }
    const r = el.getBoundingClientRect(), p = 8;
    hole.classList.remove('none');
    Object.assign(hole.style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + 2 * p + 'px', height: r.height + 2 * p + 'px', borderRadius: getComputedStyle(el).borderRadius === '0px' ? '18px' : `calc(${getComputedStyle(el).borderRadius} + ${p}px)` });
    let top = r.bottom + p + 14;
    if (top + ch > H - m) top = r.top - p - 14 - ch;
    if (top < m) top = Math.min(H - ch - m, Math.max(m, r.top + r.height / 2 - ch / 2));
    let left = Math.min(W - cw - m, Math.max(m, r.left + r.width / 2 - cw / 2));
    card.style.left = left + 'px'; card.style.top = top + 'px';
  };
  if (el) {
    const r = el.getBoundingClientRect(), b = $('board');
    // цель внутри сетки и под ней не влезает подсказка — прокручиваем её наверх
    if (b.contains(el) && (r.top < 60 || r.bottom + 230 > innerHeight)) b.scrollTop += r.top - 90;
    setTimeout(place, 60);
  }
  place();
}
$('tourNext').onclick = () => { if (tourI >= TOUR.length - 1) return endTour(); tourI++; showTour(); };
$('tourPrev').onclick = () => { if (tourI) { tourI--; showTour(); } };
$('tourSkip').onclick = endTour;
addEventListener('resize', () => { if (!$('tour').hidden) showTour(); });
addEventListener('keydown', e => {
  if ($('tour').hidden) return;
  if (e.key === 'ArrowRight' || e.key === 'Enter') $('tourNext').click();
  if (e.key === 'ArrowLeft') $('tourPrev').click();
  if (e.key === 'Escape') endTour();
});
document.addEventListener('click', e => { if (e.target.closest('[data-tour]')) { e.preventDefault(); startTour(); } });

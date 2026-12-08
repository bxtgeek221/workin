/* =========================================================
   Système — tableau de bord, workspace (pomodoro, journée,
   emploi du temps, calendrier), news et domaines. Toutes les données sont stockées
   localement dans le navigateur (localStorage).
   ========================================================= */

// ---------- Utils ----------
const $ = (s, r = document) => r.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const daysBetween = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
const fmtDate = (s) => parseYmd(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtShort = (s) => parseYmd(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const fmtDow = (s) => parseYmd(s).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const monthKey = (s) => s.slice(0, 7);
const fmtMonth = (mk) => { const [y, m] = mk.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); };
const shiftMonth = (mk, n) => { const [y, m] = mk.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const money = (n) => (Number(n) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + S.settings.currency;
const pct = (v) => Math.round(v * 100) + '%';
const num = (v, d = 0) => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? d : n; };

// ---------- State ----------
const KEY = 'workin.v1'; // clé historique conservée pour ne pas perdre les données existantes
const DEFAULT = () => ({
  todos: {},          // { 'YYYY-MM-DD': [{id,text,done,prio,moved}] }
  journal: {},        // { 'YYYY-MM-DD': {mood, note, win} }
  goals: [],
  objectives: [],
  transactions: [],
  budgets: {},        // { categorie: montant mensuel }
  events: [],
  pomodoro: {
    settings: { work: 25, short: 5, long: 15, every: 4, autoStart: false, sound: true, notify: false, dailyTarget: 8 },
    sessions: [],
  },
  settings: { currency: '€', name: '', theme: 'night' },
  categories: {
    expense: ['Alimentation', 'Logement', 'Transport', 'Loisirs', 'Santé', 'Shopping', 'Abonnements', 'Autre'],
    income: ['Salaire', 'Freelance', 'Cadeau', 'Remboursement', 'Autre'],
  },
});

function deepMerge(base, obj) {
  for (const k in obj) {
    const a = base[k], b = obj[k];
    if (b && typeof b === 'object' && !Array.isArray(b) && a && typeof a === 'object' && !Array.isArray(a)) base[k] = deepMerge(a, b);
    else base[k] = b;
  }
  return base;
}
// Vérifie qu'un objet importé ressemble bien à une sauvegarde Système (renvoie un message d'erreur, ou '' si OK).
function backupError(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return 'le fichier ne contient pas une sauvegarde Système';
  const arrays = ['goals', 'objectives', 'transactions', 'events'];
  const objects = ['todos', 'journal', 'budgets', 'pomodoro', 'settings', 'categories', 'domains', 'news'];
  if (![...arrays, ...objects].some((k) => k in data)) return 'aucune donnée Système reconnue dans ce fichier';
  const bad = [...arrays.filter((k) => k in data && !Array.isArray(data[k])),
    ...objects.filter((k) => k in data && (!data[k] || typeof data[k] !== 'object' || Array.isArray(data[k])))];
  return bad.length ? `format inattendu pour « ${bad.join(', ')} »` : '';
}
function load() {
  try { const raw = JSON.parse(localStorage.getItem(KEY)); if (raw) return deepMerge(DEFAULT(), raw); } catch (e) { console.error(e); }
  return DEFAULT();
}
let S = load();
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }

// UI state (non persisté)
const ui = {
  view: 'dashboard',
  day: today(),
  calMonth: monthKey(today()),
  calSel: today(),
  walletMonth: monthKey(today()),
  goalFilter: 'active',
  objFilter: 'open',
  goalDomain: 'all',
};

const COLORS = ['#e34432', '#0f66ae', '#446c3d', '#497d7e', '#b7791f', '#7c3aed', '#c2417a', '#25221e'];
const MOODS = [['1', '😞'], ['2', '😕'], ['3', '😐'], ['4', '🙂'], ['5', '😄']];
const PRIO = { high: 'Haute', med: 'Moyenne', low: 'Basse' };
const DOMAIN_LIST = [['perso', 'Perso'], ['cyber', 'Parcours cyber'], ['business', 'Business'], ['skills', 'Skills']];
const domBadge = (d) => (d && d !== 'perso' && typeof DOMAINS !== 'undefined' && DOMAINS[d] ? `<span class="badge" style="color:${DOMAINS[d].color};background:color-mix(in srgb, ${DOMAINS[d].color} 14%, transparent)">${DOMAINS[d].short}</span>` : '');
const domSelect = (v = 'perso') => `<select name="domain" title="Domaine">${DOMAIN_LIST.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${k === 'perso' ? 'Perso' : l}</option>`).join('')}</select>`;
const PERIODS = { week: 'Semaine', month: 'Mois', quarter: 'Trimestre', year: 'Année', custom: 'Personnalisé' };
const EYEBROW = {
  dashboard: () => fmtDate(today()).replace(/^./, (c) => c.toUpperCase()),
  day: () => 'Workspace · Journée', goals: () => 'Vision long terme', objectives: () => 'Cap à court et moyen terme',
  wallet: () => 'Finances personnelles', calendar: () => 'Workspace · Planning', pomodoro: () => 'Workspace · Deep work', settings: () => 'Préférences',
  workspace: () => 'Workspace · Deep work', planning: () => 'Workspace · Organisation', news: () => 'Veille & actualités',
};
const QUOTES = [
  'Ce que tu répètes chaque jour compte plus que ce que tu fais de temps en temps.',
  'Une journée organisée, c\'est une journée que tu choisis au lieu de la subir.',
  'Avance lentement si tu veux, mais continue de cocher.',
  'Le toi de dans un an te remercie pour chaque tâche faite aujourd\'hui.',
  'Fais simple : une chose importante, puis la suivante.',
  'Ton budget dit où va ton argent ; tes objectifs disent où va ta vie.',
  'La motivation te lance, l\'habitude te fait durer.',
  'Vingt-cinq minutes de vraie concentration valent mieux qu\'une après-midi dispersée.',
  'Un grand objectif n\'est qu\'une suite de petites journées bien faites.',
  'Note-le, planifie-le, fais-le. Le reste suit.',
];
const svg = (d, extra = '') => `<svg class="i" viewBox="0 0 24 24" ${extra}>${d}</svg>`;
const I = {
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  trophy: svg('<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8"/>'),
  archive: svg('<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>'),
  undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
  play: svg('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', 'style="width:14px;height:14px"'),
};
const WAVES = `<svg class="waves" viewBox="0 0 600 160" preserveAspectRatio="none" fill="none" stroke-width="1.5">
  <path d="M0 110 C 110 70, 200 150, 320 105 S 500 55, 600 95" style="stroke:var(--wave1)"/>
  <path d="M0 125 C 130 95, 230 165, 340 120 S 520 80, 600 112" style="stroke:var(--wave2)"/>
  <path d="M0 140 C 120 120, 250 170, 360 138 S 530 104, 600 130" style="stroke:var(--wave3)"/></svg>`;

// ---------- Toast / modal ----------
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}
function fieldHtml(f, v) {
  const val = v ?? f.default ?? '';
  const req = f.required ? 'required' : '';
  let input;
  if (f.type === 'select') {
    input = `<select name="${f.name}" ${req}>${f.options.map((o) => {
      const [ov, ol] = Array.isArray(o) ? o : [o, o];
      return `<option value="${esc(ov)}" ${String(ov) === String(val) ? 'selected' : ''}>${esc(ol)}</option>`;
    }).join('')}</select>`;
  } else if (f.type === 'textarea') {
    input = `<textarea name="${f.name}" placeholder="${esc(f.placeholder || '')}">${esc(val)}</textarea>`;
  } else if (f.type === 'checkbox') {
    return `<label class="field check"><input type="checkbox" name="${f.name}" ${val ? 'checked' : ''}/> ${esc(f.label)}</label>`;
  } else {
    const step = f.type === 'number' ? `step="${f.step || 'any'}"` : '';
    input = `<input type="${f.type || 'text'}" name="${f.name}" value="${esc(val)}" placeholder="${esc(f.placeholder || '')}" ${step} ${req}/>`;
  }
  return `<label class="field">${esc(f.label)}${input}</label>`;
}
function openForm({ title, fields, values = {}, submitLabel = 'Enregistrer', onSubmit, extra = '' }) {
  const m = $('#modal');
  m.innerHTML = `<div class="modal-card"><h2>${esc(title)}</h2>${extra}<form id="modalForm">${fields.map((f) => fieldHtml(f, values[f.name])).join('')}
    <div class="modal-actions"><button type="button" class="btn ghost" data-act="closeModal">Annuler</button><button class="btn primary">${esc(submitLabel)}</button></div></form></div>`;
  m.classList.add('open');
  $('#modalForm').onsubmit = (e) => {
    e.preventDefault();
    const out = {};
    fields.forEach((f) => {
      const el = e.target.elements[f.name];
      out[f.name] = f.type === 'checkbox' ? el.checked : f.type === 'number' ? num(el.value, NaN) : el.value.trim();
    });
    if (onSubmit(out) !== false) { closeModal(); save(); render(); }
  };
  setTimeout(() => m.querySelector('input,select,textarea')?.focus(), 30);
}
function closeModal() { $('#modal').classList.remove('open'); $('#modal').innerHTML = ''; }
function confirmDo(msg, fn) {
  const m = $('#modal');
  m.innerHTML = `<div class="modal-card"><h2>Confirmer</h2><p>${esc(msg)}</p><div class="modal-actions">
    <button class="btn ghost" data-act="closeModal">Annuler</button><button class="btn primary" id="confirmOk">Confirmer</button></div></div>`;
  m.classList.add('open');
  $('#confirmOk').onclick = () => { fn(); closeModal(); save(); render(); };
}

// ---------- Small components ----------
const bar = (v, color, cls = '') => `<div class="bar ${cls}"><div style="width:${clamp(v, 0, 1) * 100}%;${color ? `background:${color}` : ''}"></div></div>`;
function sparkline(points, color = 'var(--accent)', w = 300, h = 60) {
  if (points.length < 2) return '<div class="muted small">Ajoute des progrès pour voir la courbe d\'évolution.</div>';
  let xs = points.map((p) => parseYmd(p.date).getTime());
  if (new Set(xs).size === 1) xs = points.map((_, i) => i); // même jour : espacement régulier
  const ys = points.map((p) => p.value);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const sx = (x) => (maxX === minX ? w / 2 : ((x - minX) / (maxX - minX)) * (w - 10) + 5);
  const sy = (y) => (maxY === minY ? h / 2 : h - 5 - ((y - minY) / (maxY - minY)) * (h - 10));
  const pts = points.map((p, i) => `${sx(xs[i]).toFixed(1)},${sy(ys[i]).toFixed(1)}`);
  const last = pts[pts.length - 1].split(',');
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="spark">
    <polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    <circle cx="${last[0]}" cy="${last[1]}" r="3.5" fill="${color}"/></svg>`;
}

// ---------- Domain helpers ----------
const todosOf = (d) => S.todos[d] || [];
function dayStats(d) {
  const list = todosOf(d).filter((t) => !t.moved);
  const done = list.filter((t) => t.done).length;
  return { total: list.length, done, ratio: list.length ? done / list.length : 0 };
}
function goalProgress(g) {
  if (g.type === 'milestones') { const t = g.milestones.length; return t ? g.milestones.filter((m) => m.done).length / t : 0; }
  const span = g.target - g.start;
  return span ? clamp((g.current - g.start) / span, 0, 1) : 0;
}
function timeProgress(startDate, deadline) {
  if (!deadline || !startDate) return null;
  const total = daysBetween(startDate, deadline);
  return total > 0 ? clamp(daysBetween(startDate, today()) / total, 0, 1) : 1;
}
function deadlineBadge(deadline, done) {
  if (!deadline) return '';
  if (done) return `<span class="badge ok">✓ Atteint</span>`;
  const left = daysBetween(today(), deadline);
  if (left < 0) return `<span class="badge late">En retard de ${-left} j</span>`;
  if (left === 0) return `<span class="badge med">Aujourd'hui</span>`;
  return `<span class="badge">${left} j restants · ${fmtShort(deadline)}</span>`;
}
function monthTx(mk) { return S.transactions.filter((t) => monthKey(t.date) === mk); }
function sumTx(list, type) { return list.filter((t) => t.type === type).reduce((a, t) => a + t.amount, 0); }
function balanceTotal() { return sumTx(S.transactions, 'income') - sumTx(S.transactions, 'expense'); }
function pomoOn(d) { return S.pomodoro.sessions.filter((s) => s.date === d); }

// =========================================================
// VIEWS
// =========================================================
const views = {};

// ---------- Dashboard ----------
views.dashboard = () => {
  const t = today();
  const st = dayStats(t);
  const h = new Date().getHours();
  const hello = h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  const activeGoals = S.goals.filter((g) => g.status === 'active');
  const openObj = S.objectives.filter((o) => !o.done);
  const mtx = monthTx(monthKey(t));
  const mBal = sumTx(mtx, 'income') - sumTx(mtx, 'expense');
  const pToday = pomoOn(t);
  const target = S.pomodoro.settings.dailyTarget || 1;
  const upcoming = calendarItemsRange(t, addDays(t, 7)).slice(0, 6);
  const todos = [...todosOf(t).filter((x) => !x.moved)].sort((a, b) => a.done - b.done || prioRank(a.prio) - prioRank(b.prio));
  const left = st.total - st.done;
  const weekEnd = periodDeadline('week');
  const dueWeek = openObj.filter((o) => o.deadline && o.deadline <= weekEnd).length;
  const weekObj = S.objectives.filter((o) => o.period === 'week');
  const weekRatio = weekObj.length ? weekObj.filter((o) => o.done).length / weekObj.length : 0;
  const avgGoal = activeGoals.length ? activeGoals.reduce((a, g) => a + goalProgress(g), 0) / activeGoals.length : 0;
  const q = QUOTES[Math.floor(parseYmd(t).getTime() / 86400000) % QUOTES.length];

  const summary = [
    st.total ? (left ? `${left} tâche${left > 1 ? 's' : ''} à faire aujourd'hui` : 'Toutes tes tâches du jour sont faites') : 'Aucune tâche prévue aujourd\'hui',
    dueWeek ? `${dueWeek} objectif${dueWeek > 1 ? 's' : ''} à boucler cette semaine` : null,
    upcoming.filter((u) => u.date === t).length ? `${upcoming.filter((u) => u.date === t).length} événement(s) aujourd'hui` : null,
  ].filter(Boolean).join(' · ');

  // carte de régularité : 18 semaines
  const weeks = 18;
  const startHeat = addDays(t, -((parseYmd(t).getDay() + 6) % 7) - (weeks - 1) * 7);
  const heatDays = Array.from({ length: weeks * 7 }, (_, i) => addDays(startHeat, i));
  const score = (d) => dayStats(d).done + pomoOn(d).length;
  const maxScore = Math.max(4, ...heatDays.map(score));
  const activeDays = heatDays.filter((d) => d <= t && score(d) > 0).length;
  let streak = 0; for (let d = score(t) ? t : addDays(t, -1); score(d) > 0; d = addDays(d, -1)) streak++;

  // ---- récap du mois ----
  const mk = monthKey(t);
  const mDays = []; for (let d = mk + '-01'; d <= t; d = addDays(d, 1)) mDays.push(d);
  const mTasks = mDays.reduce((a, d) => { const s = dayStats(d); return { done: a.done + s.done, total: a.total + s.total }; }, { done: 0, total: 0 });
  const mActive = mDays.filter((d) => score(d) > 0).length;
  const mPomo = S.pomodoro.sessions.filter((s) => monthKey(s.date) === mk);
  const mFocusMin = mPomo.reduce((a, s) => a + s.minutes, 0);
  const moods = mDays.map((d) => +(S.journal[d]?.mood || 0)).filter(Boolean);
  const moodAvg = moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : 0;
  const mInc = sumTx(mtx, 'income'), mExp = sumTx(mtx, 'expense');
  const byCat = {}; mtx.filter((x) => x.type === 'expense').forEach((x) => (byCat[x.category] = (byCat[x.category] || 0) + x.amount));
  const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  const totalBudget = Object.values(S.budgets).reduce((a, b) => a + (b || 0), 0);
  const monthEnd = periodDeadline('month');
  const monthObj = sortObjectives(S.objectives.filter((o) => (o.period === 'month' && (!o.deadline || monthKey(o.deadline) === mk)) || (o.period === 'custom' && o.deadline && monthKey(o.deadline) === mk)));
  const mObjDone = monthObj.filter((o) => o.done).length;
  const daysLeft = daysBetween(t, monthEnd);
  const tile = (lbl, val, sub = '', barV = null, color = null) => `<div class="tile"><div class="lbl">${lbl}</div><div class="tv">${val}</div>${barV !== null ? bar(barV, color) : ''}${sub ? `<div class="small muted">${sub}</div>` : ''}</div>`;

  return `
  <div class="page-head"><div><h1>${hello}${S.settings.name ? ', ' + esc(S.settings.name) : ''}.</h1><p>${summary}.</p></div>
    <div class="row"><button class="btn primary" data-act="startFocus">${I.play} ${P.running ? 'Focus en cours' : 'Lancer un focus'}</button></div></div>
  ${typeof backupBanner === 'function' ? backupBanner() : ''}

  <div class="hero-stats">
    <div class="card stat"><div class="lbl">Tâches du jour</div><div class="val">${st.done}<small> / ${st.total}</small></div>${bar(st.ratio)}</div>
    <div class="card stat"><div class="lbl">Objectifs du mois</div><div class="val">${mObjDone}<small> / ${monthObj.length}</small></div>${bar(monthObj.length ? mObjDone / monthObj.length : 0)}</div>
    <div class="card stat"><div class="lbl">Solde du mois</div><div class="val ${mBal >= 0 ? 'pos' : 'neg'}">${money(mBal)}</div><div class="small muted">${money(mExp)} dépensés</div></div>
    <div class="card stat"><div class="lbl">Série en cours</div><div class="val">${streak}<small> jour${streak > 1 ? 's' : ''}</small></div><div class="small muted">Focus aujourd'hui : ${pToday.length}/${target}</div></div>
  </div>

  <h2 class="sec-title">Mes domaines</h2>
  ${dashboardDomains()}
  <h2 class="sec-title">Tracking global</h2>
  ${dashboardTracking()}

  <div class="grid g2">
    <div class="card">
      <div class="card-head"><h2>To-do du jour</h2><span class="sub">${st.done}/${st.total} · ${pct(st.ratio)}</span><span class="spacer"></span><a class="btn sm ghost" href="#day" data-act="goDay" data-date="${t}">Journée ${I.arrow}</a></div>
      ${bar(st.ratio, null, 'lg')}
      <form class="inline-form" data-form="addTodo" data-date="${t}" style="margin:14px 0 10px">
        <input name="text" placeholder="Ajouter une tâche…  (touche N)" autocomplete="off" required/>
        <select name="prio"><option value="none">Priorité</option><option value="high">Haute</option><option value="med">Moyenne</option><option value="low">Basse</option></select>
        ${domSelect()}
        <button class="btn dark">Ajouter</button></form>
      <div class="list">${todos.length ? todos.slice(0, 10).map((x) => todoItem(x, t, true)).join('') : '<div class="empty">Rien de prévu. Ajoute ta première tâche pour lancer la journée.</div>'}</div>
      ${todos.length > 10 ? `<a class="link small" style="display:block;margin-top:10px" href="#day" data-act="goDay" data-date="${t}">+ ${todos.length - 10} autre(s) dans Ma journée</a>` : ''}
    </div>
    <div class="card">
      <div class="card-head"><h2 style="text-transform:capitalize">Objectifs · ${fmtMonth(mk)}</h2><span class="sub">${mObjDone}/${monthObj.length} · J-${daysLeft}</span><span class="spacer"></span><a class="btn sm ghost" href="#objectives">Tout voir ${I.arrow}</a></div>
      ${bar(monthObj.length ? mObjDone / monthObj.length : 0, 'var(--pos)', 'lg')}
      <form class="inline-form" data-form="addMonthObj" style="margin:14px 0 10px">
        <input name="text" placeholder="Nouvel objectif du mois…" autocomplete="off" required/>
        <button class="btn dark">Ajouter</button></form>
      <div class="list">${monthObj.length ? monthObj.map(objItem).join('') : '<div class="empty">Aucun objectif ce mois-ci. Fixe-toi un cap !</div>'}</div>
    </div>
    ${dashboardToday()}
    <div class="card">
      <div class="card-head"><h2>Les 7 prochains jours</h2><a class="btn sm ghost" href="#calendar">Calendrier ${I.arrow}</a></div>
      <div class="list">${upcoming.length ? upcoming.map((it) => `<div class="item"><span class="dot" style="background:${it.color}"></span>
        <span class="txt">${esc(it.title)}</span><span class="small muted" style="text-transform:capitalize">${it.date === t ? 'Aujourd\'hui' : fmtDow(it.date)}${it.time ? ' · ' + it.time : ''}</span></div>`).join('') : '<div class="empty">Rien à l\'horizon.</div>'}</div>
    </div>

    <div class="card span2">
      <div class="card-head"><h2 style="text-transform:capitalize">Récap · ${fmtMonth(mk)}</h2><span class="sub">du 1er à aujourd'hui · ${mDays.length} jour${mDays.length > 1 ? 's' : ''}</span></div>
      <div class="recap">
        ${tile('Tâches faites', `${mTasks.done}<small> / ${mTasks.total}</small>`, `Taux de réussite ${pct(mTasks.total ? mTasks.done / mTasks.total : 0)}`, mTasks.total ? mTasks.done / mTasks.total : 0)}
        ${tile('Objectifs du mois', `${mObjDone}<small> / ${monthObj.length}</small>`, `${monthObj.length - mObjDone} restant(s) · J-${daysLeft}`, monthObj.length ? mObjDone / monthObj.length : 0, 'var(--pos)')}
        ${tile('Temps de focus', `${Math.floor(mFocusMin / 60)}<small> h </small>${pad(mFocusMin % 60)}`, `${mPomo.length} session(s) pomodoro`)}
        ${tile('Jours actifs', `${mActive}<small> / ${mDays.length}</small>`, `Série actuelle : ${streak} j`, mDays.length ? mActive / mDays.length : 0)}
        ${tile('Revenus', `<span class="pos">${money(mInc)}</span>`, `${mtx.filter((x) => x.type === 'income').length} entrée(s)`)}
        ${tile('Dépenses', `<span class="neg">${money(mExp)}</span>`, totalBudget ? `Budget ${money(totalBudget)} · ${pct(mExp / totalBudget)}` : topCat ? `Top : ${esc(topCat[0])}` : 'Aucune dépense', totalBudget ? mExp / totalBudget : null, mExp > totalBudget ? 'var(--neg)' : null)}
        ${tile('Solde', `<span class="${mBal >= 0 ? 'pos' : 'neg'}">${money(mBal)}</span>`, `Total cumulé : ${money(balanceTotal())}`)}
        ${tile('Humeur moyenne', moods.length ? `${MOODS[Math.round(moodAvg) - 1][1]} <small>${moodAvg.toFixed(1)}/5</small>` : '—', moods.length ? `${moods.length} jour(s) notés` : 'Note ton humeur dans Ma journée')}
      </div>
    </div>

    <div class="card span2">
      <div class="card-head"><h2>Goals long terme</h2><a class="btn sm ghost" href="#goals">Tout voir ${I.arrow}</a></div>
      <div class="goal-grid">${activeGoals.length ? activeGoals.slice(0, 8).map((g) => {
        const tp = timeProgress(g.startDate, g.deadline);
        return `<div style="--goal:${g.color}"><div class="row" style="margin-bottom:8px"><span class="goal-swatch"></span><b>${esc(g.title)}</b>${domBadge(g.domain)}<span class="spacer"></span>
          ${tp !== null ? (goalProgress(g) >= tp ? '<span class="badge ok">Dans les temps</span>' : '<span class="badge late">En retard</span>') : ''}<span class="goal-pct">${pct(goalProgress(g))}</span></div>
        ${bar(goalProgress(g), g.color)}</div>`; }).join('') : '<div class="empty">Aucun goal pour l\'instant. <a class="link" href="#goals">Fixe ton premier cap</a></div>'}</div>
    </div>
    <div class="card span2">
      <div class="card-head"><h2>Régularité</h2><span class="sub">Tâches faites + sessions focus, sur ${weeks} semaines</span></div>
      <div class="row" style="align-items:flex-start;gap:28px">
        <div class="heat">${heatDays.map((d) => { const s = d > t ? -1 : score(d);
          return `<span title="${fmtShort(d)} : ${Math.max(0, s)}" style="${s > 0 ? `background:color-mix(in srgb, var(--ring-work) ${25 + Math.round((s / maxScore) * 75)}%, var(--track))` : s < 0 ? 'opacity:.35' : ''}"></span>`; }).join('')}</div>
        <div class="list" style="gap:10px;min-width:180px">
          <div class="stat"><div class="lbl">Jours actifs</div><div class="val" style="font-size:24px;margin:2px 0">${activeDays}</div></div>
          <div class="stat"><div class="lbl">Total focus</div><div class="val" style="font-size:24px;margin:2px 0">${Math.round(S.pomodoro.sessions.reduce((a, x) => a + x.minutes, 0) / 60)} h</div></div>
        </div>
      </div>
    </div>
  </div>

  <section class="focus-card section-gap">
    ${WAVES}
    <div><div class="eyebrow" style="color:var(--sidebar-muted)">Pensée du jour</div><p class="quote">${esc(q)}</p></div>
    <div class="score">
      ${scoreRing(st.ratio, st.total ? `${st.done}/${st.total}` : '—', 'Tâches', 'var(--ring-work)')}
      ${scoreRing(pToday.length / target, `${pToday.length}/${target}`, 'Focus', 'var(--ring-long)')}
      ${scoreRing(avgGoal, pct(avgGoal), 'Goals', 'var(--ring-short)')}
    </div>
  </section>`;
};

function scoreRing(v, label, name, color) {
  const r = 42, c = 2 * Math.PI * r;
  return `<div class="score-ring"><svg viewBox="0 0 96 96"><circle class="bg" cx="48" cy="48" r="${r}"/>
    <circle class="fg" cx="48" cy="48" r="${r}" stroke="${color}" style="stroke:${color}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - clamp(v, 0, 1))}"/></svg>
    <div class="v">${label}<small>${name}</small></div></div>`;
}

// ---------- Day ----------
function todoItem(x, d, compact = false) {
  return `<div class="item prio-${x.prio || 'none'} ${x.done ? 'done' : ''} ${x.moved ? 'moved' : ''}">
    <input type="checkbox" data-change="toggleTodo" data-date="${d}" data-id="${x.id}" ${x.done ? 'checked' : ''} ${x.moved ? 'disabled' : ''}/>
    <span class="txt">${esc(x.text)}${x.moved ? ` <span class="small muted">→ reportée au ${fmtShort(x.moved)}</span>` : ''}</span>
    ${domBadge(x.domain)}
    ${x.prio && x.prio !== 'none' ? `<span class="badge ${x.prio}">${PRIO[x.prio]}</span>` : ''}
    ${compact || x.moved ? '' : `<span class="actions">
      <button class="icon-btn" title="Modifier" data-act="editTodo" data-date="${d}" data-id="${x.id}">${I.edit}</button>
      ${x.done ? '' : `<button class="icon-btn" title="Reporter à demain" data-act="moveTodo" data-date="${d}" data-id="${x.id}">${I.arrow}</button>`}
      <button class="icon-btn" title="Supprimer" data-act="delTodo" data-date="${d}" data-id="${x.id}">${I.trash}</button></span>`}
  </div>`;
}

views.day = () => {
  const d = ui.day;
  const list = [...todosOf(d)].sort((a, b) => (a.moved ? 1 : 0) - (b.moved ? 1 : 0) || a.done - b.done || prioRank(a.prio) - prioRank(b.prio));
  const st = dayStats(d);
  const j = S.journal[d] || {};
  const prev = addDays(d, -1);
  const prevUndone = todosOf(prev).filter((t) => !t.done && !t.moved);
  const history = [];
  for (let i = 1; i <= 30; i++) {
    const hd = addDays(today(), -i + 1);
    const s = dayStats(hd);
    if (s.total || S.journal[hd]) history.push([hd, s]);
  }
  const events = S.events.filter((e) => e.date === d);

  return `
  ${wsHead('day', `<span style="text-transform:capitalize">${fmtDate(d)}</span>${d === today() ? ' · aujourd\'hui' : ''} — tes tâches, ton humeur et ton bilan.`, `
      <button class="btn" data-act="dayShift" data-n="-1">←</button>
      <input type="date" value="${d}" data-change="dayPick"/>
      <button class="btn" data-act="dayShift" data-n="1">→</button>
      <button class="btn" data-act="dayToday">Aujourd'hui</button>`)}
  <div class="grid g3">
    <div class="card span2">
      <div class="card-head"><h2>To-do list</h2><span class="muted small">${st.done}/${st.total} faites · ${pct(st.ratio)}</span></div>
      ${bar(st.ratio, null, 'lg')}
      <form class="inline-form" data-form="addTodo" data-date="${d}" style="margin:16px 0 12px">
        <input name="text" placeholder="Nouvelle tâche…" autocomplete="off" required/>
        <select name="prio"><option value="none">Priorité</option><option value="high">Haute</option><option value="med">Moyenne</option><option value="low">Basse</option></select>
        ${domSelect()}
        <button class="btn primary">Ajouter</button>
      </form>
      ${prevUndone.length ? `<div class="item warn"><span class="txt">${prevUndone.length} tâche(s) non terminée(s) la veille</span>
        <button class="btn sm" data-act="carryOver" data-date="${d}">Les reprendre ici</button></div>` : ''}
      <div class="list">${list.length ? list.map((x) => todoItem(x, d)).join('') : '<div class="empty">Aucune tâche pour ce jour.</div>'}</div>
      ${events.length ? `<h3 style="margin:18px 0 8px">Événements</h3><div class="list">${events.map((e) => `<div class="item"><span class="dot" style="background:${e.color}"></span><span class="txt">${esc(e.title)}</span><span class="small muted">${e.time || ''}</span></div>`).join('')}</div>` : ''}
    </div>
    <div class="grid" style="align-content:start">
      <div class="card">
        <div class="card-head"><h2>Journal</h2><span class="small muted" id="jSaved"></span></div>
        <div class="field" style="margin-bottom:12px">Humeur
          <div class="moods">${MOODS.map(([v, e]) => `<button class="${j.mood === v ? 'active' : ''}" data-act="setMood" data-v="${v}">${e}</button>`).join('')}</div></div>
        <label class="field" style="margin-bottom:12px">Victoire du jour<input data-input="journal" data-k="win" value="${esc(j.win || '')}" placeholder="Ce dont je suis fier…"/></label>
        <label class="field">Notes / bilan<textarea data-input="journal" data-k="note" rows="7" placeholder="Comment s'est passée ta journée ?">${esc(j.note || '')}</textarea></label>
      </div>
      <div class="card">
        <div class="card-head"><h2>Historique</h2><span class="small muted">30 jours</span></div>
        ${history.length ? history.map(([hd, s]) => `<div class="history-row" data-act="goDay" data-date="${hd}">
          <span class="d">${fmtDow(hd)}</span>${bar(s.ratio, s.ratio === 1 ? 'var(--pos)' : null)}<span class="p">${s.done}/${s.total} ${S.journal[hd]?.mood ? MOODS[S.journal[hd].mood - 1][1] : ''}</span></div>`).join('') : '<div class="empty">L\'historique apparaîtra ici.</div>'}
      </div>
    </div>
  </div>`;
};
const prioRank = (p) => ({ high: 0, med: 1, low: 2 }[p] ?? 3);

// ---------- Goals ----------
function goalCard(g) {
  const p = goalProgress(g);
  const tp = timeProgress(g.startDate, g.deadline);
  let pace = '';
  if (tp !== null && g.status === 'active') pace = p >= tp ? '<span class="badge ok">Dans les temps</span>' : `<span class="badge late">En retard (${pct(tp)} du temps écoulé)</span>`;
  const hist = [...(g.history || [])].sort((a, b) => a.date.localeCompare(b.date));
  return `<div class="card goal-card" style="--goal:${g.color}">
    <div class="card-head" style="margin:0"><div><h2>${esc(g.title)}</h2><div class="goal-meta" style="margin-top:6px">
      ${domBadge(g.domain)}${g.category ? `<span class="badge">${esc(g.category)}</span>` : ''}${deadlineBadge(g.deadline, g.status === 'done')}${pace}
      ${g.status === 'archived' ? '<span class="badge">Archivé</span>' : ''}</div></div>
      <div class="row" style="gap:2px">
        <button class="icon-btn" title="Modifier" data-act="editGoal" data-id="${g.id}">${I.edit}</button>
        ${g.status === 'active' ? `<button class="icon-btn" title="Marquer atteint" data-act="goalStatus" data-s="done" data-id="${g.id}">${I.trophy}</button>
          <button class="icon-btn" title="Archiver" data-act="goalStatus" data-s="archived" data-id="${g.id}">${I.archive}</button>`
          : `<button class="icon-btn" title="Réactiver" data-act="goalStatus" data-s="active" data-id="${g.id}">${I.undo}</button>`}
        <button class="icon-btn" title="Supprimer" data-act="delGoal" data-id="${g.id}">${I.trash}</button></div></div>
    ${g.why ? `<p class="why">« ${esc(g.why)} »</p>` : ''}
    ${g.type === 'numeric' ? `<div class="row"><span class="goal-num">${g.current}</span><span class="muted">/ ${g.target} ${esc(g.unit || '')}</span><span class="spacer"></span><b>${pct(p)}</b></div>` : `<div class="row"><span class="goal-num">${g.milestones.filter((m) => m.done).length}</span><span class="muted">/ ${g.milestones.length} étapes</span><span class="spacer"></span><b>${pct(p)}</b></div>`}
    ${bar(p, g.color, 'lg')}
    ${tp !== null ? `<div class="small muted">Temps écoulé : ${pct(tp)} · du ${fmtShort(g.startDate)} au ${fmtShort(g.deadline)}</div>` : ''}
    ${g.type === 'numeric' ? `${sparkline(hist, g.color)}
      ${g.status === 'active' ? `<button class="btn dark" data-act="logGoal" data-id="${g.id}">+ Enregistrer un progrès</button>` : ''}
      <details><summary>Historique (${hist.length})</summary><div class="list">${hist.slice().reverse().map((h, i) => `<div class="item"><span class="meta-date">${fmtShort(h.date)}</span>
        <span class="txt"><b>${h.value}</b> ${esc(g.unit || '')} ${h.note ? `<span class="muted">· ${esc(h.note)}</span>` : ''}</span>
        <span class="actions"><button class="icon-btn" data-act="delGoalLog" data-id="${g.id}" data-i="${hist.length - 1 - i}">${I.trash}</button></span></div>`).join('')}</div></details>`
    : `<div class="list">${g.milestones.map((m) => `<div class="item ${m.done ? 'done' : ''}">
        <input type="checkbox" data-change="toggleMilestone" data-id="${g.id}" data-mid="${m.id}" ${m.done ? 'checked' : ''}/>
        <span class="txt">${esc(m.text)}${m.doneAt ? ` <span class="small muted">· ${fmtShort(m.doneAt)}</span>` : ''}</span>
        <span class="actions"><button class="icon-btn" data-act="delMilestone" data-id="${g.id}" data-mid="${m.id}">${I.trash}</button></span></div>`).join('')}</div>
      <form class="inline-form" data-form="addMilestone" data-id="${g.id}"><input name="text" placeholder="Nouvelle étape…" required autocomplete="off"/><button class="btn">+</button></form>`}
    ${linkedObjectives(g.id)}
  </div>`;
}
function linkedObjectives(gid) {
  const objs = S.objectives.filter((o) => o.goalId === gid);
  if (!objs.length) return '';
  return `<details><summary>Objectifs liés (${objs.filter((o) => o.done).length}/${objs.length})</summary><div class="list">${objs.map(objItem).join('')}</div></details>`;
}
function goSwitch(cur) {
  return `<div class="row mb"><div class="tabs"><a href="#goals" class="${cur === 'goals' ? 'active' : ''}">Goals long terme</a><a href="#objectives" class="${cur === 'objectives' ? 'active' : ''}">Objectifs</a></div>
    <span class="spacer"></span><div class="tabs">${[['all', 'Tous les domaines'], ...DOMAIN_LIST].map(([k, l]) => `<button class="${ui.goalDomain === k ? 'active' : ''}" data-act="goalDomain" data-k="${k}">${l}</button>`).join('')}</div></div>`;
}
views.goals = () => {
  const list = S.goals.filter((g) => (ui.goalFilter === 'all' || g.status === ui.goalFilter) && (ui.goalDomain === 'all' || (g.domain || 'perso') === ui.goalDomain));
  return `
  <div class="page-head"><div><h1>Goals long terme</h1><p>Suis tes grands objectifs sur des mois ou des années.</p></div>
    <div class="row"><div class="tabs">${[['active', 'Actifs'], ['done', 'Atteints'], ['archived', 'Archivés'], ['all', 'Tous']].map(([k, l]) =>
      `<button class="${ui.goalFilter === k ? 'active' : ''}" data-act="goalFilter" data-k="${k}">${l}</button>`).join('')}</div>
    <button class="btn primary" data-act="newGoal">+ Nouveau goal</button></div></div>
  ${goSwitch('goals')}
  <div class="grid g2">${list.length ? list.map(goalCard).join('') : `<div class="card empty span2">Aucun goal ici. Exemples : « Courir un marathon », « Économiser 10 000 € », « Lire 30 livres en 2027 ».</div>`}</div>`;
};
function goalForm(g, preset = {}) {
  const isNew = !g;
  g = g || { type: 'numeric', start: 0, color: COLORS[S.goals.length % COLORS.length], startDate: today(), status: 'active', domain: 'perso', ...preset };
  openForm({
    title: isNew ? 'Nouveau goal' : 'Modifier le goal',
    values: g,
    fields: [
      { name: 'title', label: 'Titre', required: true, placeholder: 'Ex : Économiser 10 000 €' },
      { name: 'domain', label: 'Domaine', type: 'select', options: DOMAIN_LIST },
      { name: 'category', label: 'Catégorie', placeholder: 'Santé, Finance, Carrière…' },
      { name: 'why', label: 'Pourquoi ? (ta motivation)', type: 'textarea' },
      { name: 'type', label: 'Type de suivi', type: 'select', options: [['numeric', 'Valeur chiffrée (kg, €, km, livres…)'], ['milestones', 'Étapes à cocher']] },
      { name: 'start', label: 'Valeur de départ (si chiffré)', type: 'number' },
      { name: 'target', label: 'Valeur cible (si chiffré)', type: 'number' },
      { name: 'unit', label: 'Unité (si chiffré)', placeholder: '€, kg, km…' },
      { name: 'startDate', label: 'Date de début', type: 'date' },
      { name: 'deadline', label: 'Date limite', type: 'date' },
      { name: 'color', label: 'Couleur', type: 'color' },
    ],
    onSubmit: (v) => {
      if (isNew) {
        const ng = { id: uid(), status: 'active', milestones: [], history: [], createdAt: today(), ...v };
        ng.start = isNaN(v.start) ? 0 : v.start; ng.target = isNaN(v.target) ? 100 : v.target; ng.current = ng.start;
        if (ng.type === 'numeric') ng.history.push({ date: ng.startDate || today(), value: ng.start, note: 'Départ' });
        S.goals.unshift(ng); toast('Goal créé 🎯');
      } else {
        const ref = S.goals.find((x) => x.id === g.id);
        Object.assign(ref, v);
        ref.start = isNaN(v.start) ? 0 : v.start; ref.target = isNaN(v.target) ? 100 : v.target;
        if (ref.current == null) ref.current = ref.start;
      }
    },
  });
}

// ---------- Objectives ----------
function sortObjectives(list) {
  return [...list].sort((a, b) => a.done - b.done || (a.deadline || '9999').localeCompare(b.deadline || '9999') || prioRank(a.prio) - prioRank(b.prio));
}
function objItem(o) {
  const g = S.goals.find((x) => x.id === o.goalId);
  return `<div class="item ${o.done ? 'done' : ''}">
    <input type="checkbox" data-change="toggleObj" data-id="${o.id}" ${o.done ? 'checked' : ''}/>
    <span class="txt">${esc(o.title)}${o.note ? `<div class="small muted">${esc(o.note)}</div>` : ''}</span>
    ${domBadge(o.domain)}
    ${g ? `<span class="badge" style="border-color:${g.color}">🎯 ${esc(g.title)}</span>` : ''}
    ${o.prio && o.prio !== 'none' ? `<span class="badge ${o.prio}">${PRIO[o.prio]}</span>` : ''}
    ${deadlineBadge(o.deadline, o.done)}
    <span class="actions"><button class="icon-btn" data-act="editObj" data-id="${o.id}">${I.edit}</button><button class="icon-btn" data-act="delObj" data-id="${o.id}">${I.trash}</button></span>
  </div>`;
}
function periodDeadline(p) {
  const d = new Date();
  if (p === 'week') { d.setDate(d.getDate() + ((7 - d.getDay()) % 7)); }
  else if (p === 'month') { d.setMonth(d.getMonth() + 1, 0); }
  else if (p === 'quarter') { d.setMonth(Math.floor(d.getMonth() / 3) * 3 + 3, 0); }
  else if (p === 'year') { d.setMonth(12, 0); }
  else return '';
  return ymd(d);
}
views.objectives = () => {
  const filt = S.objectives.filter((o) => (ui.objFilter === 'all' || (ui.objFilter === 'open' ? !o.done : o.done)) && (ui.goalDomain === 'all' || (o.domain || 'perso') === ui.goalDomain));
  const groups = Object.keys(PERIODS).map((p) => [p, sortObjectives(filt.filter((o) => (o.period || 'custom') === p))]).filter(([, l]) => l.length);
  const total = S.objectives.length, done = S.objectives.filter((o) => o.done).length;
  return `
  <div class="page-head"><div><h1>Mes objectifs</h1><p>Fixe tes objectifs par semaine, mois, trimestre ou année — et relie-les à tes goals.</p></div>
    <div class="row"><div class="tabs">${[['open', 'En cours'], ['done', 'Atteints'], ['all', 'Tous']].map(([k, l]) =>
      `<button class="${ui.objFilter === k ? 'active' : ''}" data-act="objFilter" data-k="${k}">${l}</button>`).join('')}</div>
    <button class="btn primary" data-act="newObj">+ Nouvel objectif</button></div></div>
  ${goSwitch('objectives')}
  <div class="grid g4" style="margin-bottom:18px">
    ${Object.entries(PERIODS).slice(0, 4).map(([p, l]) => { const all = S.objectives.filter((o) => o.period === p); const d = all.filter((o) => o.done).length;
      return `<div class="card stat"><div class="lbl">${l}</div><div class="val">${d}/${all.length}</div>${bar(all.length ? d / all.length : 0)}</div>`; }).join('')}
  </div>
  ${groups.length ? `<div class="grid">${groups.map(([p, l]) => `<div class="card"><div class="card-head"><h2>${PERIODS[p]}</h2><span class="muted small">${l.length}</span></div>
    <div class="list">${l.map(objItem).join('')}</div></div>`).join('')}</div>`
    : `<div class="card empty">${total ? `Rien dans ce filtre (${done}/${total} objectifs atteints au total).` : 'Aucun objectif pour l\'instant. Clique sur « Nouvel objectif ».'}</div>`}`;
};
function objForm(o, preset = {}) {
  const isNew = !o;
  o = o || { period: 'month', prio: 'med', deadline: periodDeadline('month'), domain: 'perso', ...preset };
  openForm({
    title: isNew ? 'Nouvel objectif' : 'Modifier l\'objectif',
    values: o,
    fields: [
      { name: 'title', label: 'Objectif', required: true, placeholder: 'Ex : Aller 3 fois à la salle par semaine' },
      { name: 'domain', label: 'Domaine', type: 'select', options: DOMAIN_LIST },
      { name: 'period', label: 'Période', type: 'select', options: Object.entries(PERIODS) },
      { name: 'deadline', label: 'Échéance (laisser vide = fin de période)', type: 'date' },
      { name: 'prio', label: 'Priorité', type: 'select', options: [['high', 'Haute'], ['med', 'Moyenne'], ['low', 'Basse'], ['none', 'Aucune']] },
      { name: 'goalId', label: 'Lié au goal', type: 'select', options: [['', '— Aucun —'], ...S.goals.filter((g) => g.status === 'active' || g.id === o.goalId).map((g) => [g.id, g.title])] },
      { name: 'note', label: 'Note', type: 'textarea' },
    ],
    onSubmit: (v) => {
      if (!v.deadline) v.deadline = periodDeadline(v.period);
      if (isNew) { S.objectives.push({ id: uid(), done: false, createdAt: today(), ...v }); toast('Objectif ajouté 🚩'); }
      else Object.assign(S.objectives.find((x) => x.id === o.id), v);
    },
  });
}

// ---------- Wallet ----------
views.wallet = () => {
  const mk = ui.walletMonth;
  const tx = monthTx(mk).sort((a, b) => b.date.localeCompare(a.date));
  const inc = sumTx(tx, 'income'), exp = sumTx(tx, 'expense');
  const byCat = {};
  tx.filter((t) => t.type === 'expense').forEach((t) => (byCat[t.category] = (byCat[t.category] || 0) + t.amount));
  const cats = [...new Set([...Object.keys(S.budgets).filter((c) => S.budgets[c] > 0), ...Object.keys(byCat)])]
    .sort((a, b) => (byCat[b] || 0) - (byCat[a] || 0));
  const totalBudget = Object.values(S.budgets).reduce((a, b) => a + (b || 0), 0);
  // 6 derniers mois
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(mk, i - 5));
  const mData = months.map((m) => { const l = monthTx(m); return [m, sumTx(l, 'income'), sumTx(l, 'expense')]; });
  const maxM = Math.max(1, ...mData.flatMap((x) => [x[1], x[2]]));

  return `
  <div class="page-head"><div><h1>Portefeuille</h1><p>Suis tes revenus, dépenses et budgets.</p></div>
    <div class="row"><button class="btn" data-act="walletShift" data-n="-1">←</button>
    <b class="month-label" style="min-width:150px;text-align:center;text-transform:capitalize">${fmtMonth(mk)}</b>
    <button class="btn" data-act="walletShift" data-n="1">→</button>
    <button class="btn" data-act="editBudgets">Budgets</button></div></div>
  <div class="grid g4" style="margin-bottom:18px">
    <div class="card stat"><div class="lbl">Revenus</div><div class="val pos">${money(inc)}</div></div>
    <div class="card stat"><div class="lbl">Dépenses</div><div class="val neg">${money(exp)}</div>${totalBudget ? `<div class="small muted">Budget : ${money(totalBudget)}</div>${bar(exp / totalBudget, exp > totalBudget ? 'var(--neg)' : null)}` : ''}</div>
    <div class="card stat"><div class="lbl">Solde du mois</div><div class="val ${inc - exp >= 0 ? 'pos' : 'neg'}">${money(inc - exp)}</div></div>
    <div class="card stat"><div class="lbl">Solde total</div><div class="val ${balanceTotal() >= 0 ? 'pos' : 'neg'}">${money(balanceTotal())}</div></div>
  </div>
  <div class="grid g2">
    <div class="card">
      <div class="card-head"><h2>Nouvelle transaction</h2></div>
      <form data-form="addTx" class="form-grid">
        <label>Type<select name="type" data-change="txType"><option value="expense">Dépense</option><option value="income">Revenu</option></select></label>
        <label>Montant (${esc(S.settings.currency)})<input name="amount" type="number" step="0.01" min="0" required placeholder="0,00"/></label>
        <label>Catégorie<select name="category" id="txCat">${S.categories.expense.map((c) => `<option>${esc(c)}</option>`).join('')}</select></label>
        <label>Date<input name="date" type="date" value="${mk === monthKey(today()) ? today() : mk + '-01'}" required/></label>
        <label style="grid-column:1/-1">Description<input name="note" placeholder="Courses, loyer, resto…"/></label>
        <button class="btn primary" style="grid-column:1/-1">Ajouter</button>
      </form>
    </div>
    <div class="card">
      <div class="card-head"><h2>Dépenses par catégorie</h2></div>
      ${cats.length ? cats.map((c) => { const s = byCat[c] || 0, b = S.budgets[c]; const over = b && s > b;
        return `<div class="cat-row"><span>${esc(c)}</span>${bar(b ? s / b : exp ? s / exp : 0, over ? 'var(--neg)' : null)}
        <span class="amt ${over ? 'neg' : ''}">${money(s)}${b ? `<span class="muted"> / ${money(b)}</span>` : ''}</span></div>`; }).join('')
        : '<div class="empty">Aucune dépense ce mois-ci.</div>'}
    </div>
    <div class="card">
      <div class="card-head"><h2>Transactions</h2><span class="muted small">${tx.length}</span></div>
      <div class="list" style="max-height:420px;overflow:auto">${tx.length ? tx.map((t) => `<div class="item">
        <span class="meta-date">${fmtShort(t.date)}</span>
        <span class="txt">${esc(t.note || t.category)} <span class="badge">${esc(t.category)}</span></span>
        <span class="tx-amt ${t.type === 'income' ? 'pos' : 'neg'}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</span>
        <span class="actions"><button class="icon-btn" data-act="editTx" data-id="${t.id}">${I.edit}</button><button class="icon-btn" data-act="delTx" data-id="${t.id}">${I.trash}</button></span>
      </div>`).join('') : '<div class="empty">Aucune transaction.</div>'}</div>
    </div>
    <div class="card">
      <div class="card-head"><h2>6 derniers mois</h2><span class="sub"><span class="pos">●</span> revenus &nbsp; <span class="neg">●</span> dépenses</span></div>
      <div class="bars">${mData.map(([m, i, e]) => `<div class="b" title="${fmtMonth(m)} : +${money(i)} / −${money(e)}">
        <div class="pair">
          <div style="flex:1;height:${(i / maxM) * 100}%;background:var(--pos)"></div>
          <div style="flex:1;height:${(e / maxM) * 100}%;background:var(--neg)"></div></div>
        <span>${new Date(m + '-01T00:00').toLocaleDateString('fr-FR', { month: 'short' })}</span></div>`).join('')}</div>
    </div>
  </div>`;
};
function txForm(t) {
  openForm({
    title: 'Modifier la transaction', values: t,
    fields: [
      { name: 'type', label: 'Type', type: 'select', options: [['expense', 'Dépense'], ['income', 'Revenu']] },
      { name: 'amount', label: 'Montant', type: 'number', required: true },
      { name: 'category', label: 'Catégorie', type: 'select', options: [...new Set([...S.categories.expense, ...S.categories.income, t.category])] },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'note', label: 'Description' },
    ],
    onSubmit: (v) => { if (isNaN(v.amount) || v.amount <= 0) return toast('Montant invalide'), false; Object.assign(t, v); },
  });
}

// ---------- Calendar ----------
function calendarItemsRange(from, to) {
  const items = [];
  const inR = (d) => d && d >= from && d <= to;
  S.events.forEach((e) => inR(e.date) && items.push({ date: e.date, time: e.time, title: e.title, color: e.color || '#0f66ae', kind: 'event', id: e.id }));
  S.goals.forEach((g) => g.status === 'active' && inR(g.deadline) && items.push({ date: g.deadline, title: '🎯 ' + g.title, color: g.color, kind: 'goal' }));
  S.objectives.forEach((o) => !o.done && inR(o.deadline) && items.push({ date: o.deadline, title: '🚩 ' + o.title, color: '#b7791f', kind: 'obj' }));
  if (typeof domainCalendarItems === 'function') items.push(...domainCalendarItems(from, to));
  return items.sort((a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99')));
}
views.calendar = () => {
  const mk = ui.calMonth;
  const first = parseYmd(mk + '-01');
  const startOffset = (first.getDay() + 6) % 7; // lundi = 0
  const gridStart = addDays(mk + '-01', -startOffset);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const items = calendarItemsRange(cells[0], cells[41]);
  const byDay = {};
  items.forEach((it) => (byDay[it.date] = byDay[it.date] || []).push(it));
  const t = today();
  const sel = ui.calSel;
  const selItems = byDay[sel] || calendarItemsRange(sel, sel);
  const selTodos = todosOf(sel).filter((x) => !x.moved);
  const selTx = S.transactions.filter((x) => x.date === sel);
  const selPomo = pomoOn(sel);

  return `
  ${wsHead('calendar', 'Événements, échéances, tâches, dépenses et sessions — tout au même endroit.', `<button class="btn" data-act="calShift" data-n="-1">←</button>
    <b class="month-label" style="min-width:150px;text-align:center;text-transform:capitalize">${fmtMonth(mk)}</b>
    <button class="btn" data-act="calShift" data-n="1">→</button><button class="btn" data-act="calToday">Aujourd'hui</button>`)}
  <div class="cal-wrap">
    <div class="card"><div class="cal">
      ${['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((d) => `<div class="dow">${d}</div>`).join('')}
      ${cells.map((d) => { const its = byDay[d] || []; const st = dayStats(d); const ex = S.transactions.filter((x) => x.date === d && x.type === 'expense').reduce((a, x) => a + x.amount, 0); const pc = pomoOn(d).length;
        return `<div class="cell ${monthKey(d) !== mk ? 'other' : ''} ${d === t ? 'today' : ''} ${d === sel ? 'sel' : ''} ${[0, 6].includes(parseYmd(d).getDay()) ? 'weekend' : ''}" data-act="calSel" data-date="${d}">
          <span class="num">${parseYmd(d).getDate()}</span>
          ${its.slice(0, 3).map((it) => `<span class="chip" style="background:${it.color}33;border-left:3px solid ${it.color}">${it.time ? it.time + ' ' : ''}${esc(it.title)}</span>`).join('')}
          ${its.length > 3 ? `<span class="small muted">+${its.length - 3}</span>` : ''}
          <div class="meta">${st.total ? `<span class="${st.done === st.total ? 'done-all' : ''}">✓ ${st.done}/${st.total}</span>` : ''}${ex ? `<span>−${Math.round(ex)} ${esc(S.settings.currency)}</span>` : ''}${pc ? `<span>🍅${pc}</span>` : ''}</div>
        </div>`; }).join('')}
    </div></div>
    <div class="card" style="align-self:start">
      <div class="card-head"><h2 style="text-transform:capitalize">${fmtDow(sel)}</h2><a class="btn sm" href="#day" data-act="goDay" data-date="${sel}">Journée →</a></div>
      <form data-form="addEvent" data-date="${sel}" class="list" style="margin-bottom:16px">
        <input name="title" placeholder="Nouvel événement…" required autocomplete="off"/>
        <div class="row" style="flex-wrap:nowrap"><input name="time" type="time" style="flex:1"/><input name="color" type="color" value="#0f66ae"/><button class="btn primary">Ajouter</button></div>
      </form>
      <h3 style="margin-bottom:8px">Agenda</h3>
      <div class="list" style="margin-bottom:14px">${selItems.length ? selItems.map((it) => `<div class="item"><span class="dot" style="background:${it.color}"></span>
        <span class="txt">${esc(it.title)}</span><span class="small muted">${it.time || ''}</span>
        ${it.kind === 'event' ? `<span class="actions"><button class="icon-btn" data-act="editEvent" data-id="${it.id}">${I.edit}</button><button class="icon-btn" data-act="delEvent" data-id="${it.id}">${I.trash}</button></span>` : ''}</div>`).join('') : '<div class="muted small">Rien de prévu.</div>'}</div>
      <h3 style="margin-bottom:8px">Tâches ${selTodos.length ? `(${selTodos.filter((x) => x.done).length}/${selTodos.length})` : ''}</h3>
      <div class="list" style="margin-bottom:14px">${selTodos.length ? selTodos.map((x) => todoItem(x, sel, true)).join('') : '<div class="muted small">Aucune tâche.</div>'}</div>
      ${selTx.length ? `<h3 style="margin-bottom:8px">Transactions</h3><div class="list" style="margin-bottom:14px">${selTx.map((x) => `<div class="item"><span class="txt">${esc(x.note || x.category)}</span>
        <span class="tx-amt ${x.type === 'income' ? 'pos' : 'neg'}">${x.type === 'income' ? '+' : '−'}${money(x.amount)}</span></div>`).join('')}</div>` : ''}
      ${selPomo.length ? `<div class="muted small">🍅 ${selPomo.length} pomodoro(s) · ${selPomo.reduce((a, s) => a + s.minutes, 0)} min de focus</div>` : ''}
    </div>
  </div>`;
};

// ---------- Pomodoro ----------
const P = { mode: 'work', remaining: null, running: false, endAt: 0, cycle: 0, label: '', domain: 'perso', iv: null };
const isFocusView = () => ui.view === 'pomodoro' || ui.view === 'workspace';
const MODE_LABEL = { work: 'Focus', short: 'Pause courte', long: 'Pause longue' };
const R = 110, CIRC = 2 * Math.PI * R;
const modeSecs = (m) => Math.round(S.pomodoro.settings[m] * 60);
const fmtTimer = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

function pStart() {
  if (P.running) return;
  if (P.remaining == null || P.remaining <= 0) P.remaining = modeSecs(P.mode);
  P.endAt = Date.now() + P.remaining * 1000;
  P.running = true;
  clearInterval(P.iv); P.iv = setInterval(pTick, 250);
  if (S.pomodoro.settings.notify && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  pUpdate();
}
function pPause() {
  if (!P.running) return;
  P.remaining = Math.max(0, Math.round((P.endAt - Date.now()) / 1000));
  P.running = false; clearInterval(P.iv); pUpdate();
}
function pReset() { P.running = false; clearInterval(P.iv); P.remaining = modeSecs(P.mode); pUpdate(); }
function pSetMode(m) { P.running = false; clearInterval(P.iv); P.mode = m; P.remaining = modeSecs(m); isFocusView() ? render() : pUpdate(); }
function pTick() {
  P.remaining = Math.max(0, Math.ceil((P.endAt - Date.now()) / 1000));
  if (P.remaining <= 0) return pComplete(true);
  pUpdate();
}
function pComplete(log) {
  clearInterval(P.iv); P.running = false;
  const s = S.pomodoro.settings;
  let next;
  if (P.mode === 'work') {
    if (log) { S.pomodoro.sessions.push({ id: uid(), date: today(), at: new Date().toISOString(), minutes: s.work, label: P.label, domain: P.domain }); save(); }
    P.cycle++;
    next = P.cycle % s.every === 0 ? 'long' : 'short';
  } else next = 'work';
  if (log) {
    if (s.sound) beep();
    const msg = P.mode === 'work' ? 'Session terminée ! Prends une pause ☕' : 'Pause terminée, on s\'y remet 💪';
    toast(msg);
    if (s.notify && 'Notification' in window && Notification.permission === 'granted') new Notification('Système — Pomodoro', { body: msg });
  }
  P.mode = next; P.remaining = modeSecs(next);
  if (s.autoStart && log) pStart();
  if (isFocusView() || ui.view === 'dashboard') render(); else pUpdate();
}
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach((t) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.28);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.3);
    });
  } catch (e) { /* audio indisponible */ }
}
function pUpdate() {
  const rem = P.remaining ?? modeSecs(P.mode);
  const total = modeSecs(P.mode) || 1;
  const tEl = $('#pomoTime'); if (tEl) tEl.firstChild.textContent = fmtTimer(rem);
  const ring = $('#pomoRing'); if (ring) ring.style.strokeDashoffset = CIRC * (1 - rem / total);
  const btn = $('#pomoStart'); if (btn) btn.textContent = P.running ? '⏸ Pause' : '▶ Démarrer';
  const mini = $('#miniTimer');
  const active = P.running || (P.remaining != null && P.remaining !== modeSecs(P.mode));
  mini.classList.toggle('hidden', !active);
  mini.innerHTML = `${P.running ? '<span class="pulse"></span>' : '⏸'}<div>${fmtTimer(rem)}<small>${MODE_LABEL[P.mode]}${P.label ? ' · ' + esc(P.label) : ''}</small></div>`;
  document.title = P.running ? `${fmtTimer(rem)} · ${MODE_LABEL[P.mode]} — Système` : 'Système';
}
views.pomodoro = () => {
  const s = S.pomodoro.settings;
  const rem = P.remaining ?? modeSecs(P.mode);
  const t = today();
  const todayS = pomoOn(t);
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const counts = days.map((d) => pomoOn(d).length);
  const maxC = Math.max(1, ...counts);
  const totalMin = S.pomodoro.sessions.reduce((a, x) => a + x.minutes, 0);
  // streak
  let streak = 0; for (let d = t; pomoOn(d).length; d = addDays(d, -1)) streak++;

  return `
  ${wsHead('focus', 'Configure tes minuteurs et concentre-toi par sessions. Le minuteur continue même si tu changes de page.')}
  <div class="grid g3">
    <div class="card span2"><div class="pomo">
      <div class="tabs">${Object.entries(MODE_LABEL).map(([k, l]) => `<button class="${P.mode === k ? 'active' : ''}" data-act="pMode" data-m="${k}">${l}</button>`).join('')}</div>
      <div class="ring ${P.mode}"><svg viewBox="0 0 260 260"><circle class="track" cx="130" cy="130" r="${R}"/>
        <circle id="pomoRing" class="prog" cx="130" cy="130" r="${R}" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC * (1 - rem / (modeSecs(P.mode) || 1))}"/></svg>
        <div class="time" id="pomoTime">${fmtTimer(rem)}<small>${MODE_LABEL[P.mode]}</small></div></div>
      <div class="pomo-dots">${Array.from({ length: s.every }, (_, i) => `<span class="${i < P.cycle % s.every ? 'on' : ''}"></span>`).join('')}</div>
      <div class="row" style="justify-content:center;width:min(480px,100%);flex-wrap:nowrap">
        <input id="pomoLabel" data-input="pomoLabel" value="${esc(P.label)}" placeholder="Sur quoi tu travailles ?" style="flex:1;text-align:center"/>
        <select data-change="pomoDomain" title="Domaine">${DOMAIN_LIST.map(([k, l]) => `<option value="${k}" ${P.domain === k ? 'selected' : ''}>${k === 'perso' ? 'Perso' : l}</option>`).join('')}</select></div>
      <div class="row" style="justify-content:center">
        <button class="btn primary" id="pomoStart" data-act="pToggle" style="min-width:140px">${P.running ? '⏸ Pause' : '▶ Démarrer'}</button>
        <button class="btn" data-act="pReset">↺ Réinitialiser</button>
        <button class="btn" data-act="pSkip">⏭ Passer</button>
      </div>
    </div></div>
    <div class="card">
      <div class="card-head"><h2>Réglages</h2></div>
      <form data-form="pomoSettings" class="form-grid">
        <label>Focus (min)<input name="work" type="number" min="1" max="180" value="${s.work}"/></label>
        <label>Pause courte (min)<input name="short" type="number" min="1" max="60" value="${s.short}"/></label>
        <label>Pause longue (min)<input name="long" type="number" min="1" max="120" value="${s.long}"/></label>
        <label>Pause longue toutes les<input name="every" type="number" min="1" max="12" value="${s.every}"/></label>
        <label style="grid-column:1/-1">Objectif quotidien (sessions)<input name="dailyTarget" type="number" min="1" max="30" value="${s.dailyTarget}"/></label>
        <label class="check" style="grid-column:1/-1"><input type="checkbox" name="autoStart" ${s.autoStart ? 'checked' : ''}/> Enchaîner automatiquement</label>
        <label class="check" style="grid-column:1/-1"><input type="checkbox" name="sound" ${s.sound ? 'checked' : ''}/> Son à la fin</label>
        <label class="check" style="grid-column:1/-1"><input type="checkbox" name="notify" ${s.notify ? 'checked' : ''}/> Notifications du navigateur</label>
        <div class="row" style="grid-column:1/-1">${[[25, 5, 15], [50, 10, 20], [90, 15, 30]].map(([w, a, b]) => `<button type="button" class="btn sm" data-act="pPreset" data-v="${w},${a},${b}">${w}/${a}</button>`).join('')}
          <span class="spacer"></span><button class="btn dark">Enregistrer</button></div>
      </form>
    </div>
    <div class="card">
      <div class="card-head"><h2>Aujourd'hui</h2></div>
      <div class="row" style="gap:24px;margin-bottom:10px"><div class="stat"><div class="lbl">Sessions</div><div class="val">${todayS.length}/${s.dailyTarget}</div></div>
        <div class="stat"><div class="lbl">Focus</div><div class="val">${todayS.reduce((a, x) => a + x.minutes, 0)} min</div></div></div>
      ${bar(todayS.length / (s.dailyTarget || 1), null, 'lg')}
      <div class="list" style="margin-top:12px;max-height:200px;overflow:auto">${todayS.slice().reverse().map((x) => `<div class="item"><span class="small muted">${new Date(x.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
        <span class="txt">${esc(x.label || 'Session focus')}</span>${domBadge(x.domain)}<span class="small muted">${x.minutes} min</span>
        <span class="actions"><button class="icon-btn" data-act="delPomo" data-id="${x.id}">${I.trash}</button></span></div>`).join('')}</div>
    </div>
    <div class="card">
      <div class="card-head"><h2>7 derniers jours</h2><span class="small muted">🔥 ${streak} j · ${Math.round(totalMin / 60)} h au total</span></div>
      <div class="bars">${days.map((d, i) => `<div class="b ${d === t ? 'today' : ''}" title="${counts[i]} session(s)"><div style="height:${(counts[i] / maxC) * 100}%"></div><span>${parseYmd(d).toLocaleDateString('fr-FR', { weekday: 'short' })}</span></div>`).join('')}</div>
    </div>
    ${wsFocusExtras()}
  </div>`;
};

// ---------- Settings ----------
views.settings = () => `
  <div class="page-head"><div><h1>Paramètres</h1><p>Tes données sont enregistrées dans ce navigateur. Pense à faire des sauvegardes.</p></div></div>
  <div class="grid g2">
    <div class="card"><div class="card-head"><h2>Profil</h2></div>
      <form data-form="settings" class="form-grid">
        <label>Prénom<input name="name" value="${esc(S.settings.name)}"/></label>
        <label>Devise<input name="currency" value="${esc(S.settings.currency)}" maxlength="4"/></label>
        <label style="grid-column:1/-1">Catégories de dépenses (séparées par des virgules)<textarea name="expense" rows="3">${esc(S.categories.expense.join(', '))}</textarea></label>
        <label style="grid-column:1/-1">Catégories de revenus<textarea name="income" rows="2">${esc(S.categories.income.join(', '))}</textarea></label>
        <button class="btn primary" style="grid-column:1/-1">Enregistrer</button>
      </form></div>
    <div class="card"><div class="card-head"><h2>Sauvegarde</h2></div>
      <div class="list">
        <button class="btn" data-act="exportData">Exporter mes données (JSON)</button>
        <label class="btn" style="text-align:center">Importer une sauvegarde<input type="file" accept="application/json,.json" data-change="importData" hidden/></label>
        <button class="btn danger" data-act="resetData">Tout effacer</button>
      </div>
      <p class="muted small" style="margin-top:14px">${S.goals.length} goals · ${S.objectives.length} objectifs · ${Object.values(S.todos).reduce((a, l) => a + l.length, 0)} tâches · ${S.transactions.length} transactions · ${S.events.length} événements · ${S.pomodoro.sessions.length} pomodoros</p>
    </div>
  </div>`;

// =========================================================
// RENDER / ROUTER
// =========================================================
function render() {
  if (typeof ensureDomains === 'function') ensureDomains();
  if (typeof ensureNews === 'function') ensureNews();
  const v = views[ui.view] ? ui.view : 'dashboard';
  const theme = S.settings.theme || 'night';
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll('#themeSwitch button').forEach((b) => b.classList.toggle('active', b.dataset.t === theme));
  $('#main').innerHTML = `<div class="wrap">${views[v]()}</div>`;
  const h1 = $('.page-head h1');
  if (h1 && EYEBROW[v]) h1.insertAdjacentHTML('beforebegin', `<div class="eyebrow">${esc(EYEBROW[v]())}</div>`);
  document.querySelectorAll('#nav a').forEach((a) => { a.classList.toggle('active', a.dataset.view === v || (a.dataset.also || '').split(',').includes(v)); a.title = a.querySelector('.lbl').textContent; });
  const left = dayStats(today()); $('#navTodoCount').textContent = left.total - left.done || '';
  const nc = $('#navNewsCount'); if (nc) nc.textContent = (typeof newsToRead === 'function' && newsToRead()) || '';
  pUpdate();
}
function route() {
  ui.view = (location.hash || '#dashboard').slice(1);
  render();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

// =========================================================
// ACTIONS
// =========================================================
const findTodo = (d, id) => todosOf(d).find((t) => t.id === id);
const goal = (id) => S.goals.find((g) => g.id === id);

const actions = {
  closeModal,
  setTheme: (el) => { S.settings.theme = el.dataset.t; save(); render(); },
  startFocus: () => {
    if (!P.running) { if (P.mode !== 'work') { P.mode = 'work'; P.remaining = modeSecs('work'); } pStart(); }
    location.hash = '#workspace';
  },
  goDay: (el, e) => { e.preventDefault(); ui.day = el.dataset.date; location.hash === '#day' ? render() : (location.hash = '#day'); },
  dayShift: (el) => { ui.day = addDays(ui.day, +el.dataset.n); render(); },
  dayToday: () => { ui.day = today(); render(); },
  delTodo: (el) => { S.todos[el.dataset.date] = todosOf(el.dataset.date).filter((t) => t.id !== el.dataset.id); save(); render(); },
  editTodo: (el) => {
    const t = findTodo(el.dataset.date, el.dataset.id);
    openForm({ title: 'Modifier la tâche', values: t, fields: [
      { name: 'text', label: 'Tâche', required: true },
        { name: 'domain', label: 'Domaine', type: 'select', options: DOMAIN_LIST },
      { name: 'prio', label: 'Priorité', type: 'select', options: [['none', 'Aucune'], ['high', 'Haute'], ['med', 'Moyenne'], ['low', 'Basse']] },
    ], onSubmit: (v) => Object.assign(t, v) });
  },
  moveTodo: (el) => {
    const d = el.dataset.date, t = findTodo(d, el.dataset.id), to = addDays(d, 1);
    (S.todos[to] = S.todos[to] || []).push({ ...t, id: uid(), moved: undefined });
    t.moved = to; save(); render(); toast('Tâche reportée à demain');
  },
  carryOver: (el) => {
    const d = el.dataset.date, prev = addDays(d, -1);
    const undone = todosOf(prev).filter((t) => !t.done && !t.moved);
    S.todos[d] = S.todos[d] || [];
    undone.forEach((t) => { S.todos[d].push({ ...t, id: uid(), moved: undefined }); t.moved = d; });
    save(); render(); toast(`${undone.length} tâche(s) reprise(s)`);
  },
  setMood: (el) => { const j = (S.journal[ui.day] = S.journal[ui.day] || {}); j.mood = j.mood === el.dataset.v ? '' : el.dataset.v; save(); render(); },

  goalDomain: (el) => { ui.goalDomain = el.dataset.k; render(); },
  goalFilter: (el) => { ui.goalFilter = el.dataset.k; render(); },
  newGoal: () => goalForm(),
  editGoal: (el) => goalForm(goal(el.dataset.id)),
  delGoal: (el) => confirmDo('Supprimer ce goal et tout son historique ?', () => {
    S.goals = S.goals.filter((g) => g.id !== el.dataset.id);
    S.objectives.forEach((o) => { if (o.goalId === el.dataset.id) o.goalId = ''; });
  }),
  goalStatus: (el) => { const g = goal(el.dataset.id); g.status = el.dataset.s; if (g.status === 'done') { g.doneAt = today(); toast('Bravo, goal atteint ! 🏆'); } save(); render(); },
  logGoal: (el) => {
    const g = goal(el.dataset.id);
    openForm({ title: `Progrès — ${g.title}`, submitLabel: 'Enregistrer',
      extra: `<p class="muted">Actuel : <b>${g.current} ${esc(g.unit || '')}</b> · Cible : ${g.target} ${esc(g.unit || '')}</p>`,
      fields: [
        { name: 'mode', label: 'Type', type: 'select', options: [['add', 'Ajouter à la valeur actuelle (+/−)'], ['set', 'Définir la nouvelle valeur']] },
        { name: 'value', label: 'Valeur', type: 'number', required: true },
        { name: 'date', label: 'Date', type: 'date', default: today() },
        { name: 'note', label: 'Note (optionnel)' },
      ],
      onSubmit: (v) => {
        if (isNaN(v.value)) return toast('Valeur invalide'), false;
        const nv = Math.round((v.mode === 'add' ? g.current + v.value : v.value) * 1000) / 1000;
        g.history.push({ date: v.date || today(), value: nv, note: v.note });
        g.history.sort((a, b) => a.date.localeCompare(b.date));
        g.current = g.history[g.history.length - 1].value;
        if (goalProgress(g) >= 1) toast('Cible atteinte ! Pense à marquer le goal comme atteint 🏆'); else toast('Progrès enregistré');
      } });
  },
  delGoalLog: (el) => {
    const g = goal(el.dataset.id); const sorted = [...g.history].sort((a, b) => a.date.localeCompare(b.date));
    sorted.splice(+el.dataset.i, 1); g.history = sorted;
    g.current = sorted.length ? sorted[sorted.length - 1].value : g.start; save(); render();
  },
  delMilestone: (el) => { const g = goal(el.dataset.id); g.milestones = g.milestones.filter((m) => m.id !== el.dataset.mid); save(); render(); },

  objFilter: (el) => { ui.objFilter = el.dataset.k; render(); },
  newObj: () => objForm(),
  editObj: (el) => objForm(S.objectives.find((o) => o.id === el.dataset.id)),
  delObj: (el) => confirmDo('Supprimer cet objectif ?', () => (S.objectives = S.objectives.filter((o) => o.id !== el.dataset.id))),

  walletShift: (el) => { ui.walletMonth = shiftMonth(ui.walletMonth, +el.dataset.n); render(); },
  editTx: (el) => txForm(S.transactions.find((t) => t.id === el.dataset.id)),
  delTx: (el) => confirmDo('Supprimer cette transaction ?', () => (S.transactions = S.transactions.filter((t) => t.id !== el.dataset.id))),
  editBudgets: () => openForm({
    title: 'Budgets mensuels par catégorie',
    extra: '<p class="muted small">Laisse vide pour ne pas fixer de budget.</p>',
    fields: S.categories.expense.map((c) => ({ name: c, label: c, type: 'number' })),
    values: S.budgets,
    onSubmit: (v) => { S.budgets = {}; Object.entries(v).forEach(([c, n]) => { if (!isNaN(n) && n > 0) S.budgets[c] = n; }); toast('Budgets enregistrés'); },
  }),

  calShift: (el) => { ui.calMonth = shiftMonth(ui.calMonth, +el.dataset.n); render(); },
  calToday: () => { ui.calMonth = monthKey(today()); ui.calSel = today(); render(); },
  calSel: (el) => { ui.calSel = el.dataset.date; if (monthKey(el.dataset.date) !== ui.calMonth) ui.calMonth = monthKey(el.dataset.date); render(); },
  editEvent: (el) => {
    const ev = S.events.find((e) => e.id === el.dataset.id);
    openForm({ title: 'Modifier l\'événement', values: ev, fields: [
      { name: 'title', label: 'Titre', required: true }, { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'time', label: 'Heure', type: 'time' }, { name: 'color', label: 'Couleur', type: 'color' }, { name: 'note', label: 'Note', type: 'textarea' },
    ], onSubmit: (v) => Object.assign(ev, v) });
  },
  delEvent: (el) => { S.events = S.events.filter((e) => e.id !== el.dataset.id); save(); render(); },

  pToggle: () => (P.running ? pPause() : pStart()),
  pReset,
  pSkip: () => pComplete(false),
  pMode: (el) => pSetMode(el.dataset.m),
  pPreset: (el) => {
    const [w, a, b] = el.dataset.v.split(',').map(Number);
    Object.assign(S.pomodoro.settings, { work: w, short: a, long: b }); save();
    if (!P.running) P.remaining = modeSecs(P.mode);
    render(); toast(`Preset ${w}/${a} appliqué`);
  },
  delPomo: (el) => { S.pomodoro.sessions = S.pomodoro.sessions.filter((s) => s.id !== el.dataset.id); save(); render(); },

  exportData: () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `systeme-sauvegarde-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  resetData: () => confirmDo('Effacer TOUTES tes données ? Cette action est irréversible (exporte une sauvegarde avant).', () => { S = DEFAULT(); }),
};

const changes = {
  toggleTodo: (el) => { const t = findTodo(el.dataset.date, el.dataset.id); t.done = el.checked; t.doneAt = el.checked ? new Date().toISOString() : null; save(); render(); },
  pomoDomain: (el) => { P.domain = el.value; pUpdate(); },
  dayPick: (el) => { if (el.value) { ui.day = el.value; render(); } },
  toggleMilestone: (el) => { const m = goal(el.dataset.id).milestones.find((x) => x.id === el.dataset.mid); m.done = el.checked; m.doneAt = el.checked ? today() : null; save(); render(); },
  toggleObj: (el) => { const o = S.objectives.find((x) => x.id === el.dataset.id); o.done = el.checked; o.doneAt = el.checked ? today() : null; if (o.done) toast('Objectif atteint 🎉'); save(); render(); },
  txType: (el) => { $('#txCat').innerHTML = S.categories[el.value].map((c) => `<option>${esc(c)}</option>`).join(''); },
  importData: (el) => {
    const f = el.files[0]; el.value = ''; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      let data;
      try { data = JSON.parse(r.result); } catch (e) { return toast('Fichier invalide : ce n\'est pas du JSON'); }
      const err = backupError(data);
      if (err) return toast(`Sauvegarde refusée : ${err}`);
      const n = (k) => (Array.isArray(data[k]) ? data[k].length : 0);
      const nTodos = Object.values(data.todos || {}).reduce((a, l) => a + (Array.isArray(l) ? l.length : 0), 0);
      confirmDo(`Remplacer toutes tes données actuelles par cette sauvegarde (${n('goals')} goals, ${n('objectives')} objectifs, ${nTodos} tâches, ${n('transactions')} transactions) ? Exporte d'abord tes données actuelles si tu veux les garder.`,
        () => { S = deepMerge(DEFAULT(), data); toast('Sauvegarde importée ✅'); });
    };
    r.readAsText(f);
  },
};

const inputs = {
  journal: (el) => {
    const j = (S.journal[ui.day] = S.journal[ui.day] || {}); j[el.dataset.k] = el.value; save();
    const s = $('#jSaved'); if (s) { s.textContent = 'Enregistré ✓'; clearTimeout(inputs._t); inputs._t = setTimeout(() => (s.textContent = ''), 1200); }
  },
  pomoLabel: (el) => { P.label = el.value; },
};

const forms = {
  addTodo: (f) => {
    const d = f.dataset.date, text = f.text.value.trim(); if (!text) return;
    (S.todos[d] = S.todos[d] || []).push({ id: uid(), text, done: false, prio: f.prio?.value || 'none', domain: f.domain?.value || 'perso', createdAt: new Date().toISOString() });
    save(); render();
    const nf = document.querySelector(`form[data-form="addTodo"][data-date="${d}"] input[name="text"]`); nf && nf.focus();
  },
  addMonthObj: (f) => {
    const title = f.text.value.trim(); if (!title) return;
    S.objectives.push({ id: uid(), title, period: 'month', deadline: periodDeadline('month'), prio: 'med', goalId: '', note: '', done: false, createdAt: today() });
    save(); render(); toast('Objectif du mois ajouté');
    const nf = $('form[data-form="addMonthObj"] input'); nf && nf.focus();
  },
  addMilestone: (f) => { const t = f.text.value.trim(); if (!t) return; goal(f.dataset.id).milestones.push({ id: uid(), text: t, done: false }); save(); render(); },
  addTx: (f) => {
    const amount = num(f.amount.value, NaN); if (isNaN(amount) || amount <= 0) return toast('Montant invalide');
    S.transactions.push({ id: uid(), type: f.type.value, amount, category: f.category.value, date: f.date.value, note: f.note.value.trim() });
    ui.walletMonth = monthKey(f.date.value); save(); render(); toast('Transaction ajoutée');
  },
  addEvent: (f) => {
    S.events.push({ id: uid(), date: f.dataset.date, title: f.elements.title.value.trim(), time: f.time.value, color: f.color.value, note: '' });
    save(); render();
  },
  pomoSettings: (f) => {
    const s = S.pomodoro.settings;
    ['work', 'short', 'long', 'every', 'dailyTarget'].forEach((k) => { const v = num(f[k].value, s[k]); if (v > 0) s[k] = v; });
    ['autoStart', 'sound', 'notify'].forEach((k) => (s[k] = f[k].checked));
    if (s.notify && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
    if (!P.running) P.remaining = modeSecs(P.mode);
    save(); render(); toast('Réglages enregistrés');
  },
  settings: (f) => {
    S.settings.name = f.elements.name.value.trim(); S.settings.currency = f.currency.value.trim() || '€';
    const split = (s) => [...new Set(s.split(',').map((x) => x.trim()).filter(Boolean))];
    S.categories.expense = split(f.expense.value).length ? split(f.expense.value) : DEFAULT().categories.expense;
    S.categories.income = split(f.income.value).length ? split(f.income.value) : DEFAULT().categories.income;
    save(); render(); toast('Paramètres enregistrés');
  },
};

// ---------- Delegation ----------
document.addEventListener('click', (e) => {
  if (e.target.id === 'modal') return closeModal();
  const el = e.target.closest('[data-act]');
  if (el && actions[el.dataset.act]) actions[el.dataset.act](el, e);
});
document.addEventListener('change', (e) => { const el = e.target.closest('[data-change]'); if (el && changes[el.dataset.change]) changes[el.dataset.change](el, e); });
document.addEventListener('input', (e) => { const el = e.target.closest('[data-input]'); if (el && inputs[el.dataset.input]) inputs[el.dataset.input](el, e); });
document.addEventListener('submit', (e) => { const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault(); forms[f.dataset.form](f); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || $('#modal').classList.contains('open');
  if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'n') {
    const inp = $('form[data-form="addTodo"] input[name="text"]');
    if (inp) { e.preventDefault(); inp.focus(); }
    else {
      e.preventDefault();
      openForm({ title: 'Nouvelle tâche pour aujourd\'hui', fields: [
        { name: 'text', label: 'Tâche', required: true },
        { name: 'domain', label: 'Domaine', type: 'select', options: DOMAIN_LIST },
        { name: 'prio', label: 'Priorité', type: 'select', options: [['none', 'Aucune'], ['high', 'Haute'], ['med', 'Moyenne'], ['low', 'Basse']] },
      ], onSubmit: (v) => { (S.todos[today()] = S.todos[today()] || []).push({ id: uid(), text: v.text, done: false, prio: v.prio, domain: v.domain, createdAt: new Date().toISOString() }); toast('Tâche ajoutée'); } });
    }
  }
  if (e.code === 'Space' && isFocusView() && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); P.running ? pPause() : pStart(); }
});
// Avertir si le minuteur tourne et qu'on ferme l'onglet
window.addEventListener('beforeunload', (e) => { if (P.running) { e.preventDefault(); e.returnValue = ''; } });
// Synchronisation entre onglets
window.addEventListener('storage', (e) => { if (e.key === KEY) { S = load(); render(); } });

document.addEventListener('DOMContentLoaded', route);

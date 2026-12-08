/* =========================================================
   Système — Workspace
   Un seul endroit pour travailler : Focus (minuteurs pomodoro,
   tâches du jour, notes de session), Journée & journal,
   emploi du temps des trois domaines et calendrier.
   ========================================================= */

const WS_TABS = [
  ['focus', '#workspace', 'Focus'],
  ['day', '#day', 'Journée & journal'],
  ['planning', '#planning', 'Emploi du temps'],
  ['calendar', '#calendar', 'Calendrier'],
];
ui.planFilter = 'all';

// En-tête commun aux onglets du Workspace
function wsHead(active, desc, controls = '') {
  return `<div class="page-head"><div><h1>Workspace</h1><p>${desc}</p></div>${controls ? `<div class="row">${controls}</div>` : ''}</div>
  <div class="dom-tabs ws-tabs">${WS_TABS.map(([k, h, l]) => `<a href="${h}" class="${k === active ? 'active' : ''}">${l}</a>`).join('')}</div>`;
}

// L'onglet Focus = la vue pomodoro (minuteurs + réglages) enrichie
views.workspace = () => views.pomodoro();

function wsFocusExtras() {
  const t = today();
  const list = todosOf(t).filter((x) => !x.moved).sort((a, b) => a.done - b.done || prioRank(a.prio) - prioRank(b.prio));
  const st = dayStats(t);
  const j = S.journal[t] || {};
  return `
    ${typeof musicCard === 'function' ? musicCard() : ''}
    ${todaySlotsCard(Object.keys(DOMAINS), 'Créneaux du jour')}
    <div class="card span2">
      <div class="card-head"><h2>Tâches du jour</h2><span class="sub">${st.done}/${st.total} · ${pct(st.ratio)}</span><span class="spacer"></span><a class="btn sm ghost" href="#day" data-act="goDay" data-date="${t}">Journée ${I.arrow}</a></div>
      ${bar(st.ratio, null, 'lg')}
      <form class="inline-form" data-form="addTodo" data-date="${t}" style="margin:14px 0 10px">
        <input name="text" placeholder="Ajouter une tâche…  (touche N)" autocomplete="off" required/>
        <select name="prio"><option value="none">Priorité</option><option value="high">Haute</option><option value="med">Moyenne</option><option value="low">Basse</option></select>
        ${domSelect(P.domain)}
        <button class="btn dark">Ajouter</button></form>
      <div class="list">${list.length ? list.map((x) => todoItem(x, t)).join('') : '<div class="empty">Aucune tâche aujourd\'hui. Ajoute ce sur quoi tu veux avancer pendant tes sessions.</div>'}</div>
    </div>
    <div class="card">
      <div class="card-head"><h2>Notes de session</h2><span class="small muted" id="jSavedWs"></span></div>
      <textarea data-input="journalToday" data-k="note" rows="9" placeholder="Idées, blocages, ce que tu as appris pendant ta session…" style="width:100%">${esc(j.note || '')}</textarea>
      <div class="small muted" style="margin-top:8px">Enregistré automatiquement dans le journal du jour.</div>
    </div>`;
}

// ---------- Emploi du temps (les trois domaines) ----------
views.planning = () => {
  const f = DOMAINS[ui.planFilter] ? ui.planFilter : 'all';
  const keys = f === 'all' ? Object.keys(DOMAINS) : [f];
  const slots = keys.flatMap((k) => D(k).schedule.map((s) => ({ ...s, k })));
  const total = slots.reduce((a, s) => a + slotMin(s), 0);
  const perDay = DAYS.map((_, i) => slots.filter((s) => s.day === i).reduce((a, s) => a + slotMin(s), 0));
  const busiest = perDay.some(Boolean) ? perDay.indexOf(Math.max(...perDay)) : -1;
  const real = keys.reduce((a, k) => a + focusWeek(k), 0);
  const allMin = Object.keys(DOMAINS).reduce((a, k) => a + schedMinutes(k), 0) || 1;
  return `
  ${wsHead('planning', 'L\'emploi du temps de tes trois domaines dans une seule semaine. Clique sur une case vide pour ajouter un créneau.',
    `<button class="btn primary" data-act="slotNew" data-k="${f === 'all' ? '' : f}">${I.plus} Créneau</button>`)}
  <div class="row mb"><div class="tabs">${[['all', 'Tous les domaines'], ...Object.entries(DOMAINS).map(([k, c]) => [k, c.name])].map(([k, l]) =>
    `<button class="${f === k ? 'active' : ''}" data-act="planFilter" data-k="${k}">${l}</button>`).join('')}</div></div>
  <div class="grid g4 mb">
    ${statCard('Planifié / semaine', fmtDur(total), `${slots.length} créneau(x)`, null)}
    ${statCard('Réalisé cette semaine', `${fmtDur(real)}<small> / ${fmtDur(total)}</small>`, 'focus réalisé vs planifié', total ? real / total : 0, 'var(--accent)')}
    ${statCard('Jour le plus chargé', busiest >= 0 ? DAYS[busiest] : '—', busiest >= 0 ? fmtDur(perDay[busiest]) : 'Aucun créneau')}
    ${statCard('Jours couverts', `${perDay.filter(Boolean).length}<small> / 7</small>`, '', perDay.filter(Boolean).length / 7, 'var(--accent)')}
  </div>
  <div class="grid g3 mb">
    <div class="card span2"><div class="card-head"><h2>Semaine type</h2><span class="sub">Clique sur un créneau pour le modifier</span></div>
      ${timetable(slots, f === 'all' ? '' : f)}</div>
    <div class="grid" style="align-content:start">
      <div class="card"><div class="card-head"><h2>Répartition</h2><span class="sub">temps planifié par domaine</span></div>
        ${Object.entries(DOMAINS).map(([k, c]) => `<div class="cat-row"><span class="row" style="gap:8px;flex-wrap:nowrap"><span class="dot" style="background:${c.color}"></span>${c.short}</span>${bar(schedMinutes(k) / allMin, c.color)}<span class="amt">${fmtDur(schedMinutes(k))}</span></div>`).join('')}</div>
      ${todaySlotsCard(keys, 'Aujourd\'hui')}
    </div>
  </div>`;
};

Object.assign(actions, {
  planFilter: (el) => { ui.planFilter = el.dataset.k; render(); },
});
Object.assign(inputs, {
  journalToday: (el) => {
    const t = today(), j = (S.journal[t] = S.journal[t] || {}); j[el.dataset.k] = el.value; save();
    const s = $('#jSavedWs'); if (s) { s.textContent = 'Enregistré ✓'; clearTimeout(inputs._tw); inputs._tw = setTimeout(() => (s.textContent = ''), 1200); }
  },
});

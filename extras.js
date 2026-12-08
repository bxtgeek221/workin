/* =========================================================
   Système — extras
   · Palette de commandes / recherche globale (Ctrl+K ou /)
   · Rappel de sauvegarde
   ========================================================= */

// ---------- Rappel de sauvegarde ----------
function hasData() {
  return S.goals.length || S.objectives.length || S.transactions.length || S.events.length || Object.keys(S.todos).length
    || Object.values(S.domains || {}).some((d) => d.roadmap.length || d.certs.length || d.ventures.length || d.skills.length || d.schedule.length || (d.ideas || []).length);
}
function backupBanner() {
  if (!hasData()) return '';
  const last = S.settings.lastExport;
  const age = last ? daysBetween(last, today()) : null;
  if (age !== null && age < 7) return '';
  if (S.settings.backupSnooze && daysBetween(S.settings.backupSnooze, today()) < 2) return '';
  return `<div class="backup-banner"><span>${I.archive}</span><div class="txt"><b>${last ? `Dernière sauvegarde il y a ${age} jours` : 'Tu n\'as jamais sauvegardé tes données'}</b>
    <div class="small muted">Tout est stocké dans ce navigateur. Exporte un fichier de sauvegarde pour ne rien perdre.</div></div>
    <button class="btn sm" data-act="snoozeBackup">Plus tard</button><button class="btn sm dark" data-act="exportData">Exporter maintenant</button></div>`;
}
const _export = actions.exportData;
actions.exportData = () => { _export(); S.settings.lastExport = today(); save(); render(); toast('Sauvegarde exportée ✅'); };
actions.snoozeBackup = () => { S.settings.backupSnooze = today(); save(); render(); };

// ---------- Palette de commandes ----------
const PAL = { items: [], sel: 0 };
const norm = (x) => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function go(hash, fn) {
  if (fn) fn();
  if (location.hash === hash) render(); else location.hash = hash;
}
function quickTodo() {
  openForm({ title: 'Nouvelle tâche pour aujourd\'hui', fields: [
    { name: 'text', label: 'Tâche', required: true },
    { name: 'prio', label: 'Priorité', type: 'select', options: [['none', 'Aucune'], ['high', 'Haute'], ['med', 'Moyenne'], ['low', 'Basse']] },
    { name: 'domain', label: 'Domaine', type: 'select', options: DOMAIN_LIST },
  ], onSubmit: (v) => { (S.todos[today()] = S.todos[today()] || []).push({ id: uid(), text: v.text, done: false, prio: v.prio, domain: v.domain, createdAt: new Date().toISOString() }); toast('Tâche ajoutée'); } });
}
function paletteBase() {
  const pages = [
    ['Tableau de bord', '#dashboard'], ['Workspace › Focus', '#workspace'], ['Workspace › Journée & journal', '#day'],
    ['Workspace › Emploi du temps', '#planning'], ['Workspace › Calendrier', '#calendar'],
    ['Goals long terme (tous domaines)', '#goals'], ['Objectifs (tous domaines)', '#objectives'], ['Portefeuille', '#wallet'], ['Paramètres', '#settings'],
  ].map(([l, h]) => ({ label: l, kind: 'Page', run: () => go(h) }));
  [['today', 'Aujourd\'hui'], ...Object.entries(NEWS_TOPICS).map(([k, t]) => [k, t.name]), ['saved', 'Ma veille'], ['sources', 'Sources']].forEach(([t, l]) => pages.push({ label: `News › ${l}`, kind: 'Page', run: () => go('#news', () => (ui.newsTab = t)) }));
  for (const k in DOMAINS) DOMAINS[k].tabs.forEach(([t, l]) => pages.push({ label: `${DOMAINS[k].name} › ${l}`, kind: 'Page', color: DOMAINS[k].color, run: () => go('#' + k, () => (ui.domTab[k] = t)) }));
  const acts = [
    ['Nouvelle tâche du jour', quickTodo], ['Nouveau goal', () => goalForm()], ['Nouvel objectif', () => objForm()],
    ['Lancer un focus',() => actions.startFocus()], ['Nouvelle certification', () => certForm()],
    ['Nouveau business', () => ventForm()], ['Nouvelle compétence', () => skillForm()],
    ['Nouvelle idée · Cyber', () => ideaForm('cyber')], ['Nouvelle idée · Business', () => ideaForm('business')], ['Nouvelle idée · Skills', () => ideaForm('skills')],
    ['Ajouter un article à ma veille', () => newsItemForm()],
    ['Créneau emploi du temps · Cyber', () => slotForm('cyber')], ['Créneau emploi du temps · Business', () => slotForm('business')], ['Créneau emploi du temps · Skills', () => slotForm('skills')],
    ['Nouvel événement au calendrier', () => go('#calendar', () => (ui.calSel = today()))],
    ['Exporter mes données', () => actions.exportData()],
    ['Thème : Cyan (sombre)', () => { S.settings.theme = 'night'; save(); render(); }], ['Thème : Papier (clair)', () => { S.settings.theme = 'paper'; save(); render(); }], ['Thème : Tableau', () => { S.settings.theme = 'board'; save(); render(); }],
  ].map(([l, fn]) => ({ label: l, kind: 'Action', run: fn }));
  return [...acts, ...pages];
}
function paletteData() {
  const out = [];
  const t = today();
  Object.entries(S.todos).forEach(([d, l]) => { if (daysBetween(d, t) > 120) return; l.forEach((x) => !x.moved && out.push({ label: x.text, kind: 'Tâche', sub: d === t ? 'aujourd\'hui' : fmtShort(d), done: x.done, run: () => { ui.day = d; go('#day'); } })); });
  S.goals.forEach((g) => out.push({ label: g.title, kind: 'Goal', sub: pct(goalProgress(g)), color: g.color, run: () => (g.domain && DOMAINS[g.domain] ? go('#' + g.domain, () => (ui.domTab[g.domain] = 'objectives')) : go('#goals', () => { ui.goalFilter = 'all'; ui.goalDomain = 'all'; })) }));
  S.objectives.forEach((o) => out.push({ label: o.title, kind: 'Objectif', sub: o.deadline ? fmtShort(o.deadline) : '', done: o.done, run: () => go('#objectives', () => { ui.objFilter = 'all'; ui.goalDomain = 'all'; }) }));
  S.events.forEach((e) => out.push({ label: e.title, kind: 'Événement', sub: fmtShort(e.date), color: e.color, run: () => go('#calendar', () => { ui.calSel = e.date; ui.calMonth = monthKey(e.date); }) }));
  for (const k in DOMAINS) {
    const d = D(k), c = DOMAINS[k].color, tab = (tb) => () => go('#' + k, () => (ui.domTab[k] = tb));
    d.roadmap.forEach((r) => out.push({ label: r.title, kind: 'Roadmap', sub: DOMAINS[k].short, color: c, done: r.status === 'done', run: tab('plans') }));
    d.resources.forEach((r) => out.push({ label: r.title, kind: 'Ressource', sub: DOMAINS[k].short, color: c, run: tab('plans') }));
    d.schedule.forEach((s) => out.push({ label: s.title, kind: 'Créneau', sub: `${DAYS[s.day]} ${s.start}`, color: c, run: () => go('#planning', () => (ui.planFilter = k)) }));
    d.notes.forEach((n) => out.push({ label: n.text, kind: 'Note', sub: DOMAINS[k].short, color: c, run: tab('brainstorm') }));
    d.ideas.forEach((x) => out.push({ label: x.text, kind: 'Idée', sub: x.cat || DOMAINS[k].short, color: c, done: x.status === 'drop', run: tab('brainstorm') }));
  }
  D('cyber').certs.forEach((x) => out.push({ label: x.name, kind: 'Certif', sub: CERT_STATUS[x.status][0], color: DOMAINS.cyber.color, run: () => go('#cyber', () => (ui.domTab.cyber = 'certs')) }));
  D('cyber').achievements.forEach((x) => out.push({ label: x.title, kind: 'Achievement', sub: fmtShort(x.date), color: DOMAINS.cyber.color, run: () => go('#cyber', () => (ui.domTab.cyber = 'certs')) }));
  D('business').ventures.forEach((x) => out.push({ label: x.name, kind: 'Business', sub: VENT_STATUS[x.status][0], color: DOMAINS.business.color, run: () => go('#business', () => (ui.domTab.business = 'ventures')) }));
  D('skills').skills.forEach((x) => out.push({ label: x.name, kind: 'Compétence', sub: LEVELS[x.level], color: DOMAINS.skills.color, run: () => go('#skills', () => (ui.domTab.skills = 'skills')) }));
  S.news.saved.forEach((x) => out.push({ label: x.title, kind: 'Veille', sub: x.read ? 'lu' : 'à lire', color: NEWS_TOPICS[x.topic]?.color, done: x.read, run: () => go('#news', () => (ui.newsTab = 'saved')) }));
  S.transactions.forEach((x) => out.push({ label: x.note || x.category, kind: x.type === 'income' ? 'Revenu' : 'Dépense', sub: money(x.amount), run: () => go('#wallet', () => (ui.walletMonth = monthKey(x.date))) }));
  return out;
}
function paletteSearch(q) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  const base = paletteBase();
  if (!words.length) return base.filter((x) => x.kind === 'Action').slice(0, 8).concat(base.filter((x) => x.kind === 'Page').slice(0, 6));
  const match = (x) => { const h = norm(x.label + ' ' + x.kind + ' ' + (x.sub || '')); return words.every((w) => h.includes(w)); };
  const score = (x) => (norm(x.label).startsWith(words[0]) ? 0 : 1) + (x.done ? 2 : 0);
  return [...base.filter(match), ...paletteData().filter(match).sort((a, b) => score(a) - score(b))].slice(0, 40);
}
function openPalette() {
  let el = $('#palette');
  if (!el) {
    el = document.createElement('div'); el.id = 'palette'; el.className = 'palette';
    el.innerHTML = `<div class="pal-card"><div class="pal-input">${svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>')}
      <input id="palQ" placeholder="Rechercher une tâche, un goal, une certif… ou taper une action" autocomplete="off"/><kbd>Échap</kbd></div>
      <div class="pal-list" id="palList"></div>
      <div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> naviguer</span><span><kbd>Entrée</kbd> ouvrir</span><span><kbd>Ctrl</kbd><kbd>K</kbd> ouvrir / fermer</span></div></div>`;
    document.body.appendChild(el);
    el.addEventListener('mousedown', (e) => { if (e.target === el) closePalette(); });
    $('#palQ').addEventListener('input', (e) => { PAL.sel = 0; palRender(e.target.value); });
    $('#palQ').addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); PAL.sel = Math.min(PAL.items.length - 1, PAL.sel + 1); palHighlight(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); PAL.sel = Math.max(0, PAL.sel - 1); palHighlight(); }
      else if (e.key === 'Enter') { e.preventDefault(); palRun(PAL.sel); }
      else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
    });
    $('#palList').addEventListener('click', (e) => { const it = e.target.closest('[data-pi]'); if (it) palRun(+it.dataset.pi); });
    $('#palList').addEventListener('mousemove', (e) => { const it = e.target.closest('[data-pi]'); if (it && +it.dataset.pi !== PAL.sel) { PAL.sel = +it.dataset.pi; palHighlight(); } });
  }
  el.classList.add('open'); PAL.sel = 0; $('#palQ').value = ''; palRender(''); setTimeout(() => $('#palQ').focus(), 10);
}
function closePalette() { $('#palette')?.classList.remove('open'); }
function palRender(q) {
  PAL.items = paletteSearch(q);
  let lastKind = null;
  $('#palList').innerHTML = PAL.items.length ? PAL.items.map((x, i) => {
    const grp = x.kind === 'Action' || x.kind === 'Page' ? x.kind : 'Résultats';
    const head = grp !== lastKind ? `<div class="pal-group">${grp === 'Action' ? 'Actions rapides' : grp === 'Page' ? 'Aller à' : 'Dans tes données'}</div>` : '';
    lastKind = grp;
    return `${head}<div class="pal-item ${i === PAL.sel ? 'sel' : ''} ${x.done ? 'done' : ''}" data-pi="${i}">
      <span class="dot" style="background:${x.color || 'var(--faint)'}"></span><span class="txt">${esc(x.label)}</span>
      ${x.sub ? `<span class="small muted">${esc(x.sub)}</span>` : ''}<span class="badge">${x.kind}</span></div>`;
  }).join('') : '<div class="empty" style="margin:12px">Aucun résultat.</div>';
}
function palHighlight() {
  document.querySelectorAll('#palList .pal-item').forEach((n) => n.classList.toggle('sel', +n.dataset.pi === PAL.sel));
  document.querySelector('#palList .pal-item.sel')?.scrollIntoView({ block: 'nearest' });
}
function palRun(i) { const x = PAL.items[i]; if (!x) return; closePalette(); x.run(); }
actions.openPalette = openPalette;

document.addEventListener('keydown', (e) => {
  const open = $('#palette')?.classList.contains('open');
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open ? closePalette() : openPalette(); return; }
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || $('#modal').classList.contains('open');
  if (!open && !typing && e.key === '/') { e.preventDefault(); openPalette(); }
}, true);

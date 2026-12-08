/* =========================================================
   Système — Domaines : Parcours cyber · Business · Skills
   Chaque domaine a la même structure, adaptée à son objectif :
   Statistiques · Objectifs · onglet spécifique (certifications /
   mes business / compétences) · Plans d'action · Brainstorm.
   L'emploi du temps des domaines est réuni dans le Workspace.
   ========================================================= */

const DOMAINS = {
  cyber: {
    name: 'Parcours cyber', short: 'Cyber', color: '#22d3ee', eyebrow: 'Domaine · Cybersécurité',
    desc: 'Ton chemin en cybersécurité : statistiques, objectifs, certifications à passer, plans d\'action et brainstorm.',
    tabs: [['stats', 'Statistiques'], ['objectives', 'Objectifs'], ['certs', 'Certifications'], ['plans', 'Plans d\'action'], ['brainstorm', 'Brainstorm']],
    brainstorm: {
      intro: 'Projets, labs, outils, write-ups, sujets de recherche… note tout, trie ensuite.',
      placeholder: 'Ex : monter un homelab Active Directory, écrire un write-up HTB…',
      cats: ['Projet', 'Lab / CTF', 'Outil', 'Write-up', 'Recherche', 'Certification', 'Autre'],
      convert: ['Certif', 'Ajouter comme certification prévue'],
    },
  },
  business: {
    name: 'Business', short: 'Business', color: '#fbbf24', eyebrow: 'Domaine · Entrepreneuriat',
    desc: 'Tes business en cours et à lancer, tes objectifs, tes plans d\'action et ton brainstorm d\'idées.',
    tabs: [['stats', 'Statistiques'], ['objectives', 'Objectifs'], ['ventures', 'Mes business'], ['plans', 'Plans d\'action'], ['brainstorm', 'Brainstorm']],
    brainstorm: {
      intro: 'Idées de business, offres, canaux d\'acquisition, partenariats… capture-les avant qu\'elles s\'envolent.',
      placeholder: 'Ex : offre d\'audit sécurité pour PME, newsletter payante…',
      cats: ['Idée de business', 'Offre', 'Marketing', 'Vente', 'Partenariat', 'Process', 'Autre'],
      convert: ['Business', 'Ajouter comme business à lancer (idée)'],
    },
  },
  skills: {
    name: 'Skills', short: 'Skills', color: '#a78bfa', eyebrow: 'Domaine · Compétences',
    desc: 'Tes compétences, ce que tu vas apprendre, tes objectifs, tes plans d\'action et tes idées pour progresser.',
    tabs: [['stats', 'Statistiques'], ['objectives', 'Objectifs'], ['skills', 'Compétences'], ['plans', 'Plans d\'action'], ['brainstorm', 'Brainstorm']],
    brainstorm: {
      intro: 'Compétences à explorer, méthodes d\'apprentissage, projets pratiques, habitudes à installer…',
      placeholder: 'Ex : apprendre Rust en codant un scanner de ports…',
      cats: ['Compétence', 'Méthode', 'Projet pratique', 'Ressource', 'Habitude', 'Autre'],
      convert: ['Compétence', 'Ajouter comme compétence à apprendre'],
    },
  },
};
const DOM_DEFAULT = () => ({ roadmap: [], weekly: {}, schedule: [], resources: [], notes: [], certs: [], achievements: [], ventures: [], skills: [], ideas: [] });
const IDEA_COLS = [['raw', 'Idées brutes'], ['explore', 'À creuser'], ['keep', 'Retenues']];
function ensureDomains() {
  S.domains = S.domains || {};
  for (const k in DOMAINS) S.domains[k] = Object.assign(DOM_DEFAULT(), S.domains[k] || {});
}
ensureDomains();

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const LEVELS = ['Pas commencé', 'Débutant', 'Notions', 'Intermédiaire', 'Avancé', 'Expert'];
const CERT_STATUS = { planned: ['Prévue', 'badge info'], prep: ['En préparation', 'badge med'], obtained: ['Obtenue', 'badge ok'] };
const VENT_STATUS = { active: ['En activité', 'badge ok'], launch: ['À lancer', 'badge med'], idea: ['Idée', 'badge info'], paused: ['En pause', 'badge'] };
const RES_STATUS = { todo: 'À voir', doing: 'En cours', done: 'Terminé' };
const RES_TYPES = ['Cours', 'Livre', 'Vidéo', 'Plateforme', 'Article', 'Podcast', 'Autre'];
const ACH_TYPES = ['CTF', 'Lab / Box', 'Badge', 'Projet', 'Bug bounty', 'Write-up', 'Autre'];
const ROADMAP_TEMPLATES = {
  cyber: ['Bases réseau : TCP/IP, DNS, HTTP, modèle OSI', 'Linux & ligne de commande', 'Scripting Bash & Python', 'Sécurité web : OWASP Top 10', 'Énumération & exploitation (labs / boxes Easy)', 'Préparer et passer l\'eJPT', 'Privilege escalation Linux & Windows', 'Active Directory : attaques courantes', 'Rédiger des rapports de pentest', 'Préparer l\'OSCP'],
  business: ['Valider une idée (10 interviews clients)', 'Définir l\'offre et le pricing', 'Créer une présence en ligne (site, réseaux)', 'Acquisition : prospection & contenu', 'Vente & négociation', 'Bases de compta, statut et fiscalité', 'Automatiser et déléguer', 'Lancer le business suivant'],
  skills: ['Choisir 3 compétences prioritaires', 'Mettre en place une routine quotidienne', 'Suivre un cours structuré', 'Réaliser un projet pratique', 'Obtenir un retour (mentor, communauté)', 'Enseigner / partager ce que j\'ai appris'],
};
const RM_COLS = [['todo', 'À faire'], ['doing', 'En cours'], ['done', 'Terminé']];

I.back = svg('<path d="M19 12H5M11 6l-6 6 6 6"/>');
I.plus = svg('<path d="M12 5v14M5 12h14"/>');
I.link = svg('<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>');
I.clock = svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>');

const weekStart = (d) => addDays(d, -((parseYmd(d).getDay() + 6) % 7));
function isoWeek(d) {
  const x = parseYmd(d); x.setDate(x.getDate() + 3 - ((x.getDay() + 6) % 7));
  const w1 = new Date(x.getFullYear(), 0, 4);
  return 1 + Math.round(((x - w1) / 86400000 - 3 + ((w1.getDay() + 6) % 7)) / 7);
}
const toMin = (hm) => { const [h, m] = String(hm || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const fmtDur = (min) => `${Math.floor(min / 60)}h${min % 60 ? pad(min % 60) : ''}`;
const dowIdx = (d) => (parseYmd(d).getDay() + 6) % 7;
const fmtDY = (s) => parseYmd(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const D = (k) => S.domains[k];
const domGoals = (k) => S.goals.filter((g) => g.domain === k);
const domObjs = (k) => S.objectives.filter((o) => o.domain === k);
const weekTasks = (k, w) => D(k).weekly[w] || [];
const slotMin = (s) => Math.max(0, toMin(s.end) - toMin(s.start));
const focusWeek = (k) => { const w = weekStart(today()); return S.pomodoro.sessions.filter((x) => x.domain === k && x.date >= w).reduce((a, x) => a + x.minutes, 0); };
const schedMinutes = (k) => D(k).schedule.reduce((a, s) => a + slotMin(s), 0);
const roadmapRatio = (k) => { const r = D(k).roadmap; return r.length ? r.filter((x) => x.status === 'done').length / r.length : 0; };
const avgGoals = (list) => { const a = list.filter((g) => g.status === 'active'); return a.length ? a.reduce((s, g) => s + goalProgress(g), 0) / a.length : 0; };
const skillStatus = (s) => (s.level >= s.target ? 'mastered' : s.level > 0 ? 'learning' : 'todo');
const byStart = (a, b) => toMin(a.start) - toMin(b.start);
const byTarget = (a, b) => (a.target || '9999').localeCompare(b.target || '9999');
const findIn = (arr, id) => arr.find((x) => x.id === id);
const statCard = (lbl, val, sub = '', v = null, color = 'var(--dom)') =>
  `<div class="card stat"><div class="lbl">${lbl}</div><div class="val">${val}</div>${v !== null ? bar(v, color) : ''}${sub ? `<div class="small muted" style="margin-top:8px">${sub}</div>` : ''}</div>`;

ui.domTab = { cyber: 'stats', business: 'stats', skills: 'stats' };
ui.ideaCat = { cyber: '', business: '', skills: '' };
ui.domWeek = {};
const curWeek = (k) => ui.domWeek[k] || weekStart(today());

// =========================================================
// PAGE DOMAINE
// =========================================================
for (const k in DOMAINS) {
  views[k] = () => domainView(k);
  EYEBROW[k] = () => DOMAINS[k].eyebrow;
}
function domainView(k) {
  const cfg = DOMAINS[k];
  if (!cfg.tabs.some(([t]) => t === ui.domTab[k])) ui.domTab[k] = 'stats';
  const tab = ui.domTab[k];
  const body = { stats: domStats, objectives: domGoalsTab, plans: domPlans, brainstorm: domBrainstorm, certs: cyberCerts, ventures: bizVentures, skills: skillsTab }[tab](k);
  const head = {
    stats: `<a class="btn" href="#planning" data-act="planFor" data-k="${k}">${I.clock} Emploi du temps</a>`,
    objectives: `<button class="btn" data-act="domNewObj" data-k="${k}">${I.plus} Objectif</button><button class="btn primary" data-act="domNewGoal" data-k="${k}">${I.plus} Nouveau goal</button>`,
    plans: `<button class="btn primary" data-act="rmNew" data-k="${k}">${I.plus} Étape du plan</button>`,
    brainstorm: `<button class="btn primary" data-act="ideaNew" data-k="${k}">${I.plus} Nouvelle idée</button>`,
    certs: `<button class="btn primary" data-act="certNew">${I.plus} Certification</button>`,
    ventures: `<button class="btn primary" data-act="ventNew">${I.plus} Business</button>`,
    skills: `<button class="btn primary" data-act="skillNew">${I.plus} Compétence</button>`,
  }[tab] || '';
  return `<div style="--dom:${cfg.color}">
    <div class="page-head dom-head"><div><h1>${cfg.name}</h1><p>${cfg.desc}</p></div><div class="row">${head}</div></div>
    <div class="dom-tabs">${cfg.tabs.map(([t, l]) => `<button class="${t === tab ? 'active' : ''}" data-act="domTab" data-k="${k}" data-t="${t}">${l}</button>`).join('')}</div>
    ${body}</div>`;
}

// ---------- Statistiques ----------
function domStats(k) {
  const d = D(k), t = today(), w = weekStart(t);
  const goals = domGoals(k).filter((g) => g.status === 'active');
  const objs = domObjs(k), objDone = objs.filter((o) => o.done).length;
  const late = objs.filter((o) => !o.done && o.deadline && o.deadline < t);
  const wt = weekTasks(k, w), wd = wt.filter((x) => x.done).length;
  const rmDone = d.roadmap.filter((r) => r.status === 'done').length;
  const sess = S.pomodoro.sessions.filter((x) => x.domain === k);
  const focusAll = sess.reduce((a, x) => a + x.minutes, 0);
  const ideasOpen = d.ideas.filter((i) => i.status !== 'drop').length;
  let special;
  if (k === 'cyber') { const ob = d.certs.filter((c) => c.status === 'obtained').length; special = statCard('Certifications', `${ob}<small> / ${d.certs.length}</small>`, `${d.certs.filter((c) => c.status === 'prep').length} en préparation · ${d.achievements.length} achievement(s)`, d.certs.length ? ob / d.certs.length : 0, 'var(--pos)'); }
  else if (k === 'business') { const act = d.ventures.filter((v) => v.status === 'active'); special = statCard('Revenu mensuel', `<span class="pos">${money(act.reduce((a, v) => a + (+v.revenue || 0), 0))}</span>`, `${act.length} business actif(s) · ${d.ventures.filter((v) => v.status === 'launch' || v.status === 'idea').length} à lancer`); }
  else { const avg = d.skills.length ? d.skills.reduce((a, s) => a + s.level, 0) / d.skills.length : 0; special = statCard('Niveau moyen', `${avg.toFixed(1)}<small> / 5</small>`, `${d.skills.filter((s) => skillStatus(s) === 'mastered').length}/${d.skills.length} compétence(s) maîtrisée(s)`, avg / 5); }

  // Focus sur 8 semaines (pomodoro de ce domaine)
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(w, (i - 7) * 7));
  const wMin = weeks.map((ws) => sess.filter((x) => x.date >= ws && x.date < addDays(ws, 7)).reduce((a, x) => a + x.minutes, 0));
  const maxW = Math.max(60, ...wMin);
  // Objectifs par période
  const perPeriod = Object.entries(PERIODS).map(([p, l]) => { const all = objs.filter((o) => (o.period || 'custom') === p); return [l, all.filter((o) => o.done).length, all.length]; }).filter(([, , n]) => n);
  // Échéances à 30 jours
  const until = addDays(t, 30), inR = (x) => x && x <= until;
  const dl = [
    ...objs.filter((o) => !o.done && inR(o.deadline)).map((o) => ({ date: o.deadline, title: '🚩 ' + o.title })),
    ...goals.filter((g) => inR(g.deadline)).map((g) => ({ date: g.deadline, title: '🎯 ' + g.title })),
    ...domainCalendarItems('0000-01-01', until).filter((x) => x.color === DOMAINS[k].color),
  ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);

  return `
  <div class="grid g4 mb">
    ${statCard('Objectifs atteints', `${objDone}<small> / ${objs.length}</small>`, objs.length ? `${pct(objDone / objs.length)} de réussite` : 'Aucun objectif encore', objs.length ? objDone / objs.length : 0, 'var(--pos)')}
    ${statCard('En retard', `<span class="${late.length ? 'neg' : ''}">${late.length}</span>`, late.length ? 'objectif(s) à rattraper' : 'Tout est dans les temps')}
    ${statCard('Goals actifs', `${goals.length}`, goals.length ? `Progression moyenne ${pct(avgGoals(goals))}` : 'Aucun goal pour l\'instant', goals.length ? avgGoals(goals) : null)}
    ${special}
    ${statCard('Plan d\'action', `${rmDone}<small> / ${d.roadmap.length}</small>`, 'étapes terminées', roadmapRatio(k))}
    ${statCard(`Semaine ${isoWeek(t)}`, `${wd}<small> / ${wt.length}</small>`, 'actions de la semaine faites', wt.length ? wd / wt.length : 0)}
    ${statCard('Focus cette semaine', `${fmtDur(focusWeek(k))}<small> / ${fmtDur(schedMinutes(k))}</small>`, 'réel (pomodoro) vs planifié', schedMinutes(k) ? focusWeek(k) / schedMinutes(k) : 0)}
    ${statCard('Focus total', fmtDur(focusAll), `${sess.length} session(s) · ${ideasOpen} idée(s) en brainstorm`)}
  </div>
  <div class="grid g2">
    <div class="card"><div class="card-head"><h2>Objectifs par période</h2><span class="sub">${objDone}/${objs.length} atteints</span><span class="spacer"></span><button class="btn sm ghost" data-act="domTab" data-k="${k}" data-t="objectives">Objectifs ${I.arrow}</button></div>
      ${perPeriod.length ? perPeriod.map(([l, dn, n]) => `<div class="cat-row"><span>${l}</span>${bar(dn / n, 'var(--dom)')}<span class="amt">${dn} / ${n}</span></div>`).join('')
        : '<div class="empty">Fixe tes premiers objectifs pour voir tes statistiques.</div>'}
      ${late.length ? `<h3 style="margin:16px 0 8px">En retard</h3><div class="list">${late.slice(0, 4).map(objItem).join('')}</div>` : ''}</div>
    <div class="card"><div class="card-head"><h2>Focus · 8 semaines</h2><span class="sub">${fmtDur(wMin.reduce((a, b) => a + b, 0))} au total</span></div>
      <div class="bars">${weeks.map((ws, i) => `<div class="b ${i === 7 ? 'today' : ''}" title="Semaine ${isoWeek(ws)} : ${fmtDur(wMin[i])}"><div style="height:${(wMin[i] / maxW) * 100}%;background:var(--dom)"></div><span>S${isoWeek(ws)}</span></div>`).join('')}</div></div>
    <div class="card"><div class="card-head"><h2>Progression des goals</h2><span class="spacer"></span><button class="btn sm ghost" data-act="domTab" data-k="${k}" data-t="objectives">Goals ${I.arrow}</button></div>
      <div class="list" style="gap:14px">${goals.length ? goals.map((g) => { const tp = timeProgress(g.startDate, g.deadline), p = goalProgress(g);
        return `<div><div class="row" style="margin-bottom:6px"><b>${esc(g.title)}</b><span class="spacer"></span>${tp !== null ? (p >= tp ? '<span class="badge ok">Dans les temps</span>' : '<span class="badge late">En retard</span>') : ''}<b class="small">${pct(p)}</b></div>${bar(p, g.color || 'var(--dom)')}</div>`; }).join('')
        : '<div class="empty">Aucun goal actif dans ce domaine.</div>'}</div></div>
    <div class="card"><div class="card-head"><h2>Prochaines échéances</h2><span class="sub">30 prochains jours</span></div>
      <div class="list">${dl.length ? dl.map((x) => `<div class="item"><span class="txt">${esc(x.title)}</span>${deadlineBadge(x.date, false)}</div>`).join('') : '<div class="empty">Aucune échéance proche.</div>'}</div></div>
    ${domTodosCard(k)}
    ${todaySlotsCard([k], 'Aujourd\'hui · emploi du temps')}
    <div class="span2">${overviewSpecial(k)}</div>
  </div>`;
}
function domTodosCard(k) {
  const t = today(), list = todosOf(t).filter((x) => x.domain === k && !x.moved).sort((a, b) => a.done - b.done || prioRank(a.prio) - prioRank(b.prio));
  const done = list.filter((x) => x.done).length;
  return `<div class="card"><div class="card-head"><h2>To-do du jour</h2><span class="sub">${done}/${list.length}</span><span class="spacer"></span><a class="btn sm ghost" href="#day" data-act="goDay" data-date="${t}">Journée ${I.arrow}</a></div>
    ${bar(list.length ? done / list.length : 0, 'var(--dom)')}
    <form class="inline-form" data-form="addTodo" data-date="${t}" style="margin:12px 0 8px"><input name="text" placeholder="Tâche ${DOMAINS[k].short} pour aujourd'hui…" required autocomplete="off"/><input type="hidden" name="domain" value="${k}"/><button class="btn dark">Ajouter</button></form>
    <div class="list">${list.length ? list.slice(0, 10).map((x) => todoItem(x, t, true)).join('') : '<div class="empty">Aucune tâche de ce domaine aujourd\'hui.</div>'}</div></div>`;
}
function overviewSpecial(k) {
  const d = D(k);
  if (k === 'cyber') {
    const open = d.certs.filter((c) => c.status !== 'obtained').sort(byTarget);
    const obt = d.certs.filter((c) => c.status === 'obtained');
    const ach = [...d.achievements].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
    return `<div class="card"><div class="card-head"><h2>Certifications</h2><span class="sub">${obt.length} obtenue(s)</span><span class="spacer"></span><button class="btn sm ghost" data-act="domTab" data-k="cyber" data-t="certs">Tout voir ${I.arrow}</button></div>
      <div class="list" style="gap:14px">${open.length ? open.slice(0, 4).map((c) => `<div><div class="row" style="margin-bottom:6px"><b>${esc(c.name)}</b><span class="${CERT_STATUS[c.status][1]}">${CERT_STATUS[c.status][0]}</span><span class="spacer"></span>${c.target ? deadlineBadge(c.target, false) : ''}<b class="small">${c.progress || 0}%</b></div>${bar((c.progress || 0) / 100, 'var(--dom)')}</div>`).join('')
        : '<div class="empty">Aucune certification en cours.</div>'}</div>
      ${ach.length ? `<h3 style="margin:18px 0 8px">Derniers achievements</h3><div class="list">${ach.map((a) => `<div class="item"><span>${I.trophy}</span><span class="txt">${esc(a.title)}</span><span class="badge">${esc(a.type)}</span><span class="meta-date">${fmtShort(a.date)}</span></div>`).join('')}</div>` : ''}</div>`;
  }
  if (k === 'business') {
    const act = d.ventures.filter((v) => v.status === 'active');
    const next = d.ventures.filter((v) => v.status === 'launch' || v.status === 'idea').sort((a, b) => (a.launch || '9999').localeCompare(b.launch || '9999'));
    return `<div class="card"><div class="card-head"><h2>Mes business</h2><span class="sub">${money(act.reduce((a, v) => a + (+v.revenue || 0), 0))} / mois</span><span class="spacer"></span><button class="btn sm ghost" data-act="domTab" data-k="business" data-t="ventures">Tout voir ${I.arrow}</button></div>
      <h3 style="margin-bottom:8px">En activité</h3>
      <div class="list" style="margin-bottom:14px">${act.length ? act.map((v) => `<div class="item"><span class="dot" style="background:var(--pos)"></span><span class="txt"><b>${esc(v.name)}</b>${v.next ? `<div class="small muted">→ ${esc(v.next)}</div>` : ''}</span><span class="tx-amt pos">${money(v.revenue || 0)}</span></div>`).join('') : '<div class="muted small">Aucun business actif.</div>'}</div>
      <h3 style="margin-bottom:8px">À lancer ensuite</h3>
      <div class="list">${next.length ? next.map((v) => `<div class="item"><span class="dot" style="background:var(--dom)"></span><span class="txt">${esc(v.name)}</span><span class="${VENT_STATUS[v.status][1]}">${VENT_STATUS[v.status][0]}</span>${v.launch ? deadlineBadge(v.launch, false) : ''}</div>`).join('') : '<div class="muted small">Rien en attente.</div>'}</div></div>`;
  }
  const learning = d.skills.filter((s) => skillStatus(s) === 'learning');
  const todo = d.skills.filter((s) => skillStatus(s) === 'todo');
  return `<div class="card"><div class="card-head"><h2>En cours d'apprentissage</h2><span class="sub">${d.skills.filter((s) => skillStatus(s) === 'mastered').length}/${d.skills.length} maîtrisées</span><span class="spacer"></span><button class="btn sm ghost" data-act="domTab" data-k="skills" data-t="skills">Tout voir ${I.arrow}</button></div>
    <div class="list">${learning.length ? learning.slice(0, 6).map(skillRow).join('') : '<div class="empty">Aucune compétence en cours.</div>'}</div>
    ${todo.length ? `<h3 style="margin:16px 0 8px">Prochaines à apprendre</h3><div class="row">${todo.slice(0, 8).map((s) => `<span class="badge">${esc(s.name)}</span>`).join('')}</div>` : ''}</div>`;
}

// ---------- Goals & objectifs ----------
function domGoalsTab(k) {
  const goals = domGoals(k);
  const objs = sortObjectives(domObjs(k));
  return `
  <div class="grid g2">${goals.length ? goals.map(goalCard).join('') : `<div class="card empty span2">Aucun goal ${DOMAINS[k].short} pour l'instant. Clique sur « Nouveau goal ».</div>`}</div>
  <div class="card section-gap"><div class="card-head"><h2>Objectifs</h2><span class="sub">${objs.filter((o) => o.done).length}/${objs.length} atteints</span><span class="spacer"></span>
    <button class="btn sm" data-act="domNewObj" data-k="${k}">${I.plus} Objectif</button></div>
    <div class="list">${objs.length ? objs.map(objItem).join('') : '<div class="empty">Aucun objectif. Fixe tes objectifs de la semaine, du mois ou de l\'année.</div>'}</div></div>`;
}

// ---------- Plans d'action ----------
function domPlans(k) {
  const d = D(k);
  return `
  <div class="card mb"><div class="card-head"><h2>Plan d'action long terme</h2><span class="sub">${pct(roadmapRatio(k))} accompli · ${d.roadmap.length} étape(s)</span></div>
    ${bar(roadmapRatio(k), 'var(--dom)', 'lg')}
    ${d.roadmap.length ? '' : `<div class="template-callout"><div><b>Pas encore de plan d'action ?</b><div class="small muted">Charge un parcours type (${ROADMAP_TEMPLATES[k].length} étapes) puis adapte-le à ta façon.</div></div><button class="btn sm" data-act="rmTemplate" data-k="${k}">Charger le plan type</button></div>`}
    <div class="kanban">${RM_COLS.map(([s, l]) => {
      const items = d.roadmap.filter((r) => r.status === s).sort(byTarget);
      return `<div class="kcol"><div class="kcol-head"><span>${l}</span><span class="badge">${items.length}</span></div>
        ${items.map((r) => roadmapCard(k, r)).join('')}
        ${s === 'todo' ? `<form class="inline-form" data-form="addRoadmap" data-k="${k}"><input name="text" placeholder="Nouvelle étape…" required autocomplete="off"/><button class="btn sm">${I.plus}</button></form>` : ''}</div>`;
    }).join('')}</div></div>
  <div class="grid g2">
    ${weeklyCard(k)}
    ${resourcesCard(k)}
  </div>`;
}
function roadmapCard(k, r) {
  const i = RM_COLS.findIndex(([s]) => s === r.status);
  return `<div class="kcard ${r.status}"><div class="row" style="gap:6px;align-items:flex-start;flex-wrap:nowrap">
    <span class="txt" style="flex:1;font-weight:500">${esc(r.title)}</span>
    <span class="actions">${i > 0 ? `<button class="icon-btn" title="Reculer" data-act="rmMove" data-k="${k}" data-id="${r.id}" data-d="-1">${I.back}</button>` : ''}
      ${i < 2 ? `<button class="icon-btn" title="Avancer" data-act="rmMove" data-k="${k}" data-id="${r.id}" data-d="1">${I.arrow}</button>` : ''}
      <button class="icon-btn" title="Modifier" data-act="rmEdit" data-k="${k}" data-id="${r.id}">${I.edit}</button>
      <button class="icon-btn" title="Supprimer" data-act="delRm" data-k="${k}" data-id="${r.id}">${I.trash}</button></span></div>
    ${r.note ? `<div class="small muted">${esc(r.note)}</div>` : ''}
    ${r.target ? deadlineBadge(r.target, r.status === 'done') : ''}</div>`;
}
function weeklyCard(k) {
  const w = curWeek(k), list = weekTasks(k, w), done = list.filter((x) => x.done).length;
  const prev = weekTasks(k, addDays(w, -7)).filter((x) => !x.done && !x.moved);
  return `<div class="card"><div class="card-head"><h2>Actions de la semaine</h2><span class="spacer"></span>
      <button class="icon-btn" title="Semaine précédente" data-act="domWeek" data-k="${k}" data-n="-7">${I.back}</button>
      <span class="small" style="min-width:128px;text-align:center;font-weight:500">Sem. ${isoWeek(w)} · ${fmtShort(w)}</span>
      <button class="icon-btn" title="Semaine suivante" data-act="domWeek" data-k="${k}" data-n="7">${I.arrow}</button></div>
    ${bar(list.length ? done / list.length : 0, 'var(--dom)')}
    <form class="inline-form" data-form="addWeekly" data-k="${k}" style="margin:12px 0 8px"><input name="text" placeholder="À faire cette semaine…" required autocomplete="off"/><button class="btn dark">Ajouter</button></form>
    ${prev.length ? `<div class="item warn"><span class="txt">${prev.length} tâche(s) non terminée(s) la semaine d'avant</span><button class="btn sm" data-act="weeklyCarry" data-k="${k}">Reprendre</button></div>` : ''}
    <div class="list">${list.length ? list.map((x) => `<div class="item ${x.done ? 'done' : ''} ${x.moved ? 'moved' : ''}">
      <input type="checkbox" data-change="toggleWeekly" data-k="${k}" data-w="${w}" data-id="${x.id}" ${x.done ? 'checked' : ''} ${x.moved ? 'disabled' : ''}/>
      <span class="txt">${esc(x.text)}${x.moved ? ' <span class="small muted">→ reportée</span>' : ''}</span>
      <span class="actions"><button class="icon-btn" data-act="delWeekly" data-k="${k}" data-w="${w}" data-id="${x.id}">${I.trash}</button></span></div>`).join('')
      : '<div class="empty">Rien de planifié pour cette semaine.</div>'}</div></div>`;
}
function resourcesCard(k) {
  const r = [...D(k).resources].sort((a, b) => Object.keys(RES_STATUS).indexOf(a.status) - Object.keys(RES_STATUS).indexOf(b.status));
  return `<div class="card"><div class="card-head"><h2>Ressources</h2><span class="sub">${r.filter((x) => x.status === 'done').length}/${r.length} terminées</span><span class="spacer"></span>
    <button class="btn sm" data-act="resNew" data-k="${k}">${I.plus} Ressource</button></div>
    <div class="list">${r.length ? r.map((x) => `<div class="item ${x.status === 'done' ? 'done' : ''}">
      <span class="badge">${esc(x.type)}</span>
      <span class="txt">${x.url ? `<a class="link" href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>` : esc(x.title)}</span>
      <button class="badge ${x.status === 'doing' ? 'med' : x.status === 'done' ? 'ok' : ''}" style="border:none;cursor:pointer" title="Changer le statut" data-act="resCycle" data-k="${k}" data-id="${x.id}">${RES_STATUS[x.status]}</button>
      <span class="actions"><button class="icon-btn" data-act="resEdit" data-k="${k}" data-id="${x.id}">${I.edit}</button><button class="icon-btn" data-act="delRes" data-k="${k}" data-id="${x.id}">${I.trash}</button></span></div>`).join('')
      : '<div class="empty">Cours, livres, plateformes… note ce que tu utilises pour apprendre.</div>'}</div></div>`;
}
function notesCard(k) {
  const n = [...D(k).notes].sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="card span2"><div class="card-head"><h2>Leçons & notes</h2><span class="sub">Ce que tu retiens, tes déclics, tes erreurs à ne pas refaire</span></div>
    <form class="inline-form" data-form="addNote" data-k="${k}" style="margin-bottom:12px"><input name="text" placeholder="Une leçon apprise aujourd'hui…" required autocomplete="off"/><button class="btn dark">Noter</button></form>
    <div class="timeline">${n.length ? n.map((x) => `<div class="tl-item"><span class="tl-dot"></span><div class="txt" style="flex:1">${esc(x.text)}</div><span class="meta-date">${fmtShort(x.date)}</span>
      <span class="actions"><button class="icon-btn" data-act="delNote" data-k="${k}" data-id="${x.id}">${I.trash}</button></span></div>`).join('') : '<div class="empty">Aucune note pour l\'instant.</div>'}</div></div>`;
}

// ---------- Emploi du temps (utilisé par le Workspace) ----------
function timetable(slots, k) {
  let minH = 7, maxH = 22;
  slots.forEach((s) => { minH = Math.min(minH, Math.floor(toMin(s.start) / 60)); maxH = Math.max(maxH, Math.ceil(toMin(s.end) / 60)); });
  const HP = 44, ti = dowIdx(today()), now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
  const hours = Array.from({ length: maxH - minH }, (_, i) => minH + i);
  return `<div class="tt-wrap"><div class="tt" style="--hp:${HP}px">
    <div class="tt-hours"><div class="tt-dh"></div>${hours.map((h) => `<div class="tt-h">${pad(h)}:00</div>`).join('')}</div>
    ${DAYS.map((dn, di) => { const ds = slots.filter((s) => s.day === di);
      return `<div class="tt-col ${di === ti ? 'today' : ''}"><div class="tt-dh">${dn.slice(0, 3)}<small>${ds.length ? fmtDur(ds.reduce((a, s) => a + slotMin(s), 0)) : '—'}</small></div>
      <div class="tt-body" style="height:${(maxH - minH) * HP}px" data-act="ttAdd" data-k="${k}" data-day="${di}" data-min="${minH}" data-hp="${HP}">
        ${hours.map(() => '<div class="tt-line"></div>').join('')}
        ${di === ti && nowMin >= minH * 60 && nowMin <= maxH * 60 ? `<div class="tt-now" style="top:${((nowMin - minH * 60) / 60) * HP}px"></div>` : ''}
        ${ds.map((s) => { const top = ((toMin(s.start) - minH * 60) / 60) * HP, h = Math.max(20, (slotMin(s) / 60) * HP - 2);
          return `<div class="tt-slot" style="top:${top}px;height:${h}px;--c:${s.color || DOMAINS[s.k].color}" data-act="ttEdit" data-k="${s.k}" data-id="${s.id}" title="${esc(s.title)} · ${s.start}–${s.end}">
            <b>${esc(s.title)}</b>${h > 30 ? `<span>${s.start}–${s.end}</span>` : ''}</div>`; }).join('')}
      </div></div>`; }).join('')}
  </div></div>`;
}
function todaySlotsCard(keys, title = 'Emploi du temps · aujourd\'hui') {
  const t = today(), di = dowIdx(t), now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
  const slots = keys.flatMap((k) => D(k).schedule.filter((s) => s.day === di).map((s) => ({ ...s, k }))).sort(byStart);
  const total = slots.reduce((a, s) => a + slotMin(s), 0);
  return `<div class="card"><div class="card-head"><h2>${title}</h2><span class="sub">${DAYS[di]} · ${fmtDur(total)}</span></div>
    ${slots.length ? slots.map((s) => { const live = nowMin >= toMin(s.start) && nowMin < toMin(s.end), past = nowMin >= toMin(s.end);
      return `<div class="slot-row ${live ? 'now' : ''} ${past ? 'past' : ''}" style="--c:${s.color || DOMAINS[s.k].color}">
        <span class="time">${s.start} – ${s.end}</span><span class="txt" style="flex:1"><b>${esc(s.title)}</b>${keys.length > 1 ? ` <span class="small muted">· ${DOMAINS[s.k].short}</span>` : ''}</span>
        ${live ? '<span class="live">● En cours</span>' : past ? '<span class="small muted">✓</span>' : `<span class="small muted">dans ${fmtDur(toMin(s.start) - nowMin)}</span>`}
        ${past ? '' : `<button class="icon-btn" title="Lancer un focus sur ce créneau" data-act="slotFocus" data-k="${s.k}" data-t="${esc(s.title)}">${I.play}</button>`}</div>`; }).join('')
      : `<div class="empty">Aucun créneau prévu aujourd'hui. <a class="link" href="#planning" data-act="planFor" data-k="${keys.length === 1 ? keys[0] : 'all'}">Construire ton emploi du temps</a></div>`}</div>`;
}

// ---------- Cyber : certifs & achievements ----------
function cyberCerts() {
  const d = D('cyber');
  const order = ['prep', 'planned', 'obtained'];
  const certs = [...d.certs].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || byTarget(a, b));
  const ach = [...d.achievements].sort((a, b) => b.date.localeCompare(a.date));
  const n = (s) => d.certs.filter((c) => c.status === s).length;
  const year = String(new Date().getFullYear());
  return `
  <div class="grid g4 mb">
    ${statCard('Obtenues', `${n('obtained')}<small> / ${d.certs.length}</small>`, '', d.certs.length ? n('obtained') / d.certs.length : 0, 'var(--pos)')}
    ${statCard('En préparation', `${n('prep')}`, certs.find((c) => c.status === 'prep')?.name ? 'Focus : ' + esc(certs.find((c) => c.status === 'prep').name) : '')}
    ${statCard('Prévues', `${n('planned')}`, 'dans ta roadmap')}
    ${statCard('Achievements', `${ach.length}`, `${ach.filter((a) => a.date.startsWith(year)).length} cette année`)}
  </div>
  <h2 class="sec-title">Certifications</h2>
  <div class="grid g3 mb">${certs.length ? certs.map(certCard).join('') : '<div class="card empty span2">Ajoute tes certifications : celles obtenues, en préparation ou prévues.</div>'}</div>
  <div class="card"><div class="card-head"><h2>Achievements</h2><span class="sub">CTF, labs, badges, projets, bug bounty…</span></div>
    <form class="inline-form" data-form="addAch" style="margin-bottom:14px">
      <input name="text" placeholder="Ex : 1er flag sur un CTF, 50 machines rootées…" required autocomplete="off"/>
      <select name="type">${ACH_TYPES.map((x) => `<option>${x}</option>`).join('')}</select>
      <input type="date" name="date" value="${today()}" required/>
      <button class="btn dark">Ajouter</button></form>
    <div class="timeline">${ach.length ? ach.map((a) => `<div class="tl-item"><span class="tl-dot"></span>
      <div class="txt" style="flex:1"><b>${esc(a.title)}</b> <span class="badge">${esc(a.type)}</span></div>
      <span class="meta-date" style="width:96px;text-align:right">${fmtDY(a.date)}</span>
      <span class="actions"><button class="icon-btn" data-act="delAch" data-id="${a.id}">${I.trash}</button></span></div>`).join('')
      : '<div class="empty">Aucun achievement encore — le premier arrive vite.</div>'}</div></div>`;
}
function certCard(c) {
  const [lbl, cls] = CERT_STATUS[c.status] || CERT_STATUS.planned;
  const ok = c.status === 'obtained';
  return `<div class="card cert ${c.status}"><div class="card-head" style="margin-bottom:10px;align-items:flex-start"><div><h2>${esc(c.name)}</h2><div class="small muted">${esc(c.provider || '')}</div></div><span class="${cls}">${lbl}</span></div>
    ${ok ? `<div class="row small"><span class="badge ok">${I.trophy} ${c.obtained ? fmtDY(c.obtained) : 'Obtenue'}</span>${c.score ? `<span class="muted">Score : ${esc(c.score)}</span>` : ''}</div>
      ${c.credential ? `<div class="small muted" style="margin-top:8px">ID : ${esc(c.credential)}</div>` : ''}`
    : `<div class="row small" style="margin-bottom:6px"><span class="muted">Préparation</span><span class="spacer"></span><b>${c.progress || 0}%</b></div>${bar((c.progress || 0) / 100, 'var(--dom)')}
      <div class="row" style="margin-top:10px">${c.target ? deadlineBadge(c.target, false) : '<span class="badge">Pas de date</span>'}${c.cost ? `<span class="badge">${money(c.cost)}</span>` : ''}</div>`}
    ${c.note ? `<div class="small muted" style="margin-top:10px">${esc(c.note)}</div>` : ''}
    <div class="row" style="margin-top:auto;padding-top:14px">${ok ? '' : `<button class="btn sm" data-act="certProg" data-id="${c.id}">+10%</button><button class="btn sm" data-act="certDone" data-id="${c.id}">${I.trophy} Obtenue</button>`}
      <span class="spacer"></span><button class="icon-btn" title="Modifier" data-act="certEdit" data-id="${c.id}">${I.edit}</button><button class="icon-btn" title="Supprimer" data-act="delCert" data-id="${c.id}">${I.trash}</button></div></div>`;
}

// ---------- Business : mes business ----------
function bizVentures() {
  const v = D('business').ventures;
  const act = v.filter((x) => x.status === 'active');
  const next = v.filter((x) => x.status === 'launch' || x.status === 'idea').sort((a, b) => (a.status === 'launch' ? 0 : 1) - (b.status === 'launch' ? 0 : 1) || (a.launch || '9999').localeCompare(b.launch || '9999'));
  const paused = v.filter((x) => x.status === 'paused');
  const rev = act.reduce((a, x) => a + (+x.revenue || 0), 0);
  const nl = next.find((x) => x.launch);
  return `
  <div class="grid g4 mb">
    ${statCard('En activité', `${act.length}`, 'business sur lesquels tu travailles')}
    ${statCard('Revenu mensuel', `<span class="pos">${money(rev)}</span>`, 'cumulé, business actifs')}
    ${statCard('À lancer', `${next.length}`, `${next.filter((x) => x.status === 'idea').length} idée(s) · ${next.filter((x) => x.status === 'launch').length} en préparation`)}
    ${statCard('Prochain lancement', nl ? esc(nl.name) : '—', nl ? `${daysBetween(today(), nl.launch) >= 0 ? 'J-' + daysBetween(today(), nl.launch) : 'date dépassée'} · ${fmtDY(nl.launch)}` : 'Fixe une date de lancement')}
  </div>
  <h2 class="sec-title"><span class="dot" style="background:var(--pos)"></span> En activité</h2>
  <div class="grid g2 mb">${act.length ? act.map(ventureCard).join('') : '<div class="card empty span2">Ajoute les business sur lesquels tu travailles.</div>'}</div>
  <h2 class="sec-title"><span class="dot" style="background:var(--dom)"></span> À lancer ensuite</h2>
  <div class="grid g2 mb">${next.length ? next.map(ventureCard).join('') : '<div class="card empty span2">Note tes idées et les business que tu lanceras ensuite.</div>'}</div>
  ${paused.length ? `<h2 class="sec-title"><span class="dot" style="background:var(--faint)"></span> En pause</h2><div class="grid g2">${paused.map(ventureCard).join('')}</div>` : ''}`;
}
function ventureCard(x) {
  const [lbl, cls] = VENT_STATUS[x.status] || VENT_STATUS.idea;
  const active = x.status === 'active';
  return `<div class="card venture ${x.status}"><div class="card-head" style="margin-bottom:8px;align-items:flex-start"><div><h2>${esc(x.name)}</h2>
      <div class="row small muted" style="gap:6px;margin-top:4px">${x.role ? `<span>${esc(x.role)}</span>` : ''}${x.link ? `<a class="link" href="${esc(x.link)}" target="_blank" rel="noopener">${I.link}</a>` : ''}</div></div><span class="${cls}">${lbl}</span></div>
    ${x.desc ? `<p class="muted" style="margin:0 0 10px">${esc(x.desc)}</p>` : ''}
    <div class="row">${active ? `<span class="big-num pos">${money(x.revenue || 0)}</span><span class="muted small">/ mois</span>${x.start ? `<span class="spacer"></span><span class="small muted">depuis ${fmtDY(x.start)}</span>` : ''}`
      : x.launch ? deadlineBadge(x.launch, false) : '<span class="badge">Pas de date de lancement</span>'}</div>
    <div class="next-step" data-act="ventNext" data-id="${x.id}" title="Modifier la prochaine étape"><span class="lbl">Prochaine étape</span>${x.next ? esc(x.next) : '<span class="muted">Clique pour définir la prochaine action</span>'}</div>
    <div class="row" style="margin-top:12px">${!active ? `<button class="btn sm" data-act="ventLaunch" data-id="${x.id}">🚀 Lancé !</button>` : ''}
      <span class="spacer"></span><button class="icon-btn" title="Modifier" data-act="ventEdit" data-id="${x.id}">${I.edit}</button><button class="icon-btn" title="Supprimer" data-act="delVent" data-id="${x.id}">${I.trash}</button></div></div>`;
}

// ---------- Skills : compétences ----------
function skillRow(s) {
  const p = s.target ? Math.min(1, s.level / s.target) : 0;
  return `<div class="item skill-row">
    <span class="txt"><b>${esc(s.name)}</b> ${s.category ? `<span class="badge">${esc(s.category)}</span>` : ''}${s.note ? `<div class="small muted">${esc(s.note)}</div>` : ''}</span>
    <span class="lvl" title="${LEVELS[s.level]} → objectif ${LEVELS[s.target]}">${[1, 2, 3, 4, 5].map((n) => `<button class="${n <= s.level ? 'on' : ''} ${n === s.target ? 'tgt' : ''}" data-act="skillLevel" data-id="${s.id}" data-v="${n}" title="Niveau ${n} · ${LEVELS[n]}"></button>`).join('')}</span>
    <span class="small muted" style="width:96px">${LEVELS[s.level]}</span>
    <span style="width:90px">${bar(p, 'var(--dom)')}</span>
    ${s.deadline ? deadlineBadge(s.deadline, s.level >= s.target) : ''}
    <span class="actions"><button class="icon-btn" data-act="skillEdit" data-id="${s.id}">${I.edit}</button><button class="icon-btn" data-act="delSkill" data-id="${s.id}">${I.trash}</button></span></div>`;
}
function skillsTab() {
  const sk = D('skills').skills;
  const grp = (st) => sk.filter((s) => skillStatus(s) === st).sort((a, b) => b.level - a.level || a.name.localeCompare(b.name));
  const cats = {}; sk.forEach((s) => { const c = s.category || 'Autre'; (cats[c] = cats[c] || []).push(s); });
  const avg = sk.length ? sk.reduce((a, s) => a + s.level, 0) / sk.length : 0;
  const sec = (title, list, empty) => `<div class="card mb"><div class="card-head"><h2>${title}</h2><span class="sub">${list.length}</span></div>
    <div class="list">${list.length ? list.map(skillRow).join('') : `<div class="empty">${empty}</div>`}</div></div>`;
  return `
  <div class="grid g4 mb">
    ${statCard('Maîtrisées', `${grp('mastered').length}<small> / ${sk.length}</small>`, 'niveau objectif atteint', sk.length ? grp('mastered').length / sk.length : 0, 'var(--pos)')}
    ${statCard('En cours', `${grp('learning').length}`, 'en progression')}
    ${statCard('À apprendre', `${grp('todo').length}`, 'pas encore commencées')}
    ${statCard('Niveau moyen', `${avg.toFixed(1)}<small> / 5</small>`, sk.length ? LEVELS[Math.round(avg)] : '', avg / 5)}
  </div>
  ${Object.keys(cats).length ? `<div class="card mb"><div class="card-head"><h2>Par catégorie</h2><span class="sub">niveau moyen / 5</span></div>
    ${Object.entries(cats).sort((a, b) => b[1].length - a[1].length).map(([c, l]) => { const a = l.reduce((x, s) => x + s.level, 0) / l.length;
      return `<div class="cat-row"><span>${esc(c)}</span>${bar(a / 5, 'var(--dom)')}<span class="amt">${a.toFixed(1)} · ${l.length} skill(s)</span></div>`; }).join('')}</div>` : ''}
  ${sec('En cours d\'apprentissage', grp('learning'), 'Aucune compétence en cours.')}
  ${sec('Ce que je vais apprendre', grp('todo'), 'Ajoute les compétences que tu veux acquérir (niveau actuel 0).')}
  ${sec('Maîtrisées', grp('mastered'), 'Tes compétences maîtrisées apparaîtront ici.')}
  <p class="small muted">Astuce : clique sur les carrés pour changer ton niveau. Le carré en pointillés marque ton niveau objectif.</p>`;
}

// =========================================================
// TABLEAU DE BORD : récap des domaines
// =========================================================
function domainDashCard(k) {
  const cfg = DOMAINS[k], d = D(k), w = weekStart(today());
  const wt = weekTasks(k, w), wd = wt.filter((x) => x.done).length;
  const goals = domGoals(k).filter((g) => g.status === 'active');
  let spec = '';
  if (k === 'cyber') {
    const prep = d.certs.filter((c) => c.status === 'prep').sort(byTarget)[0];
    spec = `${d.certs.filter((c) => c.status === 'obtained').length} certif(s) obtenue(s) · ${d.achievements.length} achievement(s)${prep ? `<br>En prépa : <b>${esc(prep.name)}</b> (${prep.progress || 0}%)` : ''}`;
  } else if (k === 'business') {
    const act = d.ventures.filter((v) => v.status === 'active');
    spec = `${act.length} business actif(s) · <b class="pos">${money(act.reduce((a, v) => a + (+v.revenue || 0), 0))}</b>/mois<br>${d.ventures.filter((v) => v.status === 'launch' || v.status === 'idea').length} à lancer ensuite`;
  } else {
    spec = `${d.skills.filter((s) => skillStatus(s) === 'mastered').length}/${d.skills.length} maîtrisées · ${d.skills.filter((s) => skillStatus(s) === 'learning').length} en cours<br>${d.skills.filter((s) => skillStatus(s) === 'todo').length} à apprendre`;
  }
  return `<a class="card dom-card" href="#${k}" style="--dom:${cfg.color}">
    <div class="row"><span class="dom-dot"></span><h2>${cfg.name}</h2><span class="spacer"></span><span class="faint">${I.arrow}</span></div>
    <div class="dom-metrics">
      <div><span class="lbl">Goals</span><b>${goals.length ? pct(avgGoals(goals)) : '—'}</b></div>
      <div><span class="lbl">Semaine</span><b>${wd}/${wt.length}</b></div>
      <div><span class="lbl">Plan</span><b>${pct(roadmapRatio(k))}</b></div>
      <div><span class="lbl">Focus sem.</span><b>${fmtDur(focusWeek(k))}<small class="faint" style="font-size:11px;font-weight:500"> / ${fmtDur(schedMinutes(k))}</small></b></div>
    </div>
    ${bar(wt.length ? wd / wt.length : 0, 'var(--dom)')}
    <div class="small muted" style="line-height:1.7">${spec}</div></a>`;
}
function dashboardDomains() {
  return `<div class="grid g3 mb">${Object.keys(DOMAINS).map(domainDashCard).join('')}</div>`;
}
function dashboardToday() { return todaySlotsCard(Object.keys(DOMAINS)); }

// Échéances des domaines dans le calendrier
function domainCalendarItems(from, to) {
  const out = [], inR = (d) => d && d >= from && d <= to;
  D('cyber').certs.forEach((c) => c.status !== 'obtained' && inR(c.target) && out.push({ date: c.target, title: '🎓 ' + c.name, color: DOMAINS.cyber.color, kind: 'cert' }));
  D('business').ventures.forEach((v) => v.status !== 'active' && v.status !== 'paused' && inR(v.launch) && out.push({ date: v.launch, title: '🚀 ' + v.name, color: DOMAINS.business.color, kind: 'launch' }));
  for (const k in DOMAINS) D(k).roadmap.forEach((r) => r.status !== 'done' && inR(r.target) && out.push({ date: r.target, title: '🧭 ' + r.title, color: DOMAINS[k].color, kind: 'roadmap' }));
  D('skills').skills.forEach((s) => s.deadline && s.level < s.target && inR(s.deadline) && out.push({ date: s.deadline, title: '🧠 ' + s.name, color: DOMAINS.skills.color, kind: 'skill' }));
  return out;
}

// =========================================================
// FORMULAIRES (modales)
// =========================================================
function rmForm(k, r) {
  openForm({ title: r ? 'Modifier l\'étape' : 'Nouvelle étape de roadmap', values: r || { status: 'todo' }, fields: [
    { name: 'title', label: 'Étape', required: true, placeholder: k === 'cyber' ? 'Ex : Maîtriser les bases réseau (TCP/IP)' : 'Ex : Comprendre l\'acquisition client' },
    { name: 'status', label: 'Statut', type: 'select', options: RM_COLS },
    { name: 'target', label: 'Date visée', type: 'date' },
    { name: 'note', label: 'Détails / ressources', type: 'textarea' },
  ], onSubmit: (v) => { if (r) Object.assign(r, v); else D(k).roadmap.push({ id: uid(), ...v }); } });
}
function resForm(k, x) {
  openForm({ title: x ? 'Modifier la ressource' : 'Nouvelle ressource', values: x || { type: 'Cours', status: 'todo' }, fields: [
    { name: 'title', label: 'Titre', required: true }, { name: 'type', label: 'Type', type: 'select', options: RES_TYPES },
    { name: 'url', label: 'Lien (optionnel)', type: 'url', placeholder: 'https://…' }, { name: 'status', label: 'Statut', type: 'select', options: Object.entries(RES_STATUS) },
  ], onSubmit: (v) => { if (x) Object.assign(x, v); else D(k).resources.push({ id: uid(), ...v }); } });
}
// k vide = depuis l'emploi du temps commun du Workspace : on choisit le domaine dans le formulaire.
function slotForm(k, s, preset = {}) {
  const pick = !k || !DOMAINS[k];
  const defDom = ui.planFilter && DOMAINS[ui.planFilter] ? ui.planFilter : 'cyber';
  openForm({
    title: s ? 'Modifier le créneau' : 'Nouveau créneau', values: s || { day: dowIdx(today()), start: '18:00', end: '20:00', color: pick ? '' : DOMAINS[k].color, domain: defDom, ...preset },
    extra: s ? `<button class="btn danger sm" style="align-self:flex-start" data-act="delSlot" data-k="${k}" data-id="${s.id}">${I.trash} Supprimer ce créneau</button>` : '',
    fields: [
      ...(pick ? [{ name: 'domain', label: 'Domaine', type: 'select', options: Object.entries(DOMAINS).map(([dk, c]) => [dk, c.name]) }] : []),
      { name: 'title', label: 'Activité', required: true, placeholder: k === 'cyber' ? 'Ex : TryHackMe / labs' : k === 'business' ? 'Ex : Prospection' : k === 'skills' ? 'Ex : Pratique anglais' : 'Ex : Labs, prospection, anglais…' },
      { name: 'day', label: 'Jour', type: 'select', options: DAYS.map((d, i) => [i, d]) },
      { name: 'start', label: 'Début', type: 'time', required: true }, { name: 'end', label: 'Fin', type: 'time', required: true },
      { name: 'repeatAll', label: 'Répéter du lundi au vendredi', type: 'checkbox' },
      ...(pick ? [] : [{ name: 'color', label: 'Couleur', type: 'color' }]), { name: 'note', label: 'Note', type: 'textarea' },
    ],
    onSubmit: (v) => {
      if (toMin(v.end) <= toMin(v.start)) return toast('L\'heure de fin doit être après le début'), false;
      const dk = pick ? v.domain : k;
      if (pick) { delete v.domain; v.color = DOMAINS[dk].color; }
      const rep = v.repeatAll; delete v.repeatAll; v.day = +v.day;
      if (s) Object.assign(s, v);
      else if (rep) [0, 1, 2, 3, 4].forEach((d) => D(dk).schedule.push({ id: uid(), ...v, day: d }));
      else D(dk).schedule.push({ id: uid(), ...v });
      toast('Emploi du temps mis à jour');
    },
  });
}
function certForm(c) {
  openForm({ title: c ? 'Modifier la certification' : 'Nouvelle certification', values: c || { status: 'planned', progress: 0 }, fields: [
    { name: 'name', label: 'Certification', required: true, placeholder: 'Ex : eJPT, CompTIA Security+, OSCP…' },
    { name: 'provider', label: 'Organisme', placeholder: 'INE, CompTIA, OffSec…' },
    { name: 'status', label: 'Statut', type: 'select', options: Object.entries(CERT_STATUS).map(([k, [l]]) => [k, l]) },
    { name: 'progress', label: 'Préparation (%)', type: 'number', step: 1 },
    { name: 'target', label: 'Date d\'examen visée', type: 'date' },
    { name: 'obtained', label: 'Date d\'obtention', type: 'date' },
    { name: 'score', label: 'Score / mention' }, { name: 'cost', label: 'Coût', type: 'number' },
    { name: 'credential', label: 'ID de certification' }, { name: 'note', label: 'Note', type: 'textarea' },
  ], onSubmit: (v) => {
    v.progress = isNaN(v.progress) ? 0 : clamp(Math.round(v.progress), 0, 100); if (isNaN(v.cost)) v.cost = 0;
    if (v.status === 'obtained') { v.progress = 100; v.obtained = v.obtained || today(); }
    if (c) Object.assign(c, v); else D('cyber').certs.push({ id: uid(), ...v });
  } });
}
function ventForm(x) {
  openForm({ title: x ? 'Modifier le business' : 'Nouveau business', values: x || { status: 'active', start: today() }, fields: [
    { name: 'name', label: 'Nom', required: true }, { name: 'status', label: 'Statut', type: 'select', options: Object.entries(VENT_STATUS).map(([k, [l]]) => [k, l]) },
    { name: 'desc', label: 'Description', type: 'textarea' }, { name: 'role', label: 'Ton rôle', placeholder: 'Fondateur, freelance, associé…' },
    { name: 'revenue', label: 'Revenu mensuel (si actif)', type: 'number' },
    { name: 'start', label: 'Date de début', type: 'date' }, { name: 'launch', label: 'Lancement prévu (si à lancer)', type: 'date' },
    { name: 'next', label: 'Prochaine étape' }, { name: 'link', label: 'Lien', type: 'url', placeholder: 'https://…' },
  ], onSubmit: (v) => { if (isNaN(v.revenue)) v.revenue = 0; if (x) Object.assign(x, v); else D('business').ventures.push({ id: uid(), ...v }); } });
}
function skillForm(s) {
  openForm({ title: s ? 'Modifier la compétence' : 'Nouvelle compétence', values: s || { level: 0, target: 3 }, fields: [
    { name: 'name', label: 'Compétence', required: true, placeholder: 'Ex : Python, Anglais, Négociation…' },
    { name: 'category', label: 'Catégorie', placeholder: 'Tech, Langues, Soft skills…' },
    { name: 'level', label: 'Niveau actuel', type: 'select', options: LEVELS.map((l, i) => [i, `${i} · ${l}`]) },
    { name: 'target', label: 'Niveau visé', type: 'select', options: LEVELS.slice(1).map((l, i) => [i + 1, `${i + 1} · ${l}`]) },
    { name: 'deadline', label: 'À atteindre pour le', type: 'date' }, { name: 'note', label: 'Comment je l\'apprends', type: 'textarea' },
  ], onSubmit: (v) => { v.level = +v.level; v.target = +v.target; if (s) Object.assign(s, v); else D('skills').skills.push({ id: uid(), ...v }); } });
}

// =========================================================
// ACTIONS
// =========================================================
const cyber = () => D('cyber'), biz = () => D('business'), skl = () => D('skills');
const rerender = () => { save(); render(); };
Object.assign(actions, {
  domTab: (el) => { ui.domTab[el.dataset.k] = el.dataset.t; if (location.hash !== '#' + el.dataset.k) location.hash = '#' + el.dataset.k; else render(); window.scrollTo(0, 0); },
  domNewGoal: (el) => goalForm(null, { domain: el.dataset.k, color: DOMAINS[el.dataset.k].color }),
  domNewObj: (el) => objForm(null, { domain: el.dataset.k }),
  domWeek: (el) => { ui.domWeek[el.dataset.k] = addDays(curWeek(el.dataset.k), +el.dataset.n); render(); },
  delWeekly: (el) => { const d = D(el.dataset.k); d.weekly[el.dataset.w] = weekTasks(el.dataset.k, el.dataset.w).filter((x) => x.id !== el.dataset.id); rerender(); },
  weeklyCarry: (el) => {
    const k = el.dataset.k, w = curWeek(k), prev = weekTasks(k, addDays(w, -7)).filter((x) => !x.done && !x.moved);
    D(k).weekly[w] = D(k).weekly[w] || [];
    prev.forEach((x) => { D(k).weekly[w].push({ id: uid(), text: x.text, done: false }); x.moved = w; });
    rerender(); toast(`${prev.length} tâche(s) reprise(s)`);
  },
  rmNew: (el) => rmForm(el.dataset.k),
  rmTemplate: (el) => { const k = el.dataset.k; ROADMAP_TEMPLATES[k].forEach((t) => D(k).roadmap.push({ id: uid(), title: t, status: 'todo' })); rerender(); toast('Plan type chargé — adapte-le à ton parcours'); },
  slotFocus: (el) => { P.label = el.dataset.t; P.domain = el.dataset.k; if (!P.running) { P.mode = 'work'; P.remaining = modeSecs('work'); pStart(); } location.hash = '#workspace'; toast('Focus lancé : ' + el.dataset.t); },
  rmEdit: (el) => rmForm(el.dataset.k, findIn(D(el.dataset.k).roadmap, el.dataset.id)),
  rmMove: (el) => {
    const r = findIn(D(el.dataset.k).roadmap, el.dataset.id), i = RM_COLS.findIndex(([s]) => s === r.status);
    r.status = RM_COLS[clamp(i + +el.dataset.d, 0, 2)][0]; if (r.status === 'done') { r.doneAt = today(); toast('Étape terminée 🎉'); } rerender();
  },
  delRm: (el) => confirmDo('Supprimer cette étape de la roadmap ?', () => { const d = D(el.dataset.k); d.roadmap = d.roadmap.filter((x) => x.id !== el.dataset.id); }),
  resNew: (el) => resForm(el.dataset.k),
  resEdit: (el) => resForm(el.dataset.k, findIn(D(el.dataset.k).resources, el.dataset.id)),
  resCycle: (el) => { const x = findIn(D(el.dataset.k).resources, el.dataset.id), o = Object.keys(RES_STATUS); x.status = o[(o.indexOf(x.status) + 1) % o.length]; rerender(); },
  delRes: (el) => { const d = D(el.dataset.k); d.resources = d.resources.filter((x) => x.id !== el.dataset.id); rerender(); },
  delNote: (el) => { const d = D(el.dataset.k); d.notes = d.notes.filter((x) => x.id !== el.dataset.id); rerender(); },
  slotNew: (el) => slotForm(el.dataset.k),
  ttAdd: (el, e) => {
    const y = e.clientY - el.getBoundingClientRect().top, hp = +el.dataset.hp;
    const start = +el.dataset.min * 60 + Math.floor((y / hp) * 2) * 30, end = Math.min(start + 60, 24 * 60 - 1);
    const hm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
    slotForm(el.dataset.k, null, { day: +el.dataset.day, start: hm(start), end: hm(end) });
  },
  ttEdit: (el) => slotForm(el.dataset.k, findIn(D(el.dataset.k).schedule, el.dataset.id)),
  delSlot: (el) => { const d = D(el.dataset.k); d.schedule = d.schedule.filter((x) => x.id !== el.dataset.id); closeModal(); rerender(); toast('Créneau supprimé'); },
  certNew: () => certForm(),
  certEdit: (el) => certForm(findIn(cyber().certs, el.dataset.id)),
  certProg: (el) => { const c = findIn(cyber().certs, el.dataset.id); c.progress = Math.min(100, (c.progress || 0) + 10); if (c.status === 'planned') c.status = 'prep'; rerender(); },
  certDone: (el) => { const c = findIn(cyber().certs, el.dataset.id); Object.assign(c, { status: 'obtained', progress: 100, obtained: today() }); rerender(); toast(`Certification ${c.name} obtenue ! 🏆`); },
  delCert: (el) => confirmDo('Supprimer cette certification ?', () => (cyber().certs = cyber().certs.filter((x) => x.id !== el.dataset.id))),
  delAch: (el) => { cyber().achievements = cyber().achievements.filter((x) => x.id !== el.dataset.id); rerender(); },
  ventNew: () => ventForm(),
  ventEdit: (el) => ventForm(findIn(biz().ventures, el.dataset.id)),
  ventLaunch: (el) => { const v = findIn(biz().ventures, el.dataset.id); Object.assign(v, { status: 'active', start: today() }); rerender(); toast(`${v.name} est lancé ! 🚀`); },
  ventNext: (el) => { const v = findIn(biz().ventures, el.dataset.id); openForm({ title: `Prochaine étape — ${v.name}`, values: v, fields: [{ name: 'next', label: 'Prochaine action concrète', required: true }], onSubmit: (x) => { v.next = x.next; } }); },
  delVent: (el) => confirmDo('Supprimer ce business ?', () => (biz().ventures = biz().ventures.filter((x) => x.id !== el.dataset.id))),
  skillNew: () => skillForm(),
  skillEdit: (el) => skillForm(findIn(skl().skills, el.dataset.id)),
  skillLevel: (el) => { const s = findIn(skl().skills, el.dataset.id), v = +el.dataset.v; const before = skillStatus(s); s.level = s.level === v ? v - 1 : v; if (before !== 'mastered' && skillStatus(s) === 'mastered') toast(`${s.name} maîtrisée ! 🎉`); rerender(); },
  delSkill: (el) => confirmDo('Supprimer cette compétence ?', () => (skl().skills = skl().skills.filter((x) => x.id !== el.dataset.id))),
});
Object.assign(changes, {
  toggleWeekly: (el) => { const x = findIn(weekTasks(el.dataset.k, el.dataset.w), el.dataset.id); x.done = el.checked; rerender(); },
});
Object.assign(forms, {
  addWeekly: (f) => { const k = f.dataset.k, w = curWeek(k), text = f.text.value.trim(); if (!text) return; (D(k).weekly[w] = D(k).weekly[w] || []).push({ id: uid(), text, done: false }); rerender(); $(`form[data-form="addWeekly"][data-k="${k}"] input`)?.focus(); },
  addRoadmap: (f) => { const t = f.text.value.trim(); if (!t) return; D(f.dataset.k).roadmap.push({ id: uid(), title: t, status: 'todo' }); rerender(); $(`form[data-form="addRoadmap"][data-k="${f.dataset.k}"] input`)?.focus(); },
  addNote: (f) => { const t = f.text.value.trim(); if (!t) return; D(f.dataset.k).notes.push({ id: uid(), text: t, date: today() }); rerender(); },
  addAch: (f) => { const t = f.text.value.trim(); if (!t) return; cyber().achievements.push({ id: uid(), title: t, type: f.type.value, date: f.date.value || today() }); rerender(); toast('Achievement débloqué 🏆'); },
});

// =========================================================
// BRAINSTORM (par domaine)
// =========================================================
function ideaCard(k, x) {
  const i = IDEA_COLS.findIndex(([s]) => s === x.status), conv = DOMAINS[k].brainstorm.convert;
  return `<div class="kcard idea ${x.status}"><div class="row" style="gap:6px;align-items:flex-start;flex-wrap:nowrap">
    <span class="txt" style="flex:1;font-weight:500">${esc(x.text)}</span>
    <span class="actions">${i > 0 ? `<button class="icon-btn" title="Reculer" data-act="ideaMove" data-k="${k}" data-id="${x.id}" data-d="-1">${I.back}</button>` : ''}
      ${i < IDEA_COLS.length - 1 ? `<button class="icon-btn" title="Avancer" data-act="ideaMove" data-k="${k}" data-id="${x.id}" data-d="1">${I.arrow}</button>` : ''}
      <button class="icon-btn" title="Modifier" data-act="ideaEdit" data-k="${k}" data-id="${x.id}">${I.edit}</button>
      <button class="icon-btn" title="Abandonner" data-act="ideaDrop" data-k="${k}" data-id="${x.id}">${I.archive}</button></span></div>
    ${x.details ? `<div class="small muted">${esc(x.details)}</div>` : ''}
    <div class="row" style="gap:6px">${x.cat ? `<span class="badge">${esc(x.cat)}</span>` : ''}<span class="meta-date">${fmtShort(x.date)}</span>
      ${x.converted ? `<span class="badge ok">→ ${esc(x.converted)}</span>` : ''}</div>
    ${x.status !== 'raw' && !x.converted ? `<div class="row idea-conv">
      <button class="btn sm" data-act="ideaToPlan" data-k="${k}" data-id="${x.id}" title="Ajouter comme étape du plan d'action">→ Plan</button>
      <button class="btn sm" data-act="ideaToObj" data-k="${k}" data-id="${x.id}" title="Créer un objectif à partir de cette idée">→ Objectif</button>
      <button class="btn sm" data-act="ideaConvert" data-k="${k}" data-id="${x.id}" title="${esc(conv[1])}">→ ${esc(conv[0])}</button></div>` : ''}</div>`;
}
function domBrainstorm(k) {
  const d = D(k), cfg = DOMAINS[k].brainstorm, f = ui.ideaCat[k];
  const ideas = d.ideas.filter((x) => !f || x.cat === f);
  const live = ideas.filter((x) => x.status !== 'drop'), dropped = ideas.filter((x) => x.status === 'drop');
  const cats = cfg.cats.filter((c) => d.ideas.some((x) => x.cat === c));
  const byDate = (a, b) => b.date.localeCompare(a.date);
  return `
  <div class="card mb"><div class="card-head"><div><h2>Capturer une idée</h2><div class="small muted" style="margin-top:4px">${esc(cfg.intro)}</div></div></div>
    <form class="inline-form" data-form="addIdea" data-k="${k}"><input name="text" placeholder="${esc(cfg.placeholder)}" required autocomplete="off"/>
      <select name="cat">${cfg.cats.map((c) => `<option>${esc(c)}</option>`).join('')}</select><button class="btn dark">Noter</button></form></div>
  <div class="row mb">${cats.length ? `<div class="tabs"><button class="${!f ? 'active' : ''}" data-act="ideaFilter" data-k="${k}" data-c="">Toutes</button>${cats.map((c) => `<button class="${f === c ? 'active' : ''}" data-act="ideaFilter" data-k="${k}" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
    <span class="spacer"></span><span class="small muted">${live.length} idée(s) active(s) · ${d.ideas.filter((x) => x.converted).length} transformée(s) en action</span></div>
  <div class="card mb"><div class="kanban">${IDEA_COLS.map(([s, l]) => { const items = live.filter((x) => x.status === s).sort(byDate);
    return `<div class="kcol"><div class="kcol-head"><span>${l}</span><span class="badge">${items.length}</span></div>
      ${items.map((x) => ideaCard(k, x)).join('') || `<div class="small muted" style="padding:6px 2px">${s === 'raw' ? 'Note tout ce qui te passe par la tête.' : s === 'explore' ? 'Avance ici les idées qui méritent réflexion.' : 'Les idées retenues deviennent des actions.'}</div>`}</div>`; }).join('')}</div></div>
  ${dropped.length ? `<details class="card mb"><summary>Idées abandonnées (${dropped.length})</summary><div class="list" style="margin-top:10px">${dropped.sort(byDate).map((x) => `<div class="item">
    <span class="txt">${esc(x.text)}</span>${x.cat ? `<span class="badge">${esc(x.cat)}</span>` : ''}
    <span class="actions"><button class="icon-btn" title="Restaurer" data-act="ideaRestore" data-k="${k}" data-id="${x.id}">${I.undo}</button><button class="icon-btn" title="Supprimer" data-act="delIdea" data-k="${k}" data-id="${x.id}">${I.trash}</button></span></div>`).join('')}</div></details>` : ''}
  ${notesCard(k)}`;
}
function ideaForm(k, x) {
  const cfg = DOMAINS[k].brainstorm;
  openForm({ title: x ? 'Modifier l\'idée' : `Nouvelle idée · ${DOMAINS[k].short}`, values: x || { cat: cfg.cats[0], status: 'raw' }, fields: [
    { name: 'text', label: 'Idée', required: true, placeholder: cfg.placeholder },
    { name: 'cat', label: 'Catégorie', type: 'select', options: cfg.cats },
    { name: 'status', label: 'Étape', type: 'select', options: [...IDEA_COLS, ['drop', 'Abandonnée']] },
    { name: 'details', label: 'Détails, pistes, liens', type: 'textarea' },
  ], onSubmit: (v) => { if (x) Object.assign(x, v); else D(k).ideas.push({ id: uid(), date: today(), ...v }); } });
}

// =========================================================
// TABLEAU DE BORD : tracking global
// =========================================================
function dashboardTracking() {
  const t = today(), w = weekStart(t);
  const keys = [['perso', 'Perso', 'var(--faint)'], ...Object.entries(DOMAINS).map(([k, c]) => [k, c.short, c.color])];
  const objRows = keys.map(([k, l, c]) => { const o = S.objectives.filter((x) => (x.domain || 'perso') === k), dn = o.filter((x) => x.done).length;
    return [l, c, dn, o.length, o.filter((x) => !x.done && x.deadline && x.deadline < t).length]; }).filter((r) => r[3]);
  const fRows = keys.map(([k, l, c]) => [l, c, S.pomodoro.sessions.filter((x) => (x.domain || 'perso') === k && x.date >= w).reduce((a, x) => a + x.minutes, 0), k === 'perso' ? 0 : schedMinutes(k)]);
  const maxF = Math.max(60, ...fRows.map((r) => Math.max(r[2], r[3])));
  const fReal = fRows.reduce((a, r) => a + r[2], 0), fPlan = fRows.reduce((a, r) => a + r[3], 0);
  const lbl = (l, c) => `<span class="row" style="gap:8px;flex-wrap:nowrap"><span class="dot" style="background:${c}"></span>${l}</span>`;
  return `<div class="grid g3 mb">
    <div class="card"><div class="card-head"><h2>Objectifs par domaine</h2><span class="spacer"></span><a class="btn sm ghost" href="#objectives">Tout voir ${I.arrow}</a></div>
      ${objRows.length ? objRows.map(([l, c, dn, n, late]) => `<div class="cat-row"><span>${lbl(l, c)}</span>${bar(dn / n, c)}<span class="amt">${dn}/${n}${late ? ` · <span class="neg">${late} en retard</span>` : ''}</span></div>`).join('')
        : '<div class="empty">Aucun objectif pour l\'instant.</div>'}</div>
    <div class="card"><div class="card-head"><h2>Focus de la semaine</h2><span class="sub">${fmtDur(fReal)}${fPlan ? ` / ${fmtDur(fPlan)} planifiées` : ''}</span></div>
      ${fRows.map(([l, c, real, plan]) => `<div class="cat-row"><span>${lbl(l, c)}</span>${bar(real / maxF, c)}<span class="amt">${fmtDur(real)}${plan ? ` / ${fmtDur(plan)}` : ''}</span></div>`).join('')}</div>
    ${typeof newsDashCard === 'function' ? newsDashCard() : ''}
  </div>`;
}

Object.assign(actions, {
  planFor: (el, e) => { e.preventDefault(); ui.planFilter = DOMAINS[el.dataset.k] ? el.dataset.k : 'all'; location.hash === '#planning' ? render() : (location.hash = '#planning'); },
  ideaNew: (el) => ideaForm(el.dataset.k),
  ideaEdit: (el) => ideaForm(el.dataset.k, findIn(D(el.dataset.k).ideas, el.dataset.id)),
  ideaFilter: (el) => { ui.ideaCat[el.dataset.k] = el.dataset.c; render(); },
  ideaMove: (el) => { const x = findIn(D(el.dataset.k).ideas, el.dataset.id), i = IDEA_COLS.findIndex(([s]) => s === x.status); x.status = IDEA_COLS[clamp(i + +el.dataset.d, 0, IDEA_COLS.length - 1)][0]; rerender(); },
  ideaDrop: (el) => { findIn(D(el.dataset.k).ideas, el.dataset.id).status = 'drop'; rerender(); toast('Idée mise de côté'); },
  ideaRestore: (el) => { findIn(D(el.dataset.k).ideas, el.dataset.id).status = 'raw'; rerender(); },
  delIdea: (el) => { const d = D(el.dataset.k); d.ideas = d.ideas.filter((x) => x.id !== el.dataset.id); rerender(); },
  ideaToPlan: (el) => {
    const k = el.dataset.k, x = findIn(D(k).ideas, el.dataset.id);
    D(k).roadmap.push({ id: uid(), title: x.text, status: 'todo', note: x.details || '' });
    Object.assign(x, { status: 'keep', converted: 'Plan d\'action' }); rerender(); toast('Ajoutée au plan d\'action 🧭');
  },
  ideaToObj: (el) => { const k = el.dataset.k, x = findIn(D(k).ideas, el.dataset.id); objForm(null, { domain: k, title: x.text, note: x.details || '' }); },
  ideaConvert: (el) => {
    const k = el.dataset.k, x = findIn(D(k).ideas, el.dataset.id), base = { id: uid() };
    if (k === 'cyber') D(k).certs.push({ ...base, name: x.text, status: 'planned', progress: 0, note: x.details || '' });
    else if (k === 'business') D(k).ventures.push({ ...base, name: x.text, status: 'idea', desc: x.details || '' });
    else D(k).skills.push({ ...base, name: x.text, level: 0, target: 3, note: x.details || '', category: '' });
    Object.assign(x, { status: 'keep', converted: DOMAINS[k].brainstorm.convert[0] }); rerender(); toast(`${DOMAINS[k].brainstorm.convert[1]} ✅`);
  },
});
Object.assign(forms, {
  addIdea: (f) => { const t = f.text.value.trim(); if (!t) return; D(f.dataset.k).ideas.push({ id: uid(), text: t, cat: f.cat.value, status: 'raw', date: today() }); rerender(); toast('Idée notée 💡'); $(`form[data-form="addIdea"][data-k="${f.dataset.k}"] input`)?.focus(); },
});

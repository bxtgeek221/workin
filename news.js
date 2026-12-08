/* =========================================================
   Système — News
   · Fil d'actus : flux RSS/Atom de sources choisies, récupérés
     via un relais (proxy CORS) car l'appli est 100 % statique.
   · Aujourd'hui : cyber, IA, tech et business réunis ; un onglet par thématique.
   · Ma veille : articles sauvegardés + notes, par thématique.
   · Sources : gérer les flux et le relais utilisé.
   Seules les adresses des flux passent par le relais : aucune
   donnée personnelle n'est envoyée.
   ========================================================= */

// Thématiques du fil d'actus
const NEWS_TOPICS = {
  cyber: { name: 'Cyber', icon: '🛡️', color: '#e5484d', desc: 'Vulnérabilités, attaques, alertes de sécurité' },
  ai: { name: 'IA', icon: '🤖', color: '#8e4ec6', desc: 'Modèles, recherche et usages de l\'intelligence artificielle' },
  tech: { name: 'Tech', icon: '💻', color: '#0090ff', desc: 'Technologie, numérique, développement' },
  business: { name: 'Business', icon: '📈', color: '#e69a00', desc: 'Startups, entrepreneuriat, économie' },
};
const NEWS_DEFAULT_SOURCES = () => [
  { id: 'certfr', name: 'CERT-FR (ANSSI)', url: 'https://www.cert.ssi.gouv.fr/feed/', topic: 'cyber', on: true },
  { id: 'thn', name: 'The Hacker News', url: 'https://feeds.feedburner.com/TheHackersNews', topic: 'cyber', on: true },
  { id: 'bleeping', name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/feed/', topic: 'cyber', on: true },
  { id: 'mittr-ai', name: 'MIT Technology Review · IA', url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed', topic: 'ai', on: true },
  { id: 'verge-ai', name: 'The Verge · IA', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml', topic: 'ai', on: true },
  { id: 'actuia', name: 'ActuIA', url: 'https://www.actuia.com/feed/', topic: 'ai', on: true },
  { id: 'openai', name: 'OpenAI News', url: 'https://openai.com/news/rss.xml', topic: 'ai', on: true },
  { id: 'verge', name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml', topic: 'tech', on: true },
  { id: 'numerama', name: 'Numerama', url: 'https://www.numerama.com/feed/', topic: 'tech', on: true },
  { id: '01net', name: '01net', url: 'https://www.01net.com/actualites/feed/', topic: 'tech', on: true },
  { id: 'korben', name: 'Korben', url: 'https://korben.info/feed', topic: 'tech', on: true },
  { id: 'fcc', name: 'freeCodeCamp', url: 'https://www.freecodecamp.org/news/rss/', topic: 'tech', on: false },
  { id: 'techcrunch', name: 'TechCrunch', url: 'https://techcrunch.com/feed/', topic: 'business', on: true },
  { id: 'maddyness', name: 'Maddyness', url: 'https://www.maddyness.com/feed/', topic: 'business', on: true },
  { id: 'frenchweb', name: 'FrenchWeb', url: 'https://www.frenchweb.fr/feed', topic: 'business', on: true },
];
// Anciennes données : « domain » (cyber / business / skills) → thématique
const toTopic = (x) => (NEWS_TOPICS[x.topic] ? x.topic : { cyber: 'cyber', business: 'business', skills: 'tech' }[x.domain] || 'tech');
// Relais : [libellé, url(feed), format de réponse]
const NEWS_PROXIES = {
  rss2json: ['rss2json (recommandé)', (u) => `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(u)}`, 'json'],
  allorigins: ['AllOrigins', (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`, 'xml'],
  direct: ['Direct (sans relais, rarement autorisé)', (u) => u, 'xml'],
};
const NEWS_CACHE_KEY = 'systeme.newsCache'; // cache hors sauvegarde
const NEWS_TTL = 30 * 60 * 1000;
const NEWS = { cache: {}, loading: false };
try { NEWS.cache = JSON.parse(localStorage.getItem(NEWS_CACHE_KEY)) || {}; } catch (e) { NEWS.cache = {}; }
// Onglets : today | cyber | ai | tech | business | saved | sources
ui.newsTab = 'today'; ui.newsSrc = 'all'; ui.newsTopic = 'all'; ui.newsSaved = 'unread';

function ensureNews() {
  const n = S.news && typeof S.news === 'object' ? S.news : {};
  const sources = Array.isArray(n.sources) ? n.sources : NEWS_DEFAULT_SOURCES();
  const saved = Array.isArray(n.saved) ? n.saved : [];
  sources.forEach((s) => (s.topic = toTopic(s)));
  saved.forEach((x) => (x.topic = toTopic(x)));
  // v2 : arrivée des thématiques IA / Tech → on ajoute les nouvelles sources par défaut une seule fois
  if ((n.v || 1) < 2 && Array.isArray(n.sources)) {
    const have = new Set(sources.map((s) => s.id));
    NEWS_DEFAULT_SOURCES().forEach((d) => { if (!have.has(d.id)) sources.push(d); });
  }
  S.news = { v: 2, sources, saved, proxy: NEWS_PROXIES[n.proxy] ? n.proxy : 'rss2json' };
}
ensureNews();
const newsToRead = () => S.news.saved.filter((x) => !x.read).length;
const safeUrl = (u) => (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '');
const topicColor = (k) => NEWS_TOPICS[k]?.color || 'var(--faint)';
const topicBadge = (k) => (NEWS_TOPICS[k] ? `<span class="badge topic" style="--c:${NEWS_TOPICS[k].color}">${NEWS_TOPICS[k].name}</span>` : '');
function relTime(iso) {
  const t = Date.parse(iso); if (isNaN(t)) return '';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'à l\'instant'; if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60); if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24); return d < 7 ? `il y a ${d} j` : new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

// ---------- Récupération des flux ----------
function parseFeed(xml) {
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  if (doc.querySelector('parsererror')) throw new Error('flux illisible');
  const text = (el) => (el ? el.textContent.trim() : '');
  const strip = (h) => { const d = new DOMParser().parseFromString(h || '', 'text/html'); return (d.body.textContent || '').replace(/\s+/g, ' ').trim(); };
  const tag = (el, ...names) => { for (const n of names) { const x = el.getElementsByTagName(n)[0]; if (x) return x; } return null; };
  let nodes = [...doc.getElementsByTagName('item')];
  const atom = !nodes.length;
  if (atom) nodes = [...doc.getElementsByTagName('entry')];
  if (!nodes.length) throw new Error('aucun article trouvé');
  return nodes.slice(0, 25).map((it) => {
    let link = '';
    if (atom) { const ls = [...it.getElementsByTagName('link')]; link = (ls.find((l) => (l.getAttribute('rel') || 'alternate') === 'alternate') || ls[0])?.getAttribute('href') || ''; }
    else link = text(tag(it, 'link')) || text(tag(it, 'guid'));
    const date = text(tag(it, 'pubDate', 'published', 'updated', 'dc:date'));
    const parsed = Date.parse(date);
    const desc = strip(text(tag(it, 'description', 'summary', 'content', 'content:encoded')));
    return { title: strip(text(tag(it, 'title'))) || '(sans titre)', link: safeUrl(link), date: isNaN(parsed) ? '' : new Date(parsed).toISOString(), desc: desc.length > 240 ? desc.slice(0, 237) + '…' : desc };
  });
}
// Réponse de rss2json : { status, items: [{ title, link, pubDate: 'AAAA-MM-JJ hh:mm:ss' (UTC), description }] }
function parseJsonFeed(j) {
  if (!j || j.status !== 'ok' || !Array.isArray(j.items)) throw new Error(j?.message || 'flux illisible');
  const strip = (h) => { const d = new DOMParser().parseFromString(h || '', 'text/html'); return (d.body.textContent || '').replace(/\s+/g, ' ').trim(); };
  return j.items.slice(0, 25).map((it) => {
    const parsed = Date.parse(String(it.pubDate || '').replace(' ', 'T') + 'Z');
    const desc = strip(it.description || it.content);
    return { title: strip(it.title) || '(sans titre)', link: safeUrl(it.link), date: isNaN(parsed) ? '' : new Date(parsed).toISOString(), desc: desc.length > 240 ? desc.slice(0, 237) + '…' : desc };
  });
}
async function fetchFeed(src) {
  const order = [S.news.proxy, ...Object.keys(NEWS_PROXIES).filter((p) => p !== S.news.proxy && p !== 'direct')];
  let lastErr;
  for (const p of order) {
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const [, toUrl, kind] = NEWS_PROXIES[p];
      const r = await fetch(toUrl(src.url), { signal: ctrl.signal });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return kind === 'json' ? parseJsonFeed(await r.json()) : parseFeed(await r.text());
    } catch (e) { lastErr = e.name === 'AbortError' ? new Error('délai dépassé') : e; }
    finally { clearTimeout(timer); }
  }
  throw lastErr || new Error('échec');
}
async function refreshNews(force = false) {
  if (NEWS.loading) return;
  const due = S.news.sources.filter((s) => s.on && (force || !NEWS.cache[s.id] || Date.now() - NEWS.cache[s.id].at > NEWS_TTL));
  if (!due.length) return;
  NEWS.loading = true; if (ui.view === 'news') render();
  await Promise.all(due.map(async (s) => {
    try { NEWS.cache[s.id] = { at: Date.now(), items: await fetchFeed(s) }; }
    catch (e) { NEWS.cache[s.id] = { at: Date.now(), items: NEWS.cache[s.id]?.items || [], error: e.message || 'erreur' }; }
  }));
  NEWS.loading = false;
  try { localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(NEWS.cache)); } catch (e) { /* quota : on garde le cache en mémoire */ }
  if (ui.view === 'news') render();
}

// ---------- Vue ----------
const NEWS_TABS = () => [['today', 'Aujourd\'hui'], ...Object.entries(NEWS_TOPICS).map(([k, t]) => [k, t.name]),
  ['saved', `Ma veille${newsToRead() ? ` (${newsToRead()})` : ''}`], ['sources', 'Sources']];
views.news = () => {
  ensureNews();
  const tab = NEWS_TABS().some(([k]) => k === ui.newsTab) ? ui.newsTab : 'today';
  const isFeed = tab === 'today' || NEWS_TOPICS[tab];
  const head = isFeed ? `<button class="btn" data-act="newsRefresh" ${NEWS.loading ? 'disabled' : ''}>${NEWS.loading ? 'Chargement…' : '↻ Actualiser'}</button>`
    : tab === 'saved' ? `<button class="btn primary" data-act="newsAdd">${I.plus} Ajouter à ma veille</button>`
    : `<button class="btn primary" data-act="newsSrcNew">${I.plus} Source</button>`;
  const body = tab === 'today' ? newsToday() : NEWS_TOPICS[tab] ? newsTopic(tab) : tab === 'saved' ? newsSaved() : newsSources();
  return `<div class="page-head"><div><h1>News</h1><p>${tab === 'today' ? 'L\'essentiel du jour : cyber, IA, tech et business réunis.' : NEWS_TOPICS[tab] ? NEWS_TOPICS[tab].desc + '.' : 'Ta veille personnelle et tes sources.'}</p></div><div class="row">${head}</div></div>
    <div class="dom-tabs ws-tabs news-tabs">${NEWS_TABS().map(([k, l]) => `<button class="${tab === k ? 'active' : ''}" data-act="newsTab" data-t="${k}" ${NEWS_TOPICS[k] ? `style="--dom:${NEWS_TOPICS[k].color}"` : ''}>${NEWS_TOPICS[k] ? NEWS_TOPICS[k].icon + ' ' : ''}${l}</button>`).join('')}</div>
    ${body}`;
};

// Articles des sources actives (filtrées), du plus récent au plus ancien ; relance le chargement si besoin
function newsItems(filter) {
  const srcs = S.news.sources.filter((s) => s.on && filter(s));
  if (srcs.some((s) => !NEWS.cache[s.id] || Date.now() - NEWS.cache[s.id].at > NEWS_TTL) && !NEWS.loading) setTimeout(() => refreshNews(), 0);
  const seen = new Set();
  const items = srcs.flatMap((s) => (NEWS.cache[s.id]?.items || []).map((it, j) => ({ ...it, src: s, j })))
    .filter((it) => !it.link || (seen.has(it.link) ? false : seen.add(it.link)))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const last = Math.max(0, ...srcs.map((s) => NEWS.cache[s.id]?.at || 0));
  return { srcs, items, errs: srcs.filter((s) => NEWS.cache[s.id]?.error), last };
}
const newsStatus = (n, count) => `<span class="small muted">${NEWS.loading ? 'Récupération des flux…' : n.last ? `Mis à jour ${relTime(new Date(n.last).toISOString())} · ${count} article(s)` : ''}</span>`;
const newsErrors = (n) => (n.errs.length ? `<div class="item warn mb"><span class="txt">Flux indisponible : ${n.errs.map((s) => `${esc(s.name)} (${esc(NEWS.cache[s.id].error)})`).join(', ')}. Réessaie plus tard ou change de relais dans Sources.</span></div>` : '');
function newsArticle(it, savedUrls, compact = false) {
  return `<article class="news-item ${compact ? 'compact' : ''}" style="--c:${topicColor(it.src.topic)}">
    <div class="news-meta"><span class="dot" style="background:var(--c)"></span><b>${esc(it.src.name)}</b><span>${esc(relTime(it.date))}</span>${compact ? '' : topicBadge(it.src.topic)}</div>
    ${it.link ? `<a class="news-title" href="${esc(it.link)}" target="_blank" rel="noopener noreferrer">${esc(it.title)}</a>` : `<span class="news-title">${esc(it.title)}</span>`}
    ${it.desc && !compact ? `<p class="news-desc">${esc(it.desc)}</p>` : ''}
    <div class="row">${savedUrls.has(it.link) ? '<span class="badge ok">✓ Dans ma veille</span>' : `<button class="btn sm ${compact ? 'ghost' : ''}" data-act="newsSave" data-src="${esc(it.src.id)}" data-j="${it.j}">${I.plus} ${compact ? 'Veille' : 'Garder en veille'}</button>`}</div>
  </article>`;
}
const emptyFeed = () => `<div class="empty">${NEWS.loading ? 'Chargement des articles…' : 'Aucun article pour l\'instant. Clique sur « Actualiser ».'}</div>`;

// Aujourd'hui : les dernières 24 h, toutes thématiques confondues
function newsToday() {
  if (!S.news.sources.some((s) => s.on)) return '<div class="card empty">Aucune source active. Ajoute ou active des flux dans l\'onglet Sources.</div>';
  const n = newsItems(() => true), savedUrls = new Set(S.news.saved.map((x) => x.url));
  const since = (h) => n.items.filter((it) => it.date && Date.now() - Date.parse(it.date) < h * 3600e3);
  let span = 24, items = since(24);
  if (items.length < 8) { span = 48; items = since(48); } // journée calme : on élargit à 48 h
  const by = (k) => items.filter((it) => it.src.topic === k);
  return `
  <div class="row mb"><span class="small muted">Dernières ${span} h</span><span class="spacer"></span>${newsStatus(n, items.length)}</div>
  ${newsErrors(n)}
  <div class="news-topics mb">${Object.entries(NEWS_TOPICS).map(([k, t]) => { const l = by(k);
    return `<div class="card news-col" style="--c:${t.color}">
      <div class="card-head"><h2>${t.icon} ${t.name}</h2><span class="sub">${l.length} article(s)</span><span class="spacer"></span><button class="btn sm ghost" data-act="newsTab" data-t="${k}">Tout ${I.arrow}</button></div>
      <div class="news-list">${l.length ? l.slice(0, 4).map((it) => newsArticle(it, savedUrls, true)).join('') : `<div class="empty small">${NEWS.loading ? 'Chargement…' : 'Rien de neuf.'}</div>`}</div></div>`; }).join('')}</div>
  <h2 class="sec-title">Le fil du jour</h2>
  <div class="card"><div class="news-list">${items.length ? items.slice(0, 60).map((it) => newsArticle(it, savedUrls)).join('') : emptyFeed()}</div></div>`;
}
// Une thématique : toutes ses sources, filtrables
function newsTopic(k) {
  const all = S.news.sources.filter((s) => s.topic === k);
  if (!all.some((s) => s.on)) return `<div class="card empty">Aucune source ${NEWS_TOPICS[k].name} active. Ajoutes-en dans l'onglet Sources.</div>`;
  const src = all.some((s) => s.id === ui.newsSrc && s.on) ? ui.newsSrc : 'all';
  const n = newsItems((s) => s.topic === k), savedUrls = new Set(S.news.saved.map((x) => x.url));
  const items = n.items.filter((it) => src === 'all' || it.src.id === src).slice(0, 80);
  return `
  <div class="row mb"><div class="tabs">${[['all', 'Toutes'], ...all.filter((s) => s.on).map((s) => [s.id, s.name])].map(([id, l]) => `<button class="${src === id ? 'active' : ''}" data-act="newsSrcPick" data-k="${esc(id)}">${esc(l)}</button>`).join('')}</div>
    <span class="spacer"></span>${newsStatus(n, items.length)}</div>
  ${newsErrors(n)}
  <div class="card"><div class="news-list">${items.length ? items.map((it) => newsArticle(it, savedUrls)).join('') : emptyFeed()}</div></div>`;
}
const topicChips = (cur, act) => `<div class="tabs">${[['all', 'Tout'], ...Object.entries(NEWS_TOPICS).map(([k, t]) => [k, t.name])].map(([k, l]) =>
  `<button class="${cur === k ? 'active' : ''}" data-act="${act}" data-k="${k}">${l}</button>`).join('')}</div>`;

function newsSaved() {
  const all = S.news.saved;
  const list = all.filter((x) => (ui.newsTopic === 'all' || x.topic === ui.newsTopic) && (ui.newsSaved === 'all' || (ui.newsSaved === 'read' ? x.read : !x.read)))
    .sort((a, b) => (a.read - b.read) || b.savedAt.localeCompare(a.savedAt));
  const mk = monthKey(today());
  return `
  <div class="grid g4 mb">
    ${statCard('À lire', `${newsToRead()}`, 'articles en attente', null)}
    ${statCard('Lus ce mois', `${all.filter((x) => x.read && x.readAt && monthKey(x.readAt) === mk).length}`, '', null)}
    ${statCard('Avec notes', `${all.filter((x) => x.note).length}`, 'articles annotés', null)}
    ${statCard('Total veille', `${all.length}`, Object.entries(NEWS_TOPICS).map(([k, t]) => `${t.name} ${all.filter((x) => x.topic === k).length}`).join(' · '), null)}
  </div>
  <div class="row mb">${topicChips(ui.newsTopic, 'newsTopicPick')}<span class="spacer"></span>
    <div class="tabs">${[['unread', 'À lire'], ['read', 'Lus'], ['all', 'Tous']].map(([k, l]) => `<button class="${ui.newsSaved === k ? 'active' : ''}" data-act="newsSavedFilter" data-k="${k}">${l}</button>`).join('')}</div></div>
  <div class="card"><div class="list">${list.length ? list.map((x) => `<div class="item ${x.read ? 'done' : ''}">
      <input type="checkbox" data-change="newsRead" data-id="${x.id}" ${x.read ? 'checked' : ''} title="Marquer comme lu"/>
      <span class="txt">${x.url ? `<a class="link" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a>` : esc(x.title)}
        <div class="small muted">${x.source ? esc(x.source) + ' · ' : ''}gardé le ${fmtShort(x.savedAt)}</div>
        ${x.note ? `<div class="small news-note">📝 ${esc(x.note)}</div>` : ''}</span>
      ${topicBadge(x.topic)}
      <span class="actions"><button class="icon-btn" title="Note / modifier" data-act="newsEdit" data-id="${x.id}">${I.edit}</button><button class="icon-btn" title="Supprimer" data-act="newsDel" data-id="${x.id}">${I.trash}</button></span></div>`).join('')
    : `<div class="empty">${all.length ? 'Rien dans ce filtre.' : 'Ta veille est vide. Garde des articles depuis le fil d\'actus, ou ajoute tes propres liens.'}</div>`}</div></div>`;
}
function newsSources() {
  return `
  <div class="grid g3">
    <div class="card span2"><div class="card-head"><h2>Flux suivis</h2><span class="sub">${S.news.sources.filter((s) => s.on).length}/${S.news.sources.length} actifs</span></div>
      ${Object.entries(NEWS_TOPICS).map(([k, t]) => { const l = S.news.sources.filter((s) => s.topic === k);
        return `<h3 style="margin:14px 0 6px;color:${t.color}">${t.icon} ${t.name}</h3><div class="list">${l.length ? l.map((s) => `<div class="item ${s.on ? '' : 'moved'}">
          <input type="checkbox" data-change="newsSrcOn" data-id="${esc(s.id)}" ${s.on ? 'checked' : ''} title="Activer / désactiver"/>
          <span class="txt"><b>${esc(s.name)}</b><div class="small muted" style="overflow-wrap:anywhere">${esc(s.url)}</div></span>
          ${NEWS.cache[s.id]?.error ? '<span class="badge late">Erreur</span>' : NEWS.cache[s.id] ? `<span class="badge ok">${NEWS.cache[s.id].items.length} articles</span>` : ''}
          <span class="actions"><button class="icon-btn" title="Modifier" data-act="newsSrcEdit" data-id="${esc(s.id)}">${I.edit}</button><button class="icon-btn" title="Supprimer" data-act="newsSrcDel" data-id="${esc(s.id)}">${I.trash}</button></span></div>`).join('')
          : '<div class="muted small">Aucune source pour cette thématique.</div>'}</div>`; }).join('')}
      <div class="row" style="margin-top:16px"><button class="btn sm" data-act="newsSrcReset">Restaurer les sources par défaut</button></div></div>
    <div class="card" style="align-self:start"><div class="card-head"><h2>Relais</h2></div>
      <p class="small muted" style="margin-top:0">Les navigateurs bloquent la lecture directe de la plupart des flux depuis une page web. Système passe donc par un relais public, qui ne reçoit que l'adresse du flux (aucune donnée personnelle). Si un relais est en panne, les autres sont essayés automatiquement.</p>
      <div class="list">${Object.entries(NEWS_PROXIES).map(([k, [l]]) => `<label class="check"><input type="radio" name="proxy" data-change="newsProxy" value="${k}" ${S.news.proxy === k ? 'checked' : ''}/> ${l}</label>`).join('')}</div></div>
  </div>`;
}
// ---------- Formulaires ----------
const topicOptions = () => Object.entries(NEWS_TOPICS).map(([k, t]) => [k, t.name]);
const curTopic = () => (NEWS_TOPICS[ui.newsTab] ? ui.newsTab : NEWS_TOPICS[ui.newsTopic] ? ui.newsTopic : 'cyber');
function newsItemForm(x) {
  openForm({ title: x ? 'Modifier l\'article' : 'Ajouter à ma veille', values: x || { topic: curTopic() }, fields: [
    { name: 'title', label: 'Titre', required: true }, { name: 'url', label: 'Lien', type: 'url', placeholder: 'https://…' },
    { name: 'topic', label: 'Thématique', type: 'select', options: topicOptions() }, { name: 'source', label: 'Source', placeholder: 'Site, newsletter, podcast…' },
    { name: 'note', label: 'Ce que j\'en retiens', type: 'textarea' },
  ], onSubmit: (v) => { v.url = safeUrl(v.url); if (x) Object.assign(x, v); else S.news.saved.push({ id: uid(), savedAt: today(), read: false, ...v }); } });
}
function newsSrcForm(s) {
  openForm({ title: s ? 'Modifier la source' : 'Nouvelle source', values: s || { topic: curTopic() }, fields: [
    { name: 'name', label: 'Nom', required: true, placeholder: 'Ex : Krebs on Security' },
    { name: 'url', label: 'Adresse du flux RSS / Atom', type: 'url', required: true, placeholder: 'https://exemple.com/feed' },
    { name: 'topic', label: 'Thématique', type: 'select', options: topicOptions() },
  ], onSubmit: (v) => {
    if (!safeUrl(v.url)) return toast('Adresse invalide (http:// ou https://)'), false;
    if (s) { Object.assign(s, v); delete NEWS.cache[s.id]; } else S.news.sources.push({ id: uid(), on: true, ...v });
    toast('Source enregistrée');
  } });
}

Object.assign(actions, {
  newsTab: (el) => { ui.newsTab = el.dataset.t; ui.newsSrc = 'all'; render(); window.scrollTo(0, 0); },
  newsSrcPick: (el) => { ui.newsSrc = el.dataset.k; render(); },
  newsTopicPick: (el) => { ui.newsTopic = el.dataset.k; render(); },
  newsSavedFilter: (el) => { ui.newsSaved = el.dataset.k; render(); },
  newsRefresh: () => refreshNews(true),
  newsSave: (el) => {
    const s = S.news.sources.find((x) => x.id === el.dataset.src);
    const it = s && NEWS.cache[s.id]?.items?.[+el.dataset.j]; if (!it) return;
    if (it.link && S.news.saved.some((x) => x.url === it.link)) return toast('Déjà dans ta veille');
    S.news.saved.push({ id: uid(), title: it.title, url: it.link, source: s.name, topic: s.topic, savedAt: today(), read: false, note: '' });
    save(); render(); toast('Ajouté à ta veille 📌');
  },
  newsAdd: () => newsItemForm(),
  newsEdit: (el) => newsItemForm(S.news.saved.find((x) => x.id === el.dataset.id)),
  newsDel: (el) => { S.news.saved = S.news.saved.filter((x) => x.id !== el.dataset.id); save(); render(); },
  newsSrcNew: () => newsSrcForm(),
  newsSrcEdit: (el) => newsSrcForm(S.news.sources.find((x) => x.id === el.dataset.id)),
  newsSrcDel: (el) => confirmDo('Supprimer cette source ?', () => { S.news.sources = S.news.sources.filter((x) => x.id !== el.dataset.id); delete NEWS.cache[el.dataset.id]; }),
  newsSrcReset: () => confirmDo('Remplacer tes sources par la liste par défaut ?', () => { S.news.sources = NEWS_DEFAULT_SOURCES(); }),
});
Object.assign(changes, {
  newsRead: (el) => { const x = S.news.saved.find((n) => n.id === el.dataset.id); x.read = el.checked; x.readAt = el.checked ? today() : null; save(); render(); },
  newsSrcOn: (el) => { const s = S.news.sources.find((x) => x.id === el.dataset.id); s.on = el.checked; save(); render(); },
  newsProxy: (el) => { S.news.proxy = el.value; NEWS.cache = {}; save(); render(); toast(`Relais : ${NEWS_PROXIES[el.value][0]}`); },
});

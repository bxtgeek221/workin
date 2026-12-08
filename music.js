/* =========================================================
   Système — Musique de focus
   · Sons intégrés générés par le navigateur (hors ligne) :
     pluie, bruit brun, 40 Hz (focus), 10 Hz (slow focus).
   · YouTube, Spotify, SoundCloud ou lien audio direct.
   Le lecteur vit dans un « dock » hors de la page : la musique
   continue quand on change d'onglet de l'appli.
   ========================================================= */

const MUSIC_GEN = {
  rain: ['🌧️', 'Pluie', 'Pluie douce générée, sans pub ni connexion'],
  brown: ['🌊', 'Bruit brun', 'Grave et enveloppant, masque les bruits ambiants'],
  hz40: ['⚡', '40 Hz · Focus', 'Battements binauraux gamma (casque conseillé)'],
  hz10: ['🌙', '10 Hz · Slow focus', 'Battements binauraux alpha, plus calmes (casque conseillé)'],
};
// Vidéos vérifiées (existantes et intégrables)
const MUSIC_YT = [
  ['yIQd2Ya0Ziw', '🌧️', 'Pluie & orage'],
  ['mPZkdNFkNps', '🪟', 'Pluie sur la vitre'],
  ['lTRiuFIWV54', '📚', 'Lofi · 1 A.M study'],
  ['DWcJFNfaw9c', '🎧', 'Lofi radio (live)'],
  ['WPni755-Krg', '🧠', 'Ondes alpha · étude'],
  ['sAcj8me7wGI', '🎹', 'Piano focus'],
  ['4xDzrJKXOOY', '🌌', 'Synthwave radio (live)'],
];
const MUSIC = { ctx: null, nodes: [], gain: null, now: null }; // now = { kind, id, title }

function ensureMusic() {
  const m = S.music && typeof S.music === 'object' ? S.music : {};
  S.music = { autoStart: m.autoStart ?? true, vol: typeof m.vol === 'number' ? m.vol : 0.5, last: m.last || null, saved: Array.isArray(m.saved) ? m.saved : [] };
}
ensureMusic();

// ---------- Sons générés ----------
function noiseBuffer(ctx, type) {
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else { // bruit rose (Paul Kellet)
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      }
    }
  }
  return buf;
}
function genStart(kind) {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return toast('Audio non disponible dans ce navigateur');
  const ctx = MUSIC.ctx || (MUSIC.ctx = new AC()); ctx.resume();
  const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
  out.gain.linearRampToValueAtTime(S.music.vol, ctx.currentTime + 1.5); // fondu d'entrée
  MUSIC.gain = out; MUSIC.nodes = [out];
  const loop = (type, vol, filters = []) => {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx, type); src.loop = true;
    const g = ctx.createGain(); g.gain.value = vol; let node = src;
    filters.forEach(([t, f, q]) => { const bq = ctx.createBiquadFilter(); bq.type = t; bq.frequency.value = f; if (q) bq.Q.value = q; node.connect(bq); node = bq; MUSIC.nodes.push(bq); });
    node.connect(g).connect(out); src.start(); MUSIC.nodes.push(src, g);
  };
  const binaural = (base, beat, vol) => {
    const merger = ctx.createChannelMerger(2); merger.connect(out); MUSIC.nodes.push(merger);
    [[base, 0], [base + beat, 1]].forEach(([f, ch]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = vol; o.connect(g).connect(merger, 0, ch); o.start(); MUSIC.nodes.push(o, g); });
  };
  if (kind === 'rain') { loop('pink', 0.9, [['highpass', 500], ['lowpass', 7000]]); loop('brown', 0.35, [['lowpass', 400]]); }
  else if (kind === 'brown') loop('brown', 1, [['lowpass', 900]]);
  else if (kind === 'hz40') { binaural(200, 40, 0.18); loop('brown', 0.25, [['lowpass', 500]]); }
  else if (kind === 'hz10') { binaural(180, 10, 0.2); loop('pink', 0.12, [['lowpass', 1200]]); }
}
function genStop() {
  MUSIC.nodes.forEach((n) => { try { n.stop?.(); } catch (e) { /* déjà arrêté */ } try { n.disconnect(); } catch (e) { /* */ } });
  MUSIC.nodes = []; MUSIC.gain = null;
}

// ---------- Liens externes ----------
function parseMusicUrl(raw) {
  const u = safeUrl(raw); if (!u) return null;
  let url; try { url = new URL(u); } catch (e) { return null; }
  const host = url.hostname.replace(/^www\.|^m\./, '');
  if (host === 'youtube.com' || host === 'youtu.be' || host === 'music.youtube.com') {
    const list = url.searchParams.get('list');
    let id = host === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') || (url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{6,})/) || [])[1];
    if (id && /^[\w-]{6,}$/.test(id)) return { kind: 'yt', id };
    if (list && /^[\w-]+$/.test(list)) return { kind: 'ytlist', id: list };
    return null;
  }
  if (host === 'open.spotify.com') { const m = url.pathname.match(/^\/(?:intl-\w+\/)?(track|playlist|album|episode|show)\/(\w+)/); return m ? { kind: 'spotify', id: `${m[1]}/${m[2]}` } : null; }
  if (host === 'soundcloud.com' || host === 'on.soundcloud.com') return { kind: 'soundcloud', id: u };
  return { kind: 'audio', id: u }; // mp3, flux radio…
}
function embedHtml(t) {
  const yt = (q) => `<iframe src="https://www.youtube-nocookie.com/embed/${q}" allow="autoplay; encrypted-media" title="Lecteur YouTube"></iframe>`;
  if (t.kind === 'yt') return yt(`${encodeURIComponent(t.id)}?autoplay=1&loop=1&playlist=${encodeURIComponent(t.id)}`);
  if (t.kind === 'ytlist') return yt(`videoseries?list=${encodeURIComponent(t.id)}&autoplay=1&loop=1`);
  if (t.kind === 'spotify') return `<iframe src="https://open.spotify.com/embed/${t.id.split('/').map(encodeURIComponent).join('/')}" allow="autoplay; encrypted-media" title="Lecteur Spotify"></iframe>`;
  if (t.kind === 'soundcloud') return `<iframe src="https://w.soundcloud.com/player/?url=${encodeURIComponent(t.id)}&auto_play=true&visual=true" allow="autoplay" title="Lecteur SoundCloud"></iframe>`;
  if (t.kind === 'audio') return `<audio src="${esc(t.id)}" controls autoplay loop></audio>`;
  return '';
}

// ---------- Lecture & dock ----------
function musicDock() {
  let d = $('#musicDock');
  if (!d) {
    d = document.createElement('div'); d.id = 'musicDock'; d.className = 'music-dock hidden';
    d.innerHTML = `<div class="md-head"><span class="md-note">♪</span><b id="mdTitle"></b><span class="spacer"></span>
      <button class="icon-btn" data-act="musicMin" title="Réduire / agrandir">${svg('<path d="M6 9l6 6 6-6"/>')}</button><button class="icon-btn" data-act="musicStop" title="Arrêter">✕</button></div>
      <div class="md-body" id="mdBody"></div>`;
    document.body.appendChild(d);
  }
  return d;
}
function musicPlay(t) {
  musicStop(true);
  const d = musicDock(); MUSIC.now = t;
  $('#mdTitle').textContent = t.title;
  if (t.kind === 'gen') { genStart(t.id); $('#mdBody').innerHTML = `<label class="md-vol">Volume<input type="range" min="0" max="1" step="0.05" value="${S.music.vol}" data-input="musicVol"/></label>`; }
  else $('#mdBody').innerHTML = embedHtml(t);
  d.classList.remove('hidden', 'min'); document.body.classList.add('has-dock'); document.body.classList.remove('dock-min');
  S.music.last = t; save();
  if (isFocusView()) render();
}
function musicStop(silent) {
  genStop();
  document.body.classList.remove('has-dock', 'dock-min');
  const d = $('#musicDock'); if (d) { d.classList.add('hidden'); const b = $('#mdBody'); if (b) b.innerHTML = ''; }
  MUSIC.now = null;
  if (!silent && isFocusView()) render();
}
// Appelé au démarrage d'une session de focus (geste utilisateur → l'audio est autorisé)
function musicOnFocusStart() { if (S.music.autoStart && S.music.last && !MUSIC.now) musicPlay(S.music.last); }
const isPlaying = (kind, id) => MUSIC.now && MUSIC.now.kind === kind && MUSIC.now.id === id;

function musicCard() {
  const btn = (t, icon, label, sub = '') => `<button class="music-btn ${isPlaying(t.kind, t.id) ? 'on' : ''}" data-act="musicPick" data-k="${t.kind}" data-id="${esc(t.id)}" data-t="${esc(label)}" ${sub ? `title="${esc(sub)}"` : ''}>
    <span class="mb-ico">${icon}</span><span>${esc(label)}</span>${isPlaying(t.kind, t.id) ? '<span class="pulse"></span>' : ''}</button>`;
  return `<div class="card span2">
    <div class="card-head"><h2>Ambiance de focus</h2><span class="sub">${MUSIC.now ? `▶ ${esc(MUSIC.now.title)}` : 'Choisis ta musique'}</span><span class="spacer"></span>
      ${MUSIC.now ? `<button class="btn sm" data-act="musicStop">■ Arrêter</button>` : ''}</div>
    <h3 class="music-h">Sons intégrés <span class="small muted">· fonctionnent hors ligne</span></h3>
    <div class="music-grid">${Object.entries(MUSIC_GEN).map(([id, [i, l, s]]) => btn({ kind: 'gen', id }, i, l, s)).join('')}</div>
    <h3 class="music-h">YouTube</h3>
    <div class="music-grid">${MUSIC_YT.map(([id, i, l]) => btn({ kind: 'yt', id }, i, l)).join('')}</div>
    <h3 class="music-h">Ta musique <span class="small muted">· YouTube, Spotify, SoundCloud, lien audio…</span></h3>
    <form class="inline-form" data-form="musicUrl"><input name="url" type="url" placeholder="Colle un lien (vidéo, playlist, radio, mp3…)" required/><input name="name" placeholder="Nom (optionnel)" style="max-width:180px"/><button class="btn dark">▶ Lire</button></form>
    ${S.music.saved.length ? `<div class="music-grid" style="margin-top:10px">${S.music.saved.map((x) => `<span class="music-saved">${btn(x, '🔖', x.title)}<button class="icon-btn" title="Retirer" data-act="musicDel" data-id="${esc(x.id)}">${I.trash}</button></span>`).join('')}</div>` : ''}
    <label class="check" style="margin-top:14px"><input type="checkbox" data-change="musicAuto" ${S.music.autoStart ? 'checked' : ''}/> Lancer automatiquement ma dernière musique au démarrage d'un focus</label>
  </div>`;
}

Object.assign(actions, {
  musicPick: (el) => {
    const t = { kind: el.dataset.k, id: el.dataset.id, title: el.dataset.t };
    if (isPlaying(t.kind, t.id)) return musicStop();
    musicPlay(t);
  },
  musicStop: () => musicStop(),
  musicMin: () => document.body.classList.toggle('dock-min', $('#musicDock')?.classList.toggle('min')),
  musicDel: (el) => { S.music.saved = S.music.saved.filter((x) => x.id !== el.dataset.id); save(); render(); },
  focusFull: () => { const st = $('#flipStage'); if (!st) return; document.fullscreenElement ? document.exitFullscreen() : st.requestFullscreen?.().catch(() => toast('Plein écran indisponible')); },
});
Object.assign(forms, {
  musicUrl: (f) => {
    const t = parseMusicUrl(f.url.value);
    if (!t) return toast('Lien non reconnu');
    t.title = f.elements.name.value.trim() || ({ yt: 'Vidéo YouTube', ytlist: 'Playlist YouTube', spotify: 'Spotify', soundcloud: 'SoundCloud', audio: 'Lien audio' }[t.kind]);
    if (!S.music.saved.some((x) => x.kind === t.kind && x.id === t.id)) S.music.saved.push(t);
    musicPlay(t);
  },
});
Object.assign(changes, { musicAuto: (el) => { S.music.autoStart = el.checked; save(); } });
Object.assign(inputs, { musicVol: (el) => { S.music.vol = +el.value; if (MUSIC.gain && MUSIC.ctx) MUSIC.gain.gain.setTargetAtTime(S.music.vol, MUSIC.ctx.currentTime, 0.1); save(); } });

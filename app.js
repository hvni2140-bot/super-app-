/* Ma super app — version Supabase */
(() => {
'use strict';
const root = document.getElementById('root');
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const MOIS = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const fdate = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return d + ' ' + MOIS[m - 1] + ' ' + y; };
const plural = (n, w, ws) => n + ' ' + (n > 1 ? (ws || w + 's') : w);
const mo = b => b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' Ko' : (b / 1048576).toFixed(b < 10485760 ? 1 : 0).replace('.', ',') + ' Mo';
function toast(m, ms) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms || 2400); }
function go(h) { if (location.hash === '#' + h) render(); else location.hash = h; }

const MAX_FILE = 50 * 1024 * 1024; // limite par fichier de l'offre gratuite Supabase
const QUOTA = 1024 * 1024 * 1024;  // 1 Go
// Fautes éliminatoires permis B (Polynésie) — version simplifiée, sans doublons
// Ancienne liste officielle : n'est plus proposée, sert seulement à afficher les noms dans l'historique des leçons
const LEGACY_ERRORS = [
  {id:'f1',cat:'Observation',label:"Départ sans contrôle"},
  {id:'f2',cat:'Observation',label:"Contrôles oubliés ou tardifs"},
  {id:'f3',cat:'Observation',label:"Changement de file sans contrôle"},
  {id:'f4',cat:'Observation',label:"Angle mort / regard direct oublié"},
  {id:'f5',cat:'Priorités',label:"Refus de priorité"},
  {id:'f6',cat:'Priorités',label:"Abus de priorité"},
  {id:'f7',cat:'Priorités',label:"Piéton non laissé passer"},
  {id:'f8',cat:'Priorités',label:"Feu, stop ou panneau non respecté"},
  {id:'f9',cat:'Vitesse',label:"Excès de vitesse (+ de 60 km/h)"},
  {id:'f10',cat:'Vitesse',label:"Trop vite en approche d'un stop / feu"},
  {id:'f11',cat:'Vitesse',label:"Trop vite dans l'intersection"},
  {id:'f12',cat:'Vitesse',label:"Allure inadaptée (trop lent / trop vite)"},
  {id:'f13',cat:'Vitesse',label:"Mauvaise vitesse engagée (rapport)"},
  {id:'f14',cat:'Vitesse',label:"Hésitation sans raison"},
  {id:'f15',cat:'Vitesse',label:"Arrêt sans raison (dangereux)"},
  {id:'f16',cat:'Distances',label:"Trop près du véhicule devant"},
  {id:'f17',cat:'Distances',label:"Pas assez d'espace sur le côté"},
  {id:'f18',cat:'Distances',label:"Arrêt qui déborde sur le carrefour"},
  {id:'f19',cat:'Trajectoire',label:"Écart de direction non maîtrisé"},
  {id:'f20',cat:'Trajectoire',label:"Trop à gauche sur la route"},
  {id:'f21',cat:'Trajectoire',label:"Ligne continue touchée ou franchie"},
  {id:'f22',cat:'Trajectoire',label:"Axe central franchi"},
  {id:'f23',cat:'Trajectoire',label:"Reste sur la voie de gauche"},
  {id:'f24',cat:'Trajectoire',label:"Mauvais placement / présélection"},
  {id:'f25',cat:'Trajectoire',label:"Mauvaise voie dans le rond-point"},
  {id:'f26',cat:'Trajectoire',label:"Voie à contresens"},
  {id:'f27',cat:'Trajectoire',label:"Voie de décélération prise trop tard"},
  {id:'f28',cat:'Trajectoire',label:"Trottoir touché ou monté"},
  {id:'f29',cat:'Trajectoire',label:"Sortie de route / risque de sortie"},
  {id:'f30',cat:'Intersection',label:"S'engage sans pouvoir dégager"},
  {id:'f31',cat:'Intersection',label:"Bloque la circulation"},
  {id:'f32',cat:'Changement de direction',label:"Tourne du mauvais côté"},
  {id:'f33',cat:'Changement de direction',label:"Clignotant du mauvais côté"},
  {id:'f34',cat:'Dépassement',label:"Ne dépasse pas quand il faut"},
  {id:'f35',cat:'Dépassement',label:"Se rabat trop tôt (queue de poisson)"},
  {id:'f36',cat:'Dépassement',label:"Ne peut pas se rabattre"},
  {id:'f37',cat:'Dépassement',label:"Dépasse alors qu'il va être dépassé"},
  {id:'f38',cat:'Dépassement',label:"Dépasse un véhicule qui tourne à gauche"},
  {id:'f39',cat:'Dépassement',label:"Dépasse par la droite (interdit)"},
  {id:'f40',cat:'Dépassement',label:"Accélère quand on le dépasse"},
  {id:'f41',cat:'Véhicule',label:"Ceinture oubliée"},
  {id:'f42',cat:'Véhicule',label:"Calages répétés / recule"},
  {id:'f43',cat:'Véhicule',label:"Commandes de bord inconnues"},
  {id:'f44',cat:'Véhicule',label:"Confusion pédales / embrayage mal géré"},
  {id:'f45',cat:'Véhicule',label:"Gestes brusques au volant ou aux pédales"},
  {id:'f46',cat:'Manœuvre',label:"Manœuvre impossible"},
  {id:'f47',cat:'Manœuvre',label:"Risque de collision"}];

/* ================= Supabase ================= */
const configured = window.SUPABASE_URL && !/COLLE_ICI/.test(window.SUPABASE_URL) && window.supabase;
const sb = configured ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY) : null;
let USER = null;
const BUCKET = 'files';
async function q(p) { const { data, error } = await p; if (error) throw error; return data; }
function fail(e, what) { console.error(e); toast((what || 'Erreur') + ' : ' + (e && e.message ? e.message : 'réseau'), 6000); }

/* ================= Chiffrement (Data1.0) ================= */
const TE = new TextEncoder(), TD = new TextDecoder();
const CH = 4 * 1024 * 1024; // taille d'un bloc chiffré
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let VKEY = null; // clé en mémoire seulement, jamais enregistrée
async function deriveKey(pw, salt) {
  const k = await crypto.subtle.importKey('raw', TE.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(salt), iterations: 310000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function encBytes(key, buf) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, buf)); const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out; }
async function decBytes(key, u8) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.subarray(0, 12) }, key, u8.subarray(12)); }
async function encStr(key, s) { return b64(await encBytes(key, TE.encode(s))); }
async function decStr(key, s) { try { return TD.decode(await decBytes(key, unb64(s))); } catch (e) { return '(illisible)'; } }
async function encBlob(key, blob, onp) {
  const parts = [];
  for (let o = 0; o < blob.size; o += CH) { if (onp) onp(o / blob.size); parts.push(await encBytes(key, await blob.slice(o, o + CH).arrayBuffer())); }
  return new Blob(parts, { type: 'application/octet-stream' });
}
async function decBlob(key, blob, type) {
  const out = [];
  for (let o = 0; o < blob.size;) { const n = Math.min(CH + 28, blob.size - o); out.push(await decBytes(key, new Uint8Array(await blob.slice(o, o + n).arrayBuffer()))); o += n; }
  return new Blob(out, { type });
}

/* ================= Données ================= */
const DEFAULT_ERRORS = []; // la liste ne contient que les fautes créées par l'utilisateur
const errLabel = id => { const e = D.errors.find(x => x.id === id) || LEGACY_ERRORS.find(x => x.id === id); return e ? e.label : 'Erreur supprimée'; };
const D = { students: [], lessons: [], ready: 3, errors: DEFAULT_ERRORS, hist: [], media: [], lists: [], vault: null, loaded: false };
async function loadAll() {
  const [st, le, se, hi, me, li, va] = await Promise.all([
    q(sb.from('students').select('*').order('name')),
    q(sb.from('lessons').select('*').order('date').order('created_at')),
    q(sb.from('settings').select('*').maybeSingle()),
    q(sb.from('calc_history').select('*').order('created_at', { ascending: false }).limit(50)),
    q(sb.from('media').select('*').order('created_at', { ascending: false })),
    q(sb.from('lists').select('*').order('created_at')),
    q(sb.from('vault').select('*').maybeSingle())]);
  D.students = st; D.lessons = le; D.hist = hi; D.media = me; D.lists = li; D.vault = va;
  if (se) D.ready = se.ready_n || 3;
  const raw = se && Array.isArray(se.error_list) ? se.error_list : [];
  D.errors = raw.filter(e => e.c); // garder seulement les fautes créées par l'utilisateur
  D.errors.filter(e => e.q).sort((a, b) => a.q - b.q).forEach((e, i) => e.q = i + 1);
  if (raw.length !== D.errors.length) { try { await q(sb.from('settings').upsert({ user_id: USER.id, ready_n: D.ready, error_list: D.errors })); } catch (e) { console.warn(e); } }
  D.loaded = true;
}
const usedBytes = () => D.media.reduce((a, m) => a + (+m.size || 0), 0);

/* ================= Connexion ================= */
let authMode = 'in';
function authView() {
  if (!window.supabase) return '<header class="road"><h1>Ma super app</h1><p>Connexion impossible</p></header><main><div class="card"><p>Le serveur n\'a pas pu être joint. Vérifie ta connexion Internet, puis réessaie.</p><button type="button" class="pri" style="width:100%" onclick="location.reload()">Réessayer</button></div></main>';
  if (!configured) return '<header class="road"><h1>Ma super app</h1><p>Configuration nécessaire</p></header><main><div class="card"><p>Il manque les clés Supabase dans <b>config.js</b>. Suis le fichier README du dépôt.</p></div></main>';
  return '<header class="road"><h1>Ma super app</h1><p>' + (authMode === 'in' ? 'Connexion' : 'Création du compte') + '</p></header><main><form class="card auth" id="authF">' +
    '<label class="small muted" for="aEmail">Email</label><input type="email" id="aEmail" autocomplete="username" required>' +
    '<label class="small muted" for="aPw">Mot de passe</label><input type="password" id="aPw" autocomplete="' + (authMode === 'in' ? 'current-password' : 'new-password') + '" minlength="8" required>' +
    '<button class="pri" type="submit">' + (authMode === 'in' ? 'Se connecter' : 'Créer mon compte') + '</button>' +
    '<button type="button" class="ghost" data-a="authmode">' + (authMode === 'in' ? 'Première fois ? Créer le compte' : 'J\'ai déjà un compte') + '</button></form></main>';
}

/* ================= Accueil ================= */
const ICO = {
  car: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffc928" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14v-5l-2-5H7l-2 5z"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/></svg>',
  calc: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffc928" stroke-width="2" stroke-linecap="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/></svg>',
  file: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffc928" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/></svg>',
  mus: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffc928" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>'};
function home() {
  const n = D.students.length, r = D.students.filter(s => stat(s).ready).length, u = usedBytes();
  return '<header class="road"><h1>Ma super app</h1><p>Toutes tes mini-apps au même endroit</p></header><main>' +
    '<div class="tiles"><a class="tile" href="#suivi"><span class="ico">' + ICO.car + '</span><b>Suivi élèves</b><span class="muted small">' + plural(n, 'élève') + ' · ' + plural(r, 'prêt') + '</span></a>' +
    '<a class="tile" href="#calc"><span class="ico">' + ICO.calc + '</span><b>Calculatrice</b><span class="muted small">Calculs rapides</span></a>' +
    '<a class="tile" href="#data"><span class="ico">' + ICO.file + '</span><b>Data1.0</b></a>' +
    '<a class="tile" href="#musique"><span class="ico">' + ICO.mus + '</span><b>Musique</b><span class="muted small">Tes playlists</span></a></div>' +
    '<div class="card" style="margin-top:18px"><b>Espace utilisé</b><div class="meter"><i style="width:' + Math.min(100, u / QUOTA * 100).toFixed(1) + '%"></i></div><span class="small muted">' + mo(u) + ' sur 1 Go (offre gratuite)</span></div>' +
    '<button type="button" class="ghost" data-a="logout" style="width:100%">Se déconnecter</button></main>';
}

/* ================= Suivi élèves ================= */
const lessonsOf = id => D.lessons.filter(l => l.student_id === id);
const tot = l => Object.values(l.errors || {}).reduce((a, b) => a + b, 0);
const stu = id => D.students.find(s => s.id === id);
const telHref = p => String(p || '').replace(/[^+\d]/g, '');
const initials = n => n.trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
function stat(st) { const N = D.ready, L = lessonsOf(st.id); let k = 0; for (let i = L.length - 1; i >= 0; i--) { if (tot(L[i]) === 0) k++; else break; } return { streak: Math.min(k, N), ready: k >= N, n: L.length }; }
function badge(st) { const s = stat(st); if (!s.n) return '<span class="badge b-none">Aucune leçon</span>'; if (s.ready) return '<span class="badge b-go">✓ Prêt pour l\'examen</span>'; return '<span class="badge b-warn">En progrès · ' + s.streak + '/' + D.ready + '</span>'; }
function list() {
  const rows = D.students.slice().sort((a, b) => a.name.localeCompare(b.name, 'fr')).map(s => { const k = lessonsOf(s.id).length; return '<a class="stu" href="#eleve-' + s.id + '"><span class="av">' + esc(initials(s.name)) + '</span><span class="grow"><span class="nm">' + esc(s.name) + '</span><br><span class="muted small">' + plural(k, 'leçon') + (s.phone ? ' · ' + esc(s.phone) : '') + '</span></span>' + badge(s) + '</a>'; }).join('');
  return '<header class="road"><a class="back" href="#">‹ Accueil</a><h1>Suivi élèves</h1><p>Touche un élève pour voir son récap</p></header><main>' +
    '<form class="card row" id="addF"><input class="grow" id="newName" placeholder="Nom de l\'élève" autocomplete="off" maxlength="60"><input class="grow" id="newPhone" type="tel" placeholder="Téléphone (facultatif)" autocomplete="off" maxlength="30"><button class="pri" type="submit">+ Ajouter</button></form>' +
    (D.students.length ? '<input id="q" placeholder="Rechercher un élève…" style="margin-bottom:12px">' : '') +
    '<div class="card list" id="lst">' + (rows || '<div class="empty muted">Aucun élève pour l\'instant.<br>Ajoute ton premier élève ci-dessus.</div>') + '</div>' +
    '<h2>Réglages</h2><div class="card"><label class="row"><span class="grow">Prêt pour l\'examen après combien de leçons d\'affilée sans erreur ?</span><select id="readyN" style="width:90px">' + [1, 2, 3, 4, 5].map(n => '<option' + (n === D.ready ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
    '<a class="btn" href="#fautes" style="width:100%;margin-top:12px">➕ Ajouter une faute à la liste</a><a class="btn" href="#boutons" style="width:100%;margin-top:10px">🚗 Choisir les boutons du mode conduite</a><p class="muted small" style="margin:12px 0 0">Ta liste : ' + plural(D.errors.length, 'faute') + ' créée' + (D.errors.length > 1 ? 's' : '') + ' par toi.</p></div>' +
    '<details class="card"><summary style="cursor:pointer;font-weight:700">Importer depuis l\'ancienne super app</summary><p class="small">Dans l\'ancienne super app (dans Claude), ouvre Suivi élèves, touche « Copier mes données », puis colle le texte ici.</p><textarea id="impT" rows="4" placeholder="Colle ici le texte copié"></textarea><button type="button" class="pri" data-a="import" style="margin-top:10px;width:100%">Importer</button></details></main>';
}
function detail(st) {
  const s = stat(st), L = lessonsOf(st.id), last = L[L.length - 1];
  const dots = Array.from({ length: D.ready }, (_, i) => '<i class="' + (i < s.streak ? 'on' : '') + '"></i>').join('');
  const big = !s.n ? 'Pas encore de leçon' : s.ready ? 'Prêt pour l\'examen' : 'Encore ' + plural(D.ready - s.streak, 'leçon') + ' sans erreur';
  const totals = {}; L.forEach(l => Object.entries(l.errors || {}).forEach(([k, v]) => totals[k] = (totals[k] || 0) + v));
  let cat = '', rec = '<span class="h">Erreur</span><span class="h" style="text-align:right">Dernière</span><span class="h" style="text-align:right">Total</span>';
  D.errors.forEach(e => { if (e.cat !== cat) { cat = e.cat; rec += '<div class="cat">' + esc(cat) + '</div>'; } const t = totals[e.id] || 0, lv = last ? ((last.errors || {})[e.id] || 0) : 0; rec += '<span' + (t ? '' : ' class="z"') + '>' + esc(e.label) + '</span><span class="n' + (lv ? '' : ' z') + '">' + lv + '</span><span class="n' + (t ? '' : ' z') + '">' + t + '</span>'; });
  const extra = Object.keys(totals).filter(k => !D.errors.some(e => e.id === k));
  if (extra.length) { rec += '<div class="cat">Anciennes fautes</div>'; extra.forEach(k => { const t = totals[k], lv = last ? ((last.errors || {})[k] || 0) : 0; rec += '<span>' + esc(errLabel(k)) + '</span><span class="n' + (lv ? '' : ' z') + '">' + lv + '</span><span class="n">' + t + '</span>'; }); }
  const hist = L.slice().reverse().map(l => { const t = tot(l); const det = Object.entries(l.errors || {}).map(([k, v]) => { return esc(errLabel(k)) + (v > 1 ? ' ×' + v : ''); }).join(', ');
    return '<div class="les"><span class="dt">' + fdate(l.date) + '</span><span class="grow"><b>' + (t ? plural(t, 'erreur') : 'Aucune erreur ✓') + '</b>' + (det ? '<br><span class="small muted">' + det + '</span>' : '') + (l.note ? '<br><span class="small">' + esc(l.note) + '</span>' : '') + '</span><a class="btn small" href="#recap-' + l.id + '" style="min-height:40px;padding:0 10px" aria-label="Récap">📝</a><button class="ghost small" data-a="dell" data-id="' + l.id + '" aria-label="Supprimer la leçon">✕</button></div>'; }).join('');
  return '<header class="road"><a class="back" href="#suivi">‹ Élèves</a><h1>' + esc(st.name) + '</h1>' + (st.phone ? '<p>' + esc(st.phone) + '</p>' : '') + '</header><main>' +
    (st.phone ? '<div class="card row"><span class="grow"><span class="muted small">Téléphone</span><br><b>' + esc(st.phone) + '</b></span><a class="btn" href="tel:' + esc(telHref(st.phone)) + '">📞 Appeler</a><a class="btn ghost" style="background:transparent;color:var(--ink);border:1px solid var(--line)" href="sms:' + esc(telHref(st.phone)) + '">💬 SMS</a></div>' : '') +
    '<div class="card hero"><div class="light">' + dots + '</div><div class="big">' + big + '</div><div class="stats"><div><span class="muted small">Leçons</span><b>' + s.n + '</b></div><div><span class="muted small">Erreurs dernière</span><b>' + (last ? tot(last) : '–') + '</b></div><div><span class="muted small">Série sans erreur</span><b>' + s.streak + '</b></div></div>' +
    '<a class="btn pri" href="#conduite-' + st.id + '">🚗 ' + (hasDraft(st) ? 'Reprendre la leçon en cours' : 'Démarrer une leçon (mode conduite)') + '</a><a class="btn" href="#lecon-' + st.id + '">' + (hasDraft(st) ? '✎ Voir / terminer la leçon en cours' : '+ Saisir une leçon après coup') + '</a></div>' +
    '<h2>Récap des erreurs</h2><div class="card rec">' + rec + '</div><h2>Historique des leçons</h2><div class="card">' + (hist || '<p class="muted" style="margin:0">Aucune leçon enregistrée.</p>') + '</div>' +
    '<details class="card"><summary style="cursor:pointer;font-weight:700">Modifier l\'élève</summary><form id="renF" style="margin-top:12px;display:grid;gap:10px"><label class="small muted" for="ren">Nom</label><input id="ren" value="' + esc(st.name) + '" maxlength="60"><label class="small muted" for="renPhone">Téléphone</label><input id="renPhone" type="tel" value="' + esc(st.phone || '') + '" maxlength="30"><button type="submit">Enregistrer</button></form><button class="danger" data-a="dels" style="margin-top:12px">Supprimer cet élève</button></details></main>';
}
let draft = null;
const DKEY = 'cmr-draft';
function getDraft(st) {
  if (draft && draft.sid === st.id) return draft;
  try { const d = JSON.parse(localStorage.getItem(DKEY) || 'null'); if (d && d.sid === st.id) { draft = d; draft.log = draft.log || []; return draft; } } catch (e) {}
  draft = { sid: st.id, date: today(), err: {}, note: '', log: [], start: null }; return draft;
}
function saveDraft() { try { localStorage.setItem(DKEY, JSON.stringify(draft)); } catch (e) {} }
function hasDraft(st) { try { const d = JSON.parse(localStorage.getItem(DKEY) || 'null'); return !!(d && d.sid === st.id && (Object.keys(d.err || {}).length || d.start)); } catch (e) { return false; } }
function clearDraft() { draft = null; try { localStorage.removeItem(DKEY); } catch (e) {} }

/* ---- Mode conduite : gros boutons, un appui = +1 ---- */
const MAXQ = 16; // nombre maximum de boutons rapides choisis
const DRIVE_DEFAULT = ['f5', 'f8', 'f2', 'f16', 'f21', 'f19', 'f12', 'f33'];
let driveMore = false, driveTimer = null, wakeLock = null, lastTap = null, actx = null;
function pinnedIds() { return D.errors.filter(e => e.q).sort((a, b) => a.q - b.q).map(e => e.id); }
function topErrors() {
  const pin = pinnedIds(); if (pin.length) return pin;
  const c = {}; D.lessons.forEach(l => Object.entries(l.errors || {}).forEach(([k, v]) => c[k] = (c[k] || 0) + v));
  const ids = D.errors.map(e => e.id), used = Object.keys(c).filter(k => ids.includes(k)).sort((a, b) => c[b] - c[a]);
  const out = used.slice(0, 8); for (const d of DRIVE_DEFAULT.concat(ids)) { if (out.length >= 8) break; if (!out.includes(d) && ids.includes(d)) out.push(d); }
  return out;
}
function beep() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.value = .15; o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + .08); } catch (e) {} if (navigator.vibrate) navigator.vibrate(40); }
async function keepAwake(on) { try { if (on && 'wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock = null); } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; } } catch (e) {} }
function dtime() { const d = draft; if (!d || !d.start) return '0:00'; const s = Math.floor((Date.now() - d.start) / 1000); return Math.floor(s / 60) + ':' + pad(s % 60); }
/* ---- Icônes des fautes ---- */
const ICONS = ['⚠️','🛑','🚦','🚶','👀','🪞','⚡','🐢','↔️','↪️','🔄','⏩','🛣️','🧱','🅿️','🔙','⚙️','🦶','🛞','📱','💺','💥','🪧','🚗'];
const ICON_RULES = [['telephone|portable','📱'],['ceinture','💺'],['frein a main','🅿️'],['stop','🛑'],['feu|panneau|signalisation','🚦'],['pieton','🚶'],['priorite','⚠️'],['retro|miroir','🪞'],['controle|angle mort|regard|observ','👀'],['clignot','↔️'],['rond','🔄'],['depass','⏩'],['trop vite|vitesse|exces|rapide','⚡'],['lent|hesit','🐢'],['trottoir','🧱'],['marche arriere|recul','🔙'],['creneau|garer|stationn|manoeuvre','🅿️'],['calage|cale|moteur|rapport|boite','⚙️'],['pedale|embray|accel|frein','🦶'],['volant|trajectoire','🛞'],['ligne|voie|position|placement','🛣️'],['tourne|virage|direction','↪️'],['collision|choc|sortie de route|accident','💥'],['distance|trop pres|espace','↔️']];
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function autoIcon(e) { for (const t of [norm(e.label), norm(e.cat)]) for (const [k, i] of ICON_RULES) if (new RegExp(k).test(t)) return i; return '🚗'; }
const icon = e => e.icon || autoIcon(e);
let iconEdit = null;
function iconPicker(sel, act, id) { return '<div class="ipick">' + ['auto'].concat(ICONS).map(i => '<button type="button" class="' + ((sel || 'auto') === i ? 'on' : '') + '" data-a="' + act + '" data-id="' + (id || '') + '" data-i="' + i + '">' + (i === 'auto' ? 'Auto' : i) + '</button>').join('') + '</div>'; }
function dtile(id, big) {
  const e = D.errors.find(x => x.id === id); if (!e) return ''; const c = draft.err[id] || 0;
  return '<button type="button" class="dt' + (big ? ' big' : '') + (c ? ' on' : '') + (lastTap === id ? ' flash' : '') + '" data-a="dtap" data-id="' + id + '"><i class="dic">' + icon(e) + '</i><span>' + esc(e.label) + '</span>' + (c ? '<b>' + c + '</b>' : '') + '</button>';
}
let newIcon = 'auto', editIcon = null;
/* ---- Conseils et récap de leçon ---- */
const TIP_RULES = [
  ['telephone|portable', 'Le téléphone reste rangé pendant toute la conduite, même à l\'arrêt au feu.'],
  ['ceinture', 'Boucle ta ceinture avant même de mettre le moteur en route.'],
  ['frein a main', 'Pense au frein à main dès que tu t\'arrêtes, et vérifie qu\'il est desserré avant de partir.'],
  ['stop', 'Au stop : arrêt complet des roues à la ligne, puis regarde à gauche, à droite et encore à gauche avant de repartir.'],
  ['feu|panneau|signalisation', 'Lis la route de loin : repère les feux et panneaux tôt pour avoir le temps de ralentir.'],
  ['pieton', 'Dès qu\'un piéton est près d\'un passage, ralentis et prépare-toi à t\'arrêter.'],
  ['priorite', 'À l\'approche d\'une intersection, ralentis, cherche les panneaux et regarde à droite : en cas de doute, laisse passer.'],
  ['retro|miroir', 'Prends l\'habitude de regarder tes rétroviseurs toutes les 5 à 8 secondes, et avant chaque freinage.'],
  ['angle mort', 'Avant chaque changement de voie ou départ : rétroviseur, clignotant, puis coup d\'œil par-dessus l\'épaule.'],
  ['controle|regard|observ', 'Rétroviseur intérieur, rétroviseur extérieur, angle mort : à chaque départ et avant chaque changement de direction.'],
  ['clignot', 'Mets le clignotant assez tôt (environ 3 secondes avant), du bon côté, et vérifie qu\'il s\'éteint après.'],
  ['rond', 'Dans le rond-point : cède le passage à ceux déjà engagés, choisis ta voie avant d\'entrer et mets le clignotant à droite avant ta sortie.'],
  ['depass', 'Avant de dépasser : assez d\'espace et de visibilité, rétroviseurs, clignotant, puis rabats-toi seulement quand tu vois le véhicule dans ton rétroviseur intérieur.'],
  ['trop vite|vitesse|exces|rapide', 'Surveille ton compteur régulièrement et adapte ta vitesse aux panneaux, à la météo et à la circulation.'],
  ['lent|hesit', 'Garde une allure fluide : quand la voie est libre et que tu as vérifié, avance avec décision.'],
  ['trottoir', 'Regarde loin devant dans la direction où tu veux aller, pas le trottoir : la voiture suit ton regard.'],
  ['distance|trop pres|espace', 'Garde au moins 2 secondes avec le véhicule devant toi (compte « mille un, mille deux » quand il passe un repère).'],
  ['marche arriere|recul|creneau|garer|stationn|manoeuvre', 'En manœuvre : très lentement, avec l\'embrayage, et en regardant tout autour de toi.'],
  ['calage|cale|moteur', 'Relâche l\'embrayage doucement jusqu\'au point de patinage, puis accélère légèrement.'],
  ['rapport|boite|vitesse engagee', 'Écoute le moteur : passe la vitesse supérieure quand il monte dans les tours, rétrograde avant les virages et les arrêts.'],
  ['pedale|embray|accel|frein', 'Pose bien le talon au sol et dose les pédales en douceur, sans à-coups.'],
  ['volant|trajectoire', 'Tiens le volant à 9 h 15 avec les deux mains et regarde loin pour garder une trajectoire stable.'],
  ['ligne|voie|position|placement', 'Reste bien au centre de ta voie et respecte les lignes continues : on ne les touche jamais.'],
  ['tourne|virage|direction', 'Prépare ton changement de direction tôt : rétroviseur, clignotant, placement, puis ralentis avant de tourner.'],
  ['collision|choc|sortie de route|accident', 'Anticipe : regarde loin devant et sur les côtés pour repérer les dangers avant qu\'ils arrivent.']];
function autoTip(e) { for (const t of [norm(e.label), norm(e.cat)]) for (const [k, s] of TIP_RULES) if (new RegExp(k).test(t)) return s; return ''; }
const tipOf = e => (e.tip && e.tip.trim()) || autoTip(e);
function firstName(n) { const w = String(n).trim().split(/\s+/); const f = w.filter(x => x !== x.toUpperCase()); return f.length ? f.join(' ') : (w.length > 1 ? w.slice(1).join(' ') : w[0]); }
function buildRecap(st, l) {
  const L = lessonsOf(st.id), idx = L.findIndex(x => x.id === l.id), prev = idx > 0 ? L[idx - 1] : null, t = tot(l), name = firstName(st.name);
  const lines = ['Récap de ta leçon de conduite du ' + fdate(l.date), '', 'Ia ora na ' + name + ' 👋', ''];
  if (l.note && l.note.trim()) lines.push('📝 Résumé de ton moniteur :', l.note.trim(), '');
  const errs = Object.entries(l.errors || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  if (!errs.length) lines.push('✅ Aucune faute relevée pendant cette leçon. Bravo, continue comme ça !', '');
  else {
    lines.push('⚠️ Fautes relevées (' + t + ') :');
    errs.forEach(([k, v]) => { const e = D.errors.find(x => x.id === k) || LEGACY_ERRORS.find(x => x.id === k) || { label: errLabel(k), cat: '' }; lines.push('• ' + errLabel(k) + (v > 1 ? ' (×' + v + ')' : '')); const tip = tipOf(e); if (tip) lines.push('   👉 ' + tip); });
    lines.push('');
  }
  if (prev) {
    const pt = tot(prev);
    if (t < pt) lines.push('📈 Progrès : ' + (pt - t) + ' faute' + (pt - t > 1 ? 's' : '') + ' de moins que la leçon précédente (' + pt + ' → ' + t + ').');
    else if (t > pt) lines.push('📉 ' + (t - pt) + ' faute' + (t - pt > 1 ? 's' : '') + ' de plus que la leçon précédente (' + pt + ' → ' + t + '). On garde le cap !');
    else lines.push('➖ Autant de fautes que la leçon précédente (' + t + ').');
    const fixed = Object.keys(prev.errors || {}).filter(k => (prev.errors[k] || 0) > 0 && !((l.errors || {})[k] > 0));
    if (fixed.length) lines.push('👍 Plus de faute sur : ' + fixed.map(errLabel).join(', ') + '.');
    lines.push('');
  }
  const recent = L.slice(Math.max(0, idx - 2), idx + 1), rc = {};
  recent.forEach(x => Object.entries(x.errors || {}).forEach(([k, v]) => { if (v > 0) rc[k] = (rc[k] || 0) + 1; }));
  const recurring = Object.keys(rc).filter(k => rc[k] >= 2);
  if (recurring.length) lines.push('🎯 À travailler en priorité (revient souvent) : ' + recurring.map(errLabel).join(', ') + '.', '');
  let k = 0; for (let i = idx; i >= 0; i--) { if (tot(L[i]) === 0) k++; else break; }
  if (k >= D.ready) lines.push('🏁 Objectif examen : ' + D.ready + ' leçons d\'affilée sans faute, c\'est atteint ! Tu es prêt(e) pour l\'examen.');
  else lines.push('🏁 Objectif examen : ' + D.ready + ' leçons d\'affilée sans faute (tu en es à ' + k + '/' + D.ready + ').');
  lines.push('', 'Mauruuru et à la prochaine leçon !', 'Ton moniteur — Auto-école CMR');
  return lines.join('\n');
}
function recapView(l) {
  const st = stu(l.student_id); if (!st) return list();
  return '<header class="road"><a class="back" href="#eleve-' + st.id + '">‹ ' + esc(st.name) + '</a><h1>Récap de la leçon</h1><p>' + fdate(l.date) + '</p></header><main>' +
    '<p class="muted small">Le récap est prêt. Tu peux le modifier ici avant de l\'envoyer.</p>' +
    '<textarea id="recapT" rows="18" style="font-size:15px;line-height:1.45">' + esc(buildRecap(st, l)) + '</textarea>' +
    '<div class="row" style="margin-top:12px"><button type="button" class="pri grow" data-a="rcopy">📋 Copier</button>' +
    (st.phone ? '<button type="button" class="grow" data-a="rsms" data-id="' + esc(telHref(st.phone)) + '">💬 Envoyer par SMS</button>' : '') + '</div>' +
    (st.phone ? '' : '<p class="muted small">Ajoute le numéro de l\'élève dans sa fiche pour pouvoir lui envoyer le récap par SMS.</p>') +
    '<a class="btn" href="#eleve-' + st.id + '" style="width:100%;margin-top:12px;background:transparent;color:var(--ink);border:1px solid var(--line)">Retour à la fiche</a></main>';
}
function faultEditor(e, cats) {
  return '<form id="faultE" data-id="' + e.id + '" class="card" style="display:grid;gap:10px;background:var(--soft);margin:4px 0 12px">' +
    '<label class="small muted" for="eLabel">Nom de la faute</label><input id="eLabel" maxlength="60" value="' + esc(e.label) + '" required>' +
    '<label class="small muted" for="eCat">Catégorie</label><select id="eCat">' + cats.map(c => '<option' + (c === e.cat ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '<option value="__new">+ Nouvelle catégorie…</option></select>' +
    '<input id="eNewCat" maxlength="40" placeholder="Nom de la nouvelle catégorie" hidden>' +
    '<span class="small muted">Icône</span>' + iconPicker(editIcon || e.icon || 'auto', 'eicon', e.id) +
    '<label class="small muted" for="eTip">Conseil donné dans le récap</label><textarea id="eTip" rows="3" placeholder="' + esc(autoTip(e) || 'Ex. : regarde loin devant…') + '">' + esc(e.tip || '') + '</textarea><span class="small muted">Laisse vide pour utiliser le conseil proposé (en gris).</span>' +
    '<div class="row"><button class="pri grow" type="submit">Enregistrer</button><button type="button" class="ghost" data-a="iedit" data-id="' + e.id + '">Annuler</button></div></form>';
}
function faultsView() {
  const cats = [...new Set(D.errors.map(e => e.cat))], mine = D.errors.filter(e => e.c);
  return '<header class="road"><a class="back" href="#" data-a="goback">‹ Retour</a><h1>Ajouter une faute</h1><p>' + plural(D.errors.length, 'faute') + ' dans la liste</p></header><main>' +
    '<form class="card" id="faultF" style="display:grid;gap:10px"><label class="small muted" for="fLabel">Nom de la faute (court, pour la repérer vite)</label><input id="fLabel" maxlength="60" autocomplete="off" placeholder="Ex. : Frein à main oublié" required>' +
    '<label class="small muted" for="fCat">Catégorie</label><select id="fCat">' + cats.map(c => '<option>' + esc(c) + '</option>').join('') + '<option value="__new"' + (cats.length ? '' : ' selected') + '>+ Nouvelle catégorie…</option></select>' +
    '<input id="fNewCat" maxlength="40" placeholder="Nom de la nouvelle catégorie"' + (cats.length ? ' hidden' : '') + '>' +
    '<span class="small muted">Icône</span>' + iconPicker(newIcon, 'ficon') +
    '<label class="small muted" for="fTip">Conseil pour le récap (facultatif)</label><textarea id="fTip" rows="2" placeholder="Laisse vide : un conseil sera proposé automatiquement"></textarea>' +
    '<label class="row" style="gap:8px;flex-wrap:nowrap"><input type="checkbox" id="fQuick" style="width:24px;min-height:24px"><span>Ajouter aussi aux boutons du mode conduite</span></label>' +
    '<button class="pri" type="submit">Ajouter à la liste</button></form>' +
    '<h2>Mes fautes ajoutées</h2><div class="card">' + (mine.length ? mine.map(e => '<div class="les"><button type="button" class="ghost eicb" data-a="iedit" data-id="' + e.id + '" aria-label="Changer l\'icône">' + icon(e) + '</button><span class="grow"><b>' + esc(e.label) + '</b><br><span class="small muted">' + esc(e.cat) + '</span></span><button type="button" class="ghost small" data-a="iedit" data-id="' + e.id + '" aria-label="Modifier">✎</button><button type="button" class="ghost small" data-a="fdel" data-id="' + e.id + '" aria-label="Supprimer">✕</button></div>' + (iconEdit === e.id ? faultEditor(e, cats) : '')).join('') : '<p class="muted" style="margin:0">Aucune pour l\'instant.</p>') + '</div>' +
    '<p class="muted small">Une faute supprimée reste visible dans les leçons déjà enregistrées.</p></main>';
}
function quickView() {
  const pin = pinnedIds(); let cat = '', rows = '';
  D.errors.forEach(e => { if (e.cat !== cat) { cat = e.cat; rows += '<div class="cat" style="margin:14px 0 6px">' + esc(cat) + '</div>'; }
    const on = pin.includes(e.id); rows += '<button type="button" class="qrow' + (on ? ' on' : '') + '" data-a="qtog" data-id="' + e.id + '"><span class="qbox">' + (on ? pin.indexOf(e.id) + 1 : '') + '</span><span class="grow">' + icon(e) + ' ' + esc(e.label) + '</span></button>'; });
  return '<header class="road"><a class="back" href="#" data-a="goback">‹ Retour</a><h1>Boutons rapides</h1><p>Choisis jusqu\'à ' + MAXQ + ' fautes pour les gros boutons du mode conduite</p></header><main>' +
    '<div class="card row" style="position:sticky;top:0;z-index:2"><b class="grow">' + pin.length + ' / ' + MAXQ + ' choisies</b><button type="button" class="ghost" data-a="qauto"' + (pin.length ? '' : ' disabled') + '>Choix automatique</button></div>' +
    '<p class="muted small">' + (pin.length ? 'Les boutons apparaissent dans l\'ordre où tu les as choisis (le numéro).' : 'Pour l\'instant, l\'app affiche automatiquement les fautes les plus fréquentes de tes élèves.') + '</p>' + rows + '</main>';
}
async function saveQuick() { try { await q(sb.from('settings').upsert({ user_id: USER.id, ready_n: D.ready, error_list: D.errors })); } catch (e) { fail(e, 'Choix non enregistré'); } }
const emptyErrors = back => '<div class="card empty"><p><b>Ta liste de fautes est vide.</b></p><p class="muted">Ajoute d\'abord les fautes que tu veux suivre.</p><a class="btn pri" href="#fautes">➕ Ajouter une faute</a></div>';
function driveView(st) {
  if (!D.errors.length) return '<div class="drive"><div class="dhead"><a class="back" href="#eleve-' + st.id + '">‹ Quitter</a><b class="grow">' + esc(st.name) + '</b></div>' + emptyErrors() + '</div>';
  const d = getDraft(st); if (!d.start) { d.start = Date.now(); saveDraft(); }
  const top = topErrors(), t = tot({ errors: d.err });
  let more = '';
  if (driveMore) { let cat = ''; D.errors.filter(e => !top.includes(e.id)).forEach(e => { if (e.cat !== cat) { cat = e.cat; more += '<div class="dcat">' + esc(cat) + '</div>'; } more += dtile(e.id, false); }); }
  return '<div class="drive"><div class="dhead"><a class="back" href="#eleve-' + st.id + '">‹ Quitter</a><b class="grow">' + esc(st.name) + '</b><span id="dtime">' + dtime() + '</span><a class="dedit" href="#boutons" aria-label="Modifier les boutons">✎</a></div>' +
    '<div class="dtot">' + (t ? plural(t, 'faute') : 'Aucune faute') + '</div>' +
    '<div class="dgrid' + (top.length > 12 ? ' dense2' : top.length > 8 ? ' dense' : '') + '">' + top.map(id => dtile(id, true)).join('') + '</div>' +
    '<button type="button" class="dmore" data-a="dmore">' + (driveMore ? '▲ Masquer les autres fautes' : '▼ Autres fautes (' + (D.errors.length - top.length) + ')') + '</button>' +
    (driveMore ? '<div class="dgrid small">' + more + '</div>' : '') +
    '<div class="dbar"><button type="button" class="dundo" data-a="dundo"' + (d.log.length ? '' : ' disabled') + '>↶ Annuler</button><button type="button" class="pri" data-a="dend">Terminer</button></div></div>';
}
function lessonView(st) {
  if (!D.errors.length) return '<header class="road"><a class="back" href="#eleve-' + st.id + '">‹ ' + esc(st.name) + '</a><h1>Nouvelle leçon</h1></header><main>' + emptyErrors() + '</main>';
  getDraft(st);
  let cat = '', h = '';
  D.errors.forEach(e => { if (e.cat !== cat) { cat = e.cat; h += '<h2 style="font-size:16px;margin:16px 0 8px">' + esc(cat) + '</h2>'; } const c = draft.err[e.id] || 0;
    h += '<div class="err' + (c ? ' on' : '') + '"><button type="button" class="lb" data-a="tog" data-id="' + e.id + '"><span class="eic">' + icon(e) + '</span>' + esc(e.label) + '</button><span class="cnt"><button type="button" class="ghost" data-a="dec" data-id="' + e.id + '" aria-label="Moins">−</button><output>' + c + '</output><button type="button" class="ghost" data-a="inc" data-id="' + e.id + '" aria-label="Plus">+</button></span></div>'; });
  const t = tot({ errors: draft.err });
  return '<header class="road"><a class="back" href="#eleve-' + st.id + '">‹ ' + esc(st.name) + '</a><h1>Nouvelle leçon</h1><p>Touche une erreur pour la cocher, + / − pour le nombre de fois</p></header><main>' +
    '<div class="card"><label class="small muted">Date de la leçon</label><input type="date" id="ldate" value="' + esc(draft.date) + '"></div>' + h +
    '<label class="small muted" style="display:block;margin-top:16px" for="lnote">Résumé de la leçon (ce qui s\'est passé, points forts, à revoir) : il sera repris dans le récap</label><textarea id="lnote" rows="4" placeholder="Ex. : Bonne leçon en ville. Rond-points mieux maîtrisés, mais encore des oublis de clignotant.">' + esc(draft.note) + '</textarea>' +
    '<div class="bar row"><span class="grow"><b>' + (t ? plural(t, 'erreur') : 'Aucune erreur') + '</b></span><button class="pri" data-a="savel">Enregistrer la leçon</button></div></main>';
}
async function importOld(txt) {
  let o; try { o = JSON.parse(txt); } catch (e) { toast('Texte non reconnu'); return; }
  if (!o || !Array.isArray(o.students)) { toast('Texte non reconnu'); return; }
  toast('Import en cours…', 30000);
  try {
    if (Array.isArray(o.errors)) D.errors = o.errors;
    D.ready = o.ready || D.ready;
    await q(sb.from('settings').upsert({ user_id: USER.id, ready_n: D.ready, error_list: D.errors }));
    let n = 0;
    for (const s of o.students) {
      const row = await q(sb.from('students').insert({ name: s.name }).select().single());
      const ls = (s.lessons || []).map(l => ({ student_id: row.id, date: l.date, errors: l.err || {}, note: l.note || '' }));
      if (ls.length) await q(sb.from('lessons').insert(ls));
      n++;
    }
    await loadAll(); toast(plural(n, 'élève') + ' importé' + (n > 1 ? 's' : '')); go('suivi');
  } catch (e) { fail(e, 'Import impossible'); }
}

/* ================= Calculatrice ================= */
let C = { cur: '0', typing: false, toks: [], op: null, last: null, exp: '' };
const OPS = ['+', '−', '×', '÷'];
function evalT(t) { const a = [t[0]]; for (let i = 1; i < t.length; i += 2) { const o = t[i], n = t[i + 1]; if (o === '×') a[a.length - 1] *= n; else if (o === '÷') a[a.length - 1] /= n; else a.push(o, n); } let r = a[0]; for (let i = 1; i < a.length; i += 2) r = a[i] === '+' ? r + a[i + 1] : r - a[i + 1]; return r; }
function clean(n) { if (!isFinite(n)) return 'Erreur'; if (n !== 0 && (Math.abs(n) >= 1e9 || Math.abs(n) < 1e-8)) return n.toExponential(5).replace(/\.?0+e/, 'e'); return String(+n.toPrecision(9)); }
function show(s) { if (s === 'Erreur') return s; if (/e/.test(s)) return s.replace('.', ','); const neg = s[0] === '-', b = neg ? s.slice(1) : s, [i, d] = b.split('.'); return (neg ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (d !== undefined ? ',' + d : ''); }
function key(k) {
  if (C.cur === 'Erreur' && k !== 'ac') C = { cur: '0', typing: false, toks: [], op: null, last: null, exp: '' };
  if (k !== '=' && !k.startsWith('h')) C.exp = '';
  if (/^[0-9.]$/.test(k)) {
    if (!C.typing) { C.cur = k === '.' ? '0.' : k; C.typing = true; }
    else { if (k === '.' && C.cur.includes('.')) return; if (k !== '.' && C.cur.replace(/[-.]/g, '').length >= 9) return; C.cur = C.cur === '0' && k !== '.' ? k : C.cur === '-0' && k !== '.' ? '-' + k : C.cur + k; }
    C.op = null;
  } else if (OPS.includes(k)) {
    if (C.op) C.toks[C.toks.length - 1] = k; else { C.toks.push(+C.cur, k); if (k === '+' || k === '−') C.cur = clean(evalT(C.toks.slice(0, -1))); }
    C.op = k; C.typing = false; C.last = null;
  } else if (k === '=') {
    let r, t;
    if (C.toks.length) { const n = +C.cur; t = [...C.toks]; if (C.op) t.pop(); else t.push(n); if (!C.op) C.last = [t[t.length - 2], n]; r = evalT(t); }
    else if (C.last) { t = [+C.cur, C.last[0], C.last[1]]; r = evalT(t); } else return;
    C.toks = []; C.cur = clean(r); C.typing = false; C.op = null;
    C.exp = t.map(x => typeof x === 'number' ? show(clean(x)) : x).join(' ');
    addHist(C.exp, C.cur);
  } else if (k === 'ac') { if (C.typing && C.cur !== '0') { C.cur = '0'; C.typing = false; } else C = { cur: '0', typing: false, toks: [], op: null, last: null, exp: '' }; }
  else if (k === 'pm') { if (!C.typing && C.op) { C.cur = '-0'; C.typing = true; C.op = null; } else C.cur = C.cur[0] === '-' ? C.cur.slice(1) : '-' + C.cur; }
  else if (k === 'pct') C.cur = clean(+C.cur / 100);
  else if (k === 'back') {
    C.last = null;
    if (C.op && !C.typing) { if (C.toks.length > 1) { C.toks.pop(); C.cur = clean(C.toks.pop()); C.typing = true; C.op = null; } }
    else { const s = /e/.test(C.cur) ? '' : C.cur.slice(0, -1); if (s === '' || s === '-') { C.cur = '0'; C.typing = false; if (C.toks.length) C.op = C.toks[C.toks.length - 1]; } else { C.cur = s; C.typing = true; } }
  } else if (k === 'hclear') { D.hist = []; paintHist(); sb.from('calc_history').delete().eq('user_id', USER.id).then(r => r.error && fail(r.error)); return; }
  else if (k.startsWith('h:')) { const it = D.hist[+k.slice(2)]; if (it) { C.cur = it.result; C.typing = false; C.op = null; if (!C.toks.length) C.last = null; window.scrollTo({ top: 0, behavior: 'smooth' }); } }
  updCalc();
}
async function addHist(expr, result) {
  if (result === 'Erreur') return;
  const tmp = { id: 'tmp', expr, result, created_at: new Date().toISOString() };
  D.hist.unshift(tmp); D.hist = D.hist.slice(0, 50); paintHist();
  try { const row = await q(sb.from('calc_history').insert({ expr, result }).select().single()); Object.assign(tmp, row); } catch (e) { fail(e, 'Historique non enregistré'); }
}
function paintHist() {
  const el = $('hlist'); if (!el) return; $('hclr').hidden = !D.hist.length;
  el.innerHTML = D.hist.length ? D.hist.map((h, i) => { const d = new Date(h.created_at), dd = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), tm = pad(d.getHours()) + ':' + pad(d.getMinutes());
    return '<button type="button" class="hi" data-k="h:' + i + '"><span class="ex">' + esc(h.expr) + ' =</span><span class="tm">' + (dd === today() ? tm : fdate(dd) + ' · ' + tm) + '</span><span class="rs">' + esc(show(h.result)) + '</span></button>'; }).join('') : '<p class="muted small" style="text-align:center">Tes calculs apparaîtront ici.</p>';
}
function updCalc() {
  const d = $('dmain'); if (!d) return;
  const parts = C.toks.map(x => typeof x === 'number' ? show(clean(x)) : x); if (!C.op) parts.push(show(C.cur));
  const t = parts.join(' '); d.textContent = t; $('dexp').textContent = C.exp ? C.exp + ' =' : '';
  const n = t.length; d.style.fontSize = n > 22 ? '28px' : n > 15 ? '36px' : n > 11 ? '44px' : n > 8 ? '56px' : 'clamp(56px,18vw,80px)';
  const ac = document.querySelector('[data-k=ac]'); if (ac) ac.textContent = C.typing && C.cur !== '0' ? 'C' : 'AC';
  document.querySelectorAll('.keys .op').forEach(b => b.classList.toggle('act', b.dataset.k === C.op));
}
function calcView() {
  const bk = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9l-6 7 6 7h12z"/><path d="M17 9l-6 6M11 9l6 6"/></svg>';
  const K = [['back', bk, 'fn bk'], ['ac', 'AC', 'fn'], ['pct', '%', 'fn'], ['÷', '÷', 'op'], ['7', '7'], ['8', '8'], ['9', '9'], ['×', '×', 'op'], ['4', '4'], ['5', '5'], ['6', '6'], ['−', '−', 'op'], ['1', '1'], ['2', '2'], ['3', '3'], ['+', '+', 'op'], ['pm', '±'], ['0', '0'], ['.', ','], ['=', '=', 'op']];
  return '<header class="road"><a class="back" href="#">‹ Accueil</a><h1>Calculatrice</h1></header><main><div class="calc"><div class="disp" aria-live="polite"><div class="dexp" id="dexp"></div><div id="dmain">0</div></div><div class="keys">' +
    K.map(([k, l, c]) => '<button type="button" data-k="' + k + '"' + (c ? ' class="' + c + '"' : '') + (k === 'back' ? ' aria-label="Effacer"' : '') + '>' + l + '</button>').join('') +
    '</div></div><section class="hist"><div class="row" style="justify-content:space-between"><h2>Historique</h2><button type="button" class="ghost small" id="hclr" data-k="hclear">Tout effacer</button></div><div id="hlist"></div></section></main>';
}

/* ================= Fichiers : commun ================= */
const IC = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>', pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>', next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>',
  shuf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
  rep: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>'};
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mmss = s => !isFinite(s) ? '0:00' : Math.floor(s / 60) + ':' + pad(Math.floor(s % 60));
const mediaOf = kind => D.media.filter(m => m.kind === kind);
const listsOf = kind => D.lists.filter(l => l.kind === kind);
const NAMES = {}; // noms déchiffrés (Data1.0)
const mname = m => m.encrypted ? (NAMES[m.id] || '…') : m.name;
const lname = l => l.kind === 'mplaylist' ? l.name : (NAMES['l' + l.id] || '…');
const baseName = f => f.name.replace(/\.[^.]+$/, '');
async function decryptNames() {
  if (!VKEY) return;
  await Promise.all(D.media.filter(m => m.encrypted && !NAMES[m.id]).map(async m => NAMES[m.id] = await decStr(VKEY, m.name)));
  await Promise.all(D.lists.filter(l => l.kind !== 'mplaylist' && !NAMES['l' + l.id]).map(async l => NAMES['l' + l.id] = await decStr(VKEY, l.name)));
}
async function xhrUpload(path, blob, type, onp) {
  const { data } = await sb.auth.getSession(); const tok = data.session && data.session.access_token;
  const url = window.SUPABASE_URL.replace(/\/+$/, '') + '/storage/v1/object/' + BUCKET + '/' + path.split('/').map(encodeURIComponent).join('/');
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest(); x.open('POST', url);
    x.setRequestHeader('Authorization', 'Bearer ' + tok); x.setRequestHeader('apikey', window.SUPABASE_ANON_KEY);
    x.setRequestHeader('Content-Type', type); x.setRequestHeader('x-upsert', 'false');
    x.upload.onprogress = e => { if (e.lengthComputable && onp) onp(e.loaded, e.total); };
    x.onload = () => { if (x.status >= 200 && x.status < 300) res(); else { let m = 'erreur ' + x.status; try { m = JSON.parse(x.responseText).message || m; } catch (e) {} rej(new Error(m)); } };
    x.onerror = () => rej(new Error('connexion perdue pendant l\'envoi'));
    x.send(blob);
  });
}
async function uploadMedia(kind, f, label, thumbBlob, key) {
  BUSY++; try { return await uploadMediaInner(kind, f, label, thumbBlob, key || VKEY); } finally { BUSY--; }
}
async function uploadMediaInner(kind, f, label, thumbBlob, key) {
  if (f.size > MAX_FILE - 1048576) throw new Error('trop lourde (' + mo(f.size) + ', limite 50 Mo)');
  if (usedBytes() + f.size > QUOTA) throw new Error('espace plein (1 Go)');
  if (kind !== 'music' && !key) throw new Error('Data1.0 s\'est verrouillé, réessaie');
  const secret = kind !== 'music', id = crypto.randomUUID(), path = USER.id + '/' + kind + '/' + id;
  let body = f, tpath = null;
  if (secret) { body = await encBlob(key, f, p => toast(label + ' · préparation ' + Math.round(p * 100) + ' %', 600000)); }
  toast(label + ' · envoi 0 % (' + mo(body.size) + ')', 600000);
  await xhrUpload(path, body, secret ? 'application/octet-stream' : (f.type || 'audio/mpeg'), (l, t) => toast(label + ' · envoi ' + Math.round(l / t * 100) + ' % (' + mo(l) + ' / ' + mo(t) + ')', 600000));
  if (thumbBlob) { tpath = path + '_t'; await q(sb.storage.from(BUCKET).upload(tpath, await encBlob(key, thumbBlob), { contentType: 'application/octet-stream' })); }
  const name = baseName(f);
  const row = await q(sb.from('media').insert({ id, kind, name: secret ? await encStr(key, name) : name, path, thumb_path: tpath, mime: f.type || '', size: body.size + (thumbBlob ? thumbBlob.size : 0), encrypted: secret }).select().single());
  if (secret && VKEY) NAMES[row.id] = name;
  D.media.unshift(row); return row;
}
async function deleteMedia(m) {
  try {
    await q(sb.storage.from(BUCKET).remove([m.path].concat(m.thumb_path ? [m.thumb_path] : [])));
    await q(sb.from('media').delete().eq('id', m.id));
    D.media = D.media.filter(x => x.id !== m.id);
    for (const l of D.lists.filter(l => l.item_ids.includes(m.id))) { l.item_ids = l.item_ids.filter(x => x !== m.id); await q(sb.from('lists').update({ item_ids: l.item_ids }).eq('id', l.id)); }
    return true;
  } catch (e) { fail(e, 'Suppression impossible'); return false; }
}
async function createList(kind, name) {
  const row = await q(sb.from('lists').insert({ kind, name: kind === 'mplaylist' ? name : await encStr(VKEY, name), item_ids: [] }).select().single());
  if (kind !== 'mplaylist') NAMES['l' + row.id] = name;
  D.lists.push(row); return row;
}
async function saveListItems(l) { try { await q(sb.from('lists').update({ item_ids: l.item_ids }).eq('id', l.id)); } catch (e) { fail(e); } }
async function renameList(l, name) { try { await q(sb.from('lists').update({ name: l.kind === 'mplaylist' ? name : await encStr(VKEY, name) }).eq('id', l.id)); if (l.kind === 'mplaylist') l.name = name; else NAMES['l' + l.id] = name; } catch (e) { fail(e); } }
async function deleteList(l) { try { await q(sb.from('lists').delete().eq('id', l.id)); D.lists = D.lists.filter(x => x !== l); } catch (e) { fail(e); } }
async function download(m) { const b = await q(sb.storage.from(BUCKET).download(m.path)); return m.encrypted ? decBlob(VKEY, b, m.mime || 'application/octet-stream') : b; }

/* ================= Musique ================= */
const M = { tab: 'all', open: null, menu: null, queue: [], base: [], qi: -1, shuffle: false, repeat: 'off', ctx: '' };
const au = new Audio(); au.preload = 'auto';
let seeking = false;
const tname = id => { const m = D.media.find(x => x.id === id); return m ? m.name : ''; };
async function playAt(i) {
  const id = M.queue[i], m = D.media.find(x => x.id === id); if (!m) return; M.qi = i; paintPlayer(); paintMusic();
  try {
    const { signedUrl } = await q(sb.storage.from(BUCKET).createSignedUrl(m.path, 6 * 3600));
    if (M.queue[M.qi] !== id) return;
    au.src = signedUrl; au.play().catch(() => toast('Touche ▶ dans le lecteur pour lancer la musique', 4000));
    if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: m.name, artist: M.ctx || 'Ma musique', album: 'Ma super app', artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] });
  } catch (e) { fail(e, 'Lecture impossible'); }
}
function playIds(ids, start, name, forceShuf) {
  if (!ids.length) return; M.ctx = name; M.base = ids.slice(); if (forceShuf) M.shuffle = true;
  if (M.shuffle) { const first = start == null ? ids[Math.floor(Math.random() * ids.length)] : ids[start]; M.queue = [first, ...shuf(ids.filter(x => x !== first))]; playAt(0); }
  else { M.queue = ids.slice(); playAt(start || 0); }
}
function nextT(auto) { if (M.qi + 1 < M.queue.length) playAt(M.qi + 1); else if (M.repeat === 'all' || !auto) playAt(0); else { au.pause(); au.currentTime = 0; paintPlayer(); } }
function prevT() { if (au.currentTime > 3) au.currentTime = 0; else playAt(M.qi > 0 ? M.qi - 1 : M.queue.length - 1); }
au.addEventListener('ended', () => { if (M.repeat === 'one') { au.currentTime = 0; au.play().catch(() => {}); } else nextT(true); });
au.addEventListener('play', paintPlayer); au.addEventListener('pause', paintPlayer);
au.addEventListener('timeupdate', () => { if (seeking) return; const r = $('pseek'); if (r) r.value = au.duration ? Math.round(au.currentTime / au.duration * 1000) : 0; $('pcur').textContent = mmss(au.currentTime); $('pdur').textContent = mmss(au.duration); });
if ('mediaSession' in navigator) [['play', () => au.play()], ['pause', () => au.pause()], ['previoustrack', prevT], ['nexttrack', () => nextT(false)], ['seekto', d => { if (d && isFinite(d.seekTime)) au.currentTime = d.seekTime; }]].forEach(([a, f]) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) {} });
const P = document.createElement('div'); P.id = 'player'; P.hidden = true;
P.innerHTML = '<div class="pin"><div class="pt"><b id="ptit"></b><span class="row" style="gap:6px;flex-wrap:nowrap"><span id="psub" class="small"></span><button type="button" data-p="close" class="pclose" aria-label="Fermer le lecteur">✕</button></span></div><div class="pr"><span id="pcur">0:00</span><input type="range" id="pseek" min="0" max="1000" value="0" aria-label="Position"><span id="pdur">0:00</span></div><div class="pc"><button type="button" data-p="shuf" id="pshuf" aria-label="Aléatoire">' + IC.shuf + '</button><button type="button" data-p="prev" aria-label="Précédent">' + IC.prev + '</button><button type="button" data-p="play" id="pplay" class="pbig" aria-label="Lecture / pause">' + IC.play + '</button><button type="button" data-p="next" aria-label="Suivant">' + IC.next + '</button><button type="button" data-p="rep" id="prep" aria-label="Répéter">' + IC.rep + '</button></div></div>';
document.body.appendChild(P);
P.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const a = b.dataset.p;
  if (a === 'close') { au.pause(); au.removeAttribute('src'); au.load(); M.qi = -1; M.queue = []; if ('mediaSession' in navigator) { try { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; } catch (e) {} } paintPlayer(); paintMusic(); return; }
  if (a === 'play') { if (au.paused) au.play().catch(() => {}); else au.pause(); }
  if (a === 'next') nextT(false); if (a === 'prev') prevT();
  if (a === 'shuf') { M.shuffle = !M.shuffle; const c = M.queue[M.qi]; if (M.shuffle) { M.queue = [c, ...shuf(M.queue.filter(x => x !== c))]; M.qi = 0; } else { M.queue = M.base.slice(); M.qi = Math.max(0, M.queue.indexOf(c)); } toast(M.shuffle ? 'Aléatoire activé' : 'Aléatoire désactivé'); }
  if (a === 'rep') { M.repeat = M.repeat === 'off' ? 'all' : M.repeat === 'all' ? 'one' : 'off'; toast(M.repeat === 'all' ? 'Répéter la liste' : M.repeat === 'one' ? 'Répéter ce morceau' : 'Répétition désactivée'); }
  paintPlayer(); paintMusic(); });
const seekEl = $('pseek');
seekEl.addEventListener('input', () => { seeking = true; if (au.duration) $('pcur').textContent = mmss(seekEl.value / 1000 * au.duration); });
seekEl.addEventListener('change', () => { if (au.duration) au.currentTime = seekEl.value / 1000 * au.duration; seeking = false; });
function paintPlayer() {
  const on = M.qi >= 0 && !!M.queue[M.qi]; P.hidden = !on; document.body.classList.toggle('hasp', on); if (!on) return;
  $('ptit').textContent = tname(M.queue[M.qi]); $('psub').textContent = (M.qi + 1) + ' / ' + M.queue.length;
  $('pplay').innerHTML = au.paused ? IC.play : IC.pause; $('pshuf').classList.toggle('on', M.shuffle);
  const r = $('prep'); r.classList.toggle('on', M.repeat !== 'off'); r.innerHTML = IC.rep + (M.repeat === 'one' ? '<b style="font-size:11px;margin-left:-6px">1</b>' : '');
  if ('mediaSession' in navigator) try { navigator.mediaSession.playbackState = au.paused ? 'paused' : 'playing'; } catch (e) {}
}
function paintMusic() { if (location.hash !== '#musique') return; const y = scrollY; root.innerHTML = musicView(); scrollTo(0, y); }
function trow(m, ctx, attr, curId, menuId, lists, addLabel) {
  const cur = curId === m.id, inPl = ctx === 'pl';
  let h = '<div class="trk' + (cur ? ' cur' : '') + '"><button type="button" class="tp" data-' + attr + '="play" data-id="' + m.id + '" data-ctx="' + ctx + '"><span class="tn">' + (cur ? '▶ ' : '') + esc(mname(m)) + '</span></button><button type="button" class="ghost ic" data-' + attr + '="' + (inPl ? 'rmfrom' : 'menu') + '" data-id="' + m.id + '" aria-label="' + (inPl ? 'Retirer' : 'Options') + '">' + (inPl ? '✕' : '⋯') + '</button></div>';
  if (!inPl && menuId === m.id) h += '<div class="tact"><select data-' + attr + 'sel="addto" data-id="' + m.id + '"><option value="">' + addLabel + '</option>' + (lists.length ? lists.map(l => '<option value="' + l.id + '">' + esc(lname(l)) + '</option>').join('') : '<option disabled>Crée d\'abord une playlist</option>') + '</select><button type="button" class="danger" data-' + attr + '="del" data-id="' + m.id + '">Supprimer</button></div>';
  return h;
}
function musicView() {
  const T = mediaOf('music').slice().sort((a, b) => a.name.localeCompare(b.name, 'fr')), PL = listsOf('mplaylist'), cur = M.queue[M.qi];
  let b = '';
  if (M.open) {
    const L = PL.find(l => l.id === M.open); if (!L) { M.open = null; return musicView(); }
    const ids = L.item_ids.filter(id => D.media.some(m => m.id === id)), rest = T.filter(t => !L.item_ids.includes(t.id));
    b = '<button type="button" class="ghost" data-m="close">‹ Playlists</button><h2>' + esc(L.name) + '</h2><p class="muted small">' + plural(ids.length, 'morceau', 'morceaux') + '</p>' +
      '<div class="row" style="margin-bottom:12px"><button type="button" class="pri grow" data-m="plplay"' + (ids.length ? '' : ' disabled') + '>▶ Lecture</button><button type="button" class="grow" data-m="plshuf"' + (ids.length ? '' : ' disabled') + '>Aléatoire</button></div>' +
      '<div class="card list">' + (ids.map(id => trow(D.media.find(m => m.id === id), 'pl', 'm', cur)).join('') || '<div class="empty muted">Playlist vide.</div>') + '</div>' +
      (rest.length ? '<select data-msel="addtrack"><option value="">+ Ajouter un morceau…</option>' + rest.map(t => '<option value="' + t.id + '">' + esc(t.name) + '</option>').join('') + '</select>' : '') +
      '<details class="card" style="margin-top:14px"><summary style="cursor:pointer;font-weight:700">Modifier la playlist</summary><form class="row" id="plRen" style="margin-top:12px"><input class="grow" id="plRenI" value="' + esc(L.name) + '" maxlength="50"><button type="submit">Renommer</button></form><button type="button" class="danger" data-m="pldel" style="margin-top:12px">Supprimer la playlist</button></details>';
  } else {
    b = '<label class="btn pri imp">+ Importer de la musique<input type="file" id="mfile" accept="audio/*,.mp3,.m4a,.wav,.aac" multiple></label><p class="muted small" style="margin:8px 0 14px">Enregistrée en ligne dans ton espace privé. 50 Mo max par fichier.</p>' +
      '<div class="tabs"><button type="button" data-m="tab" data-id="all" class="' + (M.tab === 'all' ? 'on' : '') + '">Morceaux (' + T.length + ')</button><button type="button" data-m="tab" data-id="pl" class="' + (M.tab === 'pl' ? 'on' : '') + '">Playlists (' + PL.length + ')</button></div>';
    if (M.tab === 'all') b += (T.length ? '<div class="row" style="margin-bottom:12px"><button type="button" class="grow" data-m="allplay">▶ Tout écouter</button><button type="button" class="grow ghost" data-m="allshuf">Aléatoire</button></div>' : '') + '<div class="card list">' + (T.map(t => trow(t, 'all', 'm', cur, M.menu, PL, 'Ajouter à une playlist…')).join('') || '<div class="empty muted">Aucun morceau pour l\'instant.</div>') + '</div>';
    else b += '<form class="card row" id="plF"><input class="grow" id="plName" placeholder="Nom de la playlist" maxlength="50" autocomplete="off"><button class="pri" type="submit">Créer</button></form><div class="card list">' + (PL.map(l => '<a class="stu" href="#musique" data-m="open" data-id="' + l.id + '"><span class="av">♪</span><span class="grow"><span class="nm">' + esc(l.name) + '</span><br><span class="muted small">' + plural(l.item_ids.length, 'morceau', 'morceaux') + '</span></span>›</a>').join('') || '<div class="empty muted">Aucune playlist.</div>') + '</div>';
  }
  return '<header class="road"><a class="back" href="#">‹ Accueil</a><h1>Musique</h1><p>' + plural(T.length, 'morceau', 'morceaux') + ' · ' + plural(PL.length, 'playlist') + '</p></header><main>' + b + '</main>';
}
async function mAct(a, id, b) {
  const L = listsOf('mplaylist').find(l => l.id === M.open), ids = () => mediaOf('music').slice().sort((x, y) => x.name.localeCompare(y.name, 'fr')).map(t => t.id);
  if (a === 'tab') { M.tab = id; M.menu = null; }
  else if (a === 'menu') M.menu = M.menu === id ? null : id;
  else if (a === 'play') { if (b.dataset.ctx === 'pl' && L) { const x = L.item_ids.filter(i => D.media.some(m => m.id === i)); playIds(x, x.indexOf(id), L.name); } else { const x = ids(); playIds(x, x.indexOf(id), 'Tous les morceaux'); } return; }
  else if (a === 'allplay' || a === 'allshuf') { if (a === 'allplay') M.shuffle = false; playIds(ids(), a === 'allshuf' ? null : 0, 'Tous les morceaux', a === 'allshuf'); return; }
  else if ((a === 'plplay' || a === 'plshuf') && L) { if (a === 'plplay') M.shuffle = false; playIds(L.item_ids.filter(i => D.media.some(m => m.id === i)), a === 'plshuf' ? null : 0, L.name, a === 'plshuf'); return; }
  else if (a === 'open') M.open = id;
  else if (a === 'close') { M.open = null; M.tab = 'pl'; }
  else if (a === 'rmfrom' && L) { L.item_ids = L.item_ids.filter(x => x !== id); saveListItems(L); }
  else if (a === 'del') { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Toucher encore pour confirmer'; return; }
    const m = D.media.find(x => x.id === id); if (m && await deleteMedia(m)) { if (M.queue[M.qi] === id) { au.pause(); au.removeAttribute('src'); M.qi = -1; M.queue = []; } else { const c = M.queue[M.qi]; M.queue = M.queue.filter(x => x !== id); M.qi = M.queue.indexOf(c); } toast('Morceau supprimé'); } M.menu = null; paintPlayer(); }
  else if (a === 'pldel' && L) { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Toucher encore pour confirmer'; return; } await deleteList(L); M.open = null; M.tab = 'pl'; toast('Playlist supprimée'); }
  paintMusic();
}
async function addMusic(files) {
  let n = 0, i = 0; const bad = [];
  for (const f of files) {
    i++;
    if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|wav)$/i.test(f.name)) { bad.push('« ' + baseName(f) + ' » format non reconnu'); continue; }
    try { if (await uploadMedia('music', f, 'Import ' + i + '/' + files.length)) n++; } catch (e) { console.error(e); bad.push('« ' + baseName(f) + ' » ' + (e && e.message ? e.message : 'erreur d\'envoi')); }
    paintMusic();
  }
  importSummary(n, 'morceau ajouté', 'morceaux ajoutés', bad);
}

/* ================= Data1.0 (vidéos + photos chiffrées) ================= */
const V = { sec: 'vid', tab: 'all', open: null, menu: null, queue: [], base: [], qi: -1, shuffle: false, repeat: 'off', ptab: 'all', popen: null, view: null, pmenu: false };
const vid = document.createElement('video'); vid.controls = true; vid.playsInline = true; vid.setAttribute('playsinline', ''); vid.preload = 'metadata';
let vUrl = null, pUrl = null;
const THUMBS = {}; // id -> object URL (miniatures déchiffrées)
vid.addEventListener('play', () => { if (!au.paused) au.pause(); }); au.addEventListener('play', () => { if (!vid.paused) vid.pause(); });
vid.addEventListener('ended', () => { if (V.repeat === 'one') { vid.currentTime = 0; vid.play().catch(() => {}); } else if (V.qi + 1 < V.queue.length) vPlayAt(V.qi + 1); else if (V.repeat === 'all') vPlayAt(0); });
function lockData() { VKEY = null; V.sel = null; V.view = null; vid.pause(); vid.removeAttribute('src'); V.qi = -1; V.queue = []; document.body.style.overflow = ''; for (const k in NAMES) delete NAMES[k]; for (const k in THUMBS) { URL.revokeObjectURL(THUMBS[k]); delete THUMBS[k]; } }
let picking = false;
document.addEventListener('click', e => { if (e.target && /^(vfile|pfile|mfile)$/.test(e.target.id)) { picking = true; const off = () => setTimeout(() => { picking = false; }, 1500); window.addEventListener('focus', off, { once: true }); } }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden && VKEY && !picking) { lockData(); if (location.hash === '#data') paintData(true); } });
function lockView() {
  const first = !D.vault;
  return '<header class="road"><a class="back" href="#">‹ Accueil</a><h1>Data1.0</h1><p>' + (first ? 'Choisis ton mot de passe' : 'Coffre chiffré') + '</p></header><main>' +
    '<form class="card auth" id="vUnl" style="margin-top:10px"><div style="font-size:40px;text-align:center">🔒</div>' +
    (first ? '<p class="small">Ce mot de passe chiffre tes photos et vidéos avant l\'envoi. <b>Si tu le perds, tes fichiers seront perdus pour toujours</b> : personne ne pourra les récupérer. Note-le dans un endroit sûr.</p><input type="password" id="vPw" placeholder="Mot de passe (8 caractères min.)" autocomplete="new-password" minlength="8" required><input type="password" id="vPw2" placeholder="Confirme le mot de passe" autocomplete="new-password" required><button class="pri" type="submit">Créer le coffre</button>'
      : '<label class="small muted" for="vPw">Mot de passe Data1.0</label><input type="password" id="vPw" autocomplete="current-password" required><button class="pri" type="submit">Déverrouiller</button>') + '</form></main>';
}
async function unlock(pw, pw2) {
  try {
    if (!D.vault) {
      if (pw.length < 8) return toast('8 caractères minimum');
      if (pw !== pw2) return toast('Les deux mots de passe sont différents');
      const salt = b64(crypto.getRandomValues(new Uint8Array(16))); toast('Création du coffre…', 10000);
      const k = await deriveKey(pw, salt), check = await encStr(k, 'super-app-ok');
      D.vault = await q(sb.from('vault').insert({ salt, check_value: check }).select().single()); VKEY = k;
    } else {
      toast('Vérification…', 10000);
      const k = await deriveKey(pw, D.vault.salt);
      if (await decStr(k, D.vault.check_value) !== 'super-app-ok') return toast('Mot de passe incorrect');
      VKEY = k;
    }
    await decryptNames(); toast('Déverrouillé'); paintData(true);
  } catch (e) { fail(e, 'Impossible'); }
}
/* grille vidéo + miniatures */
function selBar(kind, total) {
  if (!total) return '';
  if (!V.sel) return '<div class="row" style="justify-content:flex-end;margin:-4px 0 10px"><button type="button" class="ghost" data-v="selstart" data-id="' + kind + '">☑︎ Sélectionner</button></div>';
  const n = V.sel.size, w = kind === 'photo' ? 'photo' : 'vidéo';
  return '<div class="selbar"><b class="grow">' + (n ? plural(n, w + ' sélectionnée', w + 's sélectionnées') : 'Touche pour sélectionner') + '</b><button type="button" class="ghost" data-v="selall">' + (n === total ? 'Aucune' : 'Tout') + '</button><button type="button" class="danger" data-v="seldel"' + (n ? '' : ' disabled') + '>Supprimer' + (n ? ' (' + n + ')' : '') + '</button><button type="button" class="ghost" data-v="selcancel">Annuler</button></div>';
}
async function deleteMany(ids) {
  const ms = D.media.filter(m => ids.includes(m.id)); if (!ms.length) return;
  BUSY++; toast('Suppression de ' + ms.length + '…', 60000);
  try {
    const paths = []; ms.forEach(m => { paths.push(m.path); if (m.thumb_path) paths.push(m.thumb_path); });
    for (let i = 0; i < paths.length; i += 100) await q(sb.storage.from(BUCKET).remove(paths.slice(i, i + 100)));
    await q(sb.from('media').delete().in('id', ms.map(m => m.id)));
    D.media = D.media.filter(m => !ids.includes(m.id));
    for (const l of D.lists.filter(l => l.item_ids.some(x => ids.includes(x)))) { l.item_ids = l.item_ids.filter(x => !ids.includes(x)); await saveListItems(l); }
    ids.forEach(id => { if (THUMBS[id]) { URL.revokeObjectURL(THUMBS[id]); delete THUMBS[id]; } });
    if (ids.includes(V.queue[V.qi])) { vid.pause(); vid.removeAttribute('src'); V.qi = -1; V.queue = []; }
    toast(plural(ms.length, 'fichier supprimé', 'fichiers supprimés'));
  } catch (e) { fail(e, 'Suppression impossible'); try { await loadAll(); } catch (x) {} }
  finally { BUSY--; }
}
function vgrid(ids, ctx, cur) {
  const selMode = V.sel && ctx === 'all';
  return '<div class="pgrid vgrid">' + ids.map(id => { const m = D.media.find(x => x.id === id); if (!m) return '';
    if (selMode) { const on = V.sel.has(id); return '<div class="vt' + (on ? ' sel' : '') + '"><button type="button" class="vtimg" data-v="sel" data-id="' + id + '" aria-pressed="' + on + '">' + (m.thumb_path ? '<img data-th="' + id + '" src="' + (THUMBS[id] || PIX) + '" alt="">' : '') + '<span class="vname">' + esc(mname(m)) + '</span><span class="chk">' + (on ? '✓' : '') + '</span></button></div>'; }
    return '<div class="vt' + (cur === id ? ' cur' : '') + '"><button type="button" class="vtimg" data-v="play" data-id="' + id + '" data-ctx="' + ctx + '" aria-label="Lire ' + esc(mname(m)) + '">' + (m.thumb_path ? '<img data-th="' + id + '" src="' + (THUMBS[id] || PIX) + '" alt="">' : '') + '<span class="vplay">' + (cur === id ? '♪' : '▶') + '</span><span class="vname">' + esc(mname(m)) + '</span></button><button type="button" class="vtm" data-v="vmenu" data-id="' + id + '" data-ctx="' + ctx + '" aria-label="Options">⋯</button></div>'; }).join('') + '</div>';
}
function vSheet() {
  const m = D.media.find(x => x.id === V.menu); if (!m) { V.menu = null; return ''; }
  const PL = listsOf('vplaylist'), inPl = V.menuCtx === 'pl';
  return '<div class="sheet" data-v="mclose"><div class="sheetin" data-v="noop"><b>' + esc(mname(m)) + '</b>' +
    (inPl ? '<button type="button" class="ghost" data-v="rmfrom" data-id="' + m.id + '">Retirer de la playlist</button>'
      : '<select data-vsel="addto" data-id="' + m.id + '"><option value="">Ajouter à une playlist…</option>' + (PL.length ? PL.map(l => '<option value="' + l.id + '">' + esc(lname(l)) + '</option>').join('') : '<option disabled>Crée d\'abord une playlist</option>') + '</select>') +
    '<button type="button" class="danger" data-v="del" data-id="' + m.id + '">Supprimer la vidéo</button><button type="button" class="ghost" data-v="mclose">Annuler</button></div></div>';
}
async function makeVideoThumb(blob) {
  const url = URL.createObjectURL(blob), v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = url;
  const wait = (ev, ms) => new Promise(r => { let done = false; const f = () => { if (!done) { done = true; r(); } }; v.addEventListener(ev, f, { once: true }); setTimeout(f, ms); });
  try {
    try { await v.play(); v.pause(); } catch (e) {}
    if (v.readyState < 2) await wait('loadeddata', 6000);
    try { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); await wait('seeked', 3000); } catch (e) {}
    if (!v.videoWidth) return null;
    const s = Math.min(1, 360 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
    c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(r, 'image/jpeg', .7));
  } catch (e) { return null; } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}
async function addMissingThumb(m, bl) {
  if (m.thumb_path || !VKEY) return;
  try { const th = await makeVideoThumb(bl); if (!th) return; const tpath = m.path + '_t', enc = await encBlob(VKEY, th);
    await q(sb.storage.from(BUCKET).upload(tpath, enc, { contentType: 'application/octet-stream', upsert: true }));
    await q(sb.from('media').update({ thumb_path: tpath, size: (+m.size || 0) + enc.size }).eq('id', m.id));
    m.thumb_path = tpath; m.size = (+m.size || 0) + enc.size; THUMBS[m.id] = URL.createObjectURL(th);
  } catch (e) { console.warn(e); }
}
function vPlayAt(i) {
  const id = V.queue[i], m = D.media.find(x => x.id === id); if (!m) return; V.qi = i; vid.pause(); vid.removeAttribute('src'); paintData(true);
  toast('Chargement de la vidéo…', 60000);
  download(m).then(bl => { if (V.queue[V.qi] !== id) return; if (vUrl) URL.revokeObjectURL(vUrl); vUrl = URL.createObjectURL(bl); vid.src = vUrl; toast('Prêt', 800); vid.play().catch(() => toast('Touche ▶ sur la vidéo pour la lancer', 4000)); if (!m.thumb_path) setTimeout(() => addMissingThumb(m, bl), 1500); }).catch(e => fail(e, 'Vidéo illisible'));
}
function vPlayIds(ids, start, forceShuf) {
  if (!ids.length) return; V.base = ids.slice(); if (forceShuf) V.shuffle = true;
  if (V.shuffle) { const first = start == null ? ids[Math.floor(Math.random() * ids.length)] : ids[start]; V.queue = [first, ...shuf(ids.filter(x => x !== first))]; vPlayAt(0); }
  else { V.queue = ids.slice(); vPlayAt(start || 0); }
}
function vidBody() {
  const T = mediaOf('video'), PL = listsOf('vplaylist'), cur = V.queue[V.qi]; let b = '';
  if (V.qi >= 0 && cur) {
    const m = D.media.find(x => x.id === cur);
    b += '<div class="vbox" id="vbox"></div><div class="row" style="margin-top:10px"><b class="grow">' + esc(m ? mname(m) : '') + '</b><span class="muted small">' + (V.qi + 1) + ' / ' + V.queue.length + '</span></div>' +
      '<div class="vctl"><button type="button" data-v="shuf" class="' + (V.shuffle ? 'on' : '') + '" aria-label="Aléatoire">' + IC.shuf + '</button><button type="button" data-v="prev" aria-label="Précédente">' + IC.prev + '</button><button type="button" data-v="next" aria-label="Suivante">' + IC.next + '</button><button type="button" data-v="rep" class="' + (V.repeat !== 'off' ? 'on' : '') + '" aria-label="Répéter">' + IC.rep + (V.repeat === 'one' ? '<b style="font-size:11px;margin-left:-4px">1</b>' : '') + '</button><button type="button" data-v="stop" aria-label="Fermer">✕</button></div>';
  }
  if (V.open) {
    const L = PL.find(l => l.id === V.open); if (!L) { V.open = null; return vidBody(); }
    const ids = L.item_ids.filter(id => D.media.some(m => m.id === id)), rest = T.filter(t => !L.item_ids.includes(t.id));
    return b + '<button type="button" class="ghost" data-v="close" style="margin-top:12px">‹ Playlists</button><h2>' + esc(lname(L)) + '</h2>' +
      '<div class="row" style="margin-bottom:12px"><button type="button" class="pri grow" data-v="plplay"' + (ids.length ? '' : ' disabled') + '>▶ Lecture</button><button type="button" class="grow" data-v="plshuf"' + (ids.length ? '' : ' disabled') + '>Aléatoire</button></div>' +
      (ids.length ? vgrid(ids, 'pl', cur) : '<div class="card empty muted">Playlist vide.</div>') +
      (rest.length ? '<select data-vsel="addtrack"><option value="">+ Ajouter une vidéo…</option>' + rest.map(t => '<option value="' + t.id + '">' + esc(mname(t)) + '</option>').join('') + '</select>' : '') +
      '<details class="card" style="margin-top:14px"><summary style="cursor:pointer;font-weight:700">Modifier la playlist</summary><form class="row" id="vplRen" style="margin-top:12px"><input class="grow" id="vplRenI" value="' + esc(lname(L)) + '" maxlength="50"><button type="submit">Renommer</button></form><button type="button" class="danger" data-v="pldel" style="margin-top:12px">Supprimer la playlist</button></details>';
  }
  b += '<label class="btn pri imp" style="margin-top:12px">+ Importer des vidéos<input type="file" id="vfile" accept="video/*" multiple></label><p class="muted small" style="margin:8px 0 14px">Chiffrées sur ton iPhone puis envoyées dans ton espace privé. 50 Mo max par vidéo (environ 1 minute).</p>' +
    '<div class="tabs"><button type="button" data-v="tab" data-id="all" class="' + (V.tab === 'all' ? 'on' : '') + '">Vidéos (' + T.length + ')</button><button type="button" data-v="tab" data-id="pl" class="' + (V.tab === 'pl' ? 'on' : '') + '">Playlists (' + PL.length + ')</button></div>';
  if (V.tab === 'all') b += (T.length && !V.sel ? '<div class="row" style="margin-bottom:12px"><button type="button" class="grow" data-v="allplay">▶ Tout regarder</button><button type="button" class="grow ghost" data-v="allshuf">Aléatoire</button></div>' : '') + selBar('video', T.length) + (T.length ? vgrid(T.map(t => t.id), 'all', cur) : '<div class="card empty muted">Aucune vidéo pour l\'instant.</div>');
  else b += '<form class="card row" id="vplF"><input class="grow" id="vplName" placeholder="Nom de la playlist" maxlength="50" autocomplete="off"><button class="pri" type="submit">Créer</button></form><div class="card list">' + (PL.map(l => '<a class="stu" href="#data" data-v="open" data-id="' + l.id + '"><span class="av">▶</span><span class="grow"><span class="nm">' + esc(lname(l)) + '</span><br><span class="muted small">' + plural(l.item_ids.length, 'vidéo') + '</span></span>›</a>').join('') || '<div class="empty muted">Aucune playlist.</div>') + '</div>';
  return b;
}
/* photos */
async function makeThumb(blob) {
  let src, w, h, url;
  try { src = await createImageBitmap(blob); w = src.width; h = src.height; }
  catch (e) { url = URL.createObjectURL(blob); src = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; }); w = src.naturalWidth; h = src.naturalHeight; }
  const s = Math.min(1, 360 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); if (url) URL.revokeObjectURL(url);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .75));
}
function loadThumbs() {
  document.querySelectorAll('img[data-th]').forEach(img => {
    const id = img.dataset.th; if (THUMBS[id]) { img.src = THUMBS[id]; return; }
    if (THUMBS[id] === null) return; const m = D.media.find(x => x.id === id); if (!m || !m.thumb_path || !VKEY) return;
    THUMBS[id] = null;
    q(sb.storage.from(BUCKET).download(m.thumb_path)).then(b => decBlob(VKEY, b, 'image/jpeg')).then(bl => { THUMBS[id] = URL.createObjectURL(bl); document.querySelectorAll('img[data-th="' + id + '"]').forEach(x => x.src = THUMBS[id]); }).catch(() => { delete THUMBS[id]; });
  });
}
const PIX = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
function pgrid(ids, ctx) { if (V.sel && ctx === 'all') return '<div class="pgrid">' + ids.map(id => { const on = V.sel.has(id); return '<button type="button" class="psel' + (on ? ' sel' : '') + '" data-v="sel" data-id="' + id + '" aria-pressed="' + on + '"><img data-th="' + id + '" src="' + (THUMBS[id] || PIX) + '" alt=""><span class="chk">' + (on ? '✓' : '') + '</span></button>'; }).join('') + '</div>';
  return '<div class="pgrid">' + ids.map((id, i) => '<button type="button" data-v="pview" data-id="' + i + '" data-ctx="' + ctx + '" aria-label="Voir la photo"><img data-th="' + id + '" src="' + (THUMBS[id] || PIX) + '" alt=""></button>').join('') + '</div>'; }
function pViewer() {
  const v = V.view, id = v.ids[v.i], A = v.album ? D.lists.find(a => a.id === v.album) : null, AL = listsOf('album');
  return '<div id="pview" role="dialog" aria-label="Photo"><div class="pvtop"><button type="button" data-v="pclose" aria-label="Fermer">✕</button><span>' + (v.i + 1) + ' / ' + v.ids.length + '</span><button type="button" data-v="pmenu" aria-label="Options">⋯</button></div>' +
    (V.pmenu ? '<div class="pvmenu">' + (A ? '<button type="button" class="ghost" data-v="prm">Retirer de « ' + esc(lname(A)) + ' »</button>' : '<select data-vsel="palb"><option value="">Ajouter à un album…</option>' + (AL.length ? AL.map(a => '<option value="' + a.id + '">' + esc(lname(a)) + '</option>').join('') : '<option disabled>Crée d\'abord un album</option>') + '</select>') + '<button type="button" class="danger" data-v="pdel">Supprimer la photo</button></div>' : '') +
    '<div class="pvimg"><img id="pimg" src="' + (THUMBS[id] || PIX) + '" alt=""></div>' +
    (v.ids.length > 1 ? '<button type="button" class="pvnav l" data-v="pprev" aria-label="Précédente">‹</button><button type="button" class="pvnav r" data-v="pnext" aria-label="Suivante">›</button>' : '') + '</div>';
}
function pLoadFull() {
  if (!V.view) return; const id = V.view.ids[V.view.i], m = D.media.find(x => x.id === id); if (!m) return;
  download(m).then(bl => { if (!V.view || V.view.ids[V.view.i] !== id) return; if (pUrl) URL.revokeObjectURL(pUrl); pUrl = URL.createObjectURL(bl); const im = $('pimg'); if (im) im.src = pUrl; }).catch(e => fail(e, 'Photo illisible'));
}
function pStep(d) { if (!V.view) return; const L = V.view.ids.length; V.view.i = (V.view.i + d + L) % L; V.pmenu = false; paintData(); pLoadFull(); }
function phoBody() {
  const ph = mediaOf('photo'), AL = listsOf('album');
  if (V.popen) {
    const A = AL.find(a => a.id === V.popen); if (!A) { V.popen = null; return phoBody(); }
    const ids = A.item_ids.filter(id => D.media.some(m => m.id === id));
    return '<button type="button" class="ghost" data-v="pclosealb">‹ Albums</button><h2>' + esc(lname(A)) + '</h2><p class="muted small">' + plural(ids.length, 'photo') + '. Pour en ajouter, ouvre une photo depuis « Photos » puis ⋯.</p>' + (ids.length ? pgrid(ids, 'alb') : '<div class="card empty muted">Album vide.</div>') +
      '<details class="card" style="margin-top:14px"><summary style="cursor:pointer;font-weight:700">Modifier l\'album</summary><form class="row" id="palRen" style="margin-top:12px"><input class="grow" id="palRenI" value="' + esc(lname(A)) + '" maxlength="50"><button type="submit">Renommer</button></form><button type="button" class="danger" data-v="paldel" style="margin-top:12px">Supprimer l\'album</button></details>';
  }
  let b = '<label class="btn pri imp">+ Importer des photos<input type="file" id="pfile" accept="image/*" multiple></label><p class="muted small" style="margin:8px 0 14px">Chiffrées sur ton iPhone puis envoyées dans ton espace privé.</p>' +
    '<div class="tabs"><button type="button" data-v="ptab" data-id="all" class="' + (V.ptab === 'all' ? 'on' : '') + '">Photos (' + ph.length + ')</button><button type="button" data-v="ptab" data-id="alb" class="' + (V.ptab === 'alb' ? 'on' : '') + '">Albums (' + AL.length + ')</button></div>';
  if (V.ptab === 'all') b += selBar('photo', ph.length) + (ph.length ? pgrid(ph.map(p => p.id), 'all') : '') + (ph.length ? '' : '<div class="card empty muted">Aucune photo pour l\'instant.</div>');
  else b += '<form class="card row" id="palF"><input class="grow" id="palName" placeholder="Nom de l\'album" maxlength="50" autocomplete="off"><button class="pri" type="submit">Créer</button></form><div class="card list">' + (AL.map(a => { const ids = a.item_ids.filter(id => D.media.some(m => m.id === id)); return '<a class="stu" href="#data" data-v="popenalb" data-id="' + a.id + '">' + (ids.length ? '<img class="acov" data-th="' + ids[0] + '" src="' + (THUMBS[ids[0]] || PIX) + '" alt="">' : '<span class="av">🖼</span>') + '<span class="grow"><span class="nm">' + esc(lname(a)) + '</span><br><span class="muted small">' + plural(ids.length, 'photo') + '</span></span>›</a>'; }).join('') || '<div class="empty muted">Aucun album.</div>') + '</div>';
  return b;
}
function dataView() {
  if (!VKEY) return lockView();
  const n = mediaOf('video').length, m = mediaOf('photo').length;
  let b = '<div class="tabs sec"><button type="button" data-v="sec" data-id="vid" class="' + (V.sec === 'vid' ? 'on' : '') + '">Vidéos</button><button type="button" data-v="sec" data-id="pho" class="' + (V.sec === 'pho' ? 'on' : '') + '">Photos</button></div>';
  b += V.sec === 'pho' ? phoBody() : vidBody();
  b += '<button type="button" class="ghost" data-v="lock" style="width:100%;margin-top:18px">🔒 Verrouiller Data1.0</button>';
  if (V.sec === 'pho' && V.view) b += pViewer();
  if (V.sec === 'vid' && V.menu) b += vSheet();
  return '<header class="road"><a class="back" href="#">‹ Accueil</a><h1>Data1.0</h1><p>' + plural(n, 'vidéo') + ' · ' + plural(m, 'photo') + '</p></header><main>' + b + '</main>';
}
function paintData(top) {
  if (location.hash !== '#data') { vid.pause(); return; }
  const y = scrollY; root.innerHTML = dataView(); const box = $('vbox'); if (box) box.appendChild(vid); scrollTo(0, top ? 0 : y); loadThumbs();
}
function importSummary(n, w, ws, bad) {
  const ok = n ? plural(n, w, ws) : 'Rien n\'a été ajouté';
  if (!bad.length) return toast(ok, 3000);
  toast(ok + ' · ' + bad.length + ' non ajouté' + (bad.length > 1 ? 's' : '') + ' : ' + bad.join(' ; '), 12000);
}
async function addData(kind, files) {
  const key = VKEY; let n = 0, i = 0; const bad = [];
  if (!key) { toast('Déverrouille Data1.0 puis réessaie', 5000); return; }
  for (const f of files) {
    i++;
    const ok = kind === 'video' ? (/^video\//.test(f.type) || /\.(mp4|mov|m4v|3gp)$/i.test(f.name)) : (/^image\//.test(f.type) || /\.(jpe?g|png|gif|webp|heic)$/i.test(f.name));
    if (!ok) { bad.push('« ' + baseName(f) + ' » format non reconnu'); continue; }
    try {
      let th = null; try { th = kind === 'photo' ? await makeThumb(f) : await makeVideoThumb(f); } catch (e) {}
      const row = await uploadMedia(kind, f, (kind === 'photo' ? 'Photo ' : 'Vidéo ') + i + '/' + files.length, th, key);
      if (row) { n++; if (th) THUMBS[row.id] = URL.createObjectURL(th); }
    } catch (e) { console.error(e); bad.push('« ' + baseName(f) + ' » ' + (e && e.message ? e.message : 'erreur d\'envoi')); }
    paintData();
  }
  importSummary(n, kind === 'photo' ? 'photo ajoutée' : 'vidéo ajoutée', kind === 'photo' ? 'photos ajoutées' : 'vidéos ajoutées', bad);
}
async function vAct(a, id, b) {
  const PL = listsOf('vplaylist'), L = PL.find(l => l.id === V.open);
  if (a === 'lock') { lockData(); }
  else if (a === 'selstart') { V.sel = new Set(); V.selKind = id; V.menu = null; }
  else if (a === 'sel') { if (V.sel) { V.sel.has(id) ? V.sel.delete(id) : V.sel.add(id); } }
  else if (a === 'selall') { if (V.sel) { const all = mediaOf(V.selKind).map(m => m.id); V.sel = V.sel.size === all.length ? new Set() : new Set(all); } }
  else if (a === 'selcancel') V.sel = null;
  else if (a === 'seldel') { if (!V.sel || !V.sel.size) return; if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmer : supprimer ' + V.sel.size + ' ?'; return; } const ids = [...V.sel]; V.sel = null; await deleteMany(ids); }
  else if (a === 'sec') { V.sel = null; V.sec = id; V.view = null; if (id === 'pho') vid.pause(); }
  else if (a === 'tab') { V.tab = id; V.menu = null; V.sel = null; }
  else if (a === 'menu') V.menu = V.menu === id ? null : id;
  else if (a === 'noop') return;
  else if (a === 'vmenu') { V.menu = id; V.menuCtx = b.dataset.ctx; }
  else if (a === 'mclose') { V.menu = null; }
  else if (a === 'play') { const ids = b.dataset.ctx === 'pl' && L ? L.item_ids.filter(x => D.media.some(m => m.id === x)) : mediaOf('video').map(t => t.id); vPlayIds(ids, ids.indexOf(id)); return; }
  else if (a === 'allplay' || a === 'allshuf') { if (a === 'allplay') V.shuffle = false; vPlayIds(mediaOf('video').map(t => t.id), a === 'allshuf' ? null : 0, a === 'allshuf'); return; }
  else if ((a === 'plplay' || a === 'plshuf') && L) { if (a === 'plplay') V.shuffle = false; vPlayIds(L.item_ids.filter(x => D.media.some(m => m.id === x)), a === 'plshuf' ? null : 0, a === 'plshuf'); return; }
  else if (a === 'next') { vPlayAt(V.qi + 1 < V.queue.length ? V.qi + 1 : 0); return; }
  else if (a === 'prev') { if (vid.currentTime > 3) vid.currentTime = 0; else vPlayAt(V.qi > 0 ? V.qi - 1 : V.queue.length - 1); return; }
  else if (a === 'shuf') { V.shuffle = !V.shuffle; const c = V.queue[V.qi]; if (V.shuffle) { V.queue = [c, ...shuf(V.queue.filter(x => x !== c))]; V.qi = 0; } else { V.queue = V.base.slice(); V.qi = Math.max(0, V.queue.indexOf(c)); } }
  else if (a === 'rep') { V.repeat = V.repeat === 'off' ? 'all' : V.repeat === 'all' ? 'one' : 'off'; toast(V.repeat === 'all' ? 'Répéter la liste' : V.repeat === 'one' ? 'Répéter cette vidéo' : 'Répétition désactivée'); }
  else if (a === 'stop') { vid.pause(); vid.removeAttribute('src'); V.qi = -1; V.queue = []; }
  else if (a === 'open') V.open = id;
  else if (a === 'close') { V.open = null; V.tab = 'pl'; }
  else if (a === 'rmfrom' && L) { L.item_ids = L.item_ids.filter(x => x !== id); saveListItems(L); V.menu = null; }
  else if (a === 'del') { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Toucher encore pour confirmer'; return; } const m = D.media.find(x => x.id === id); if (m && await deleteMedia(m)) { if (V.queue[V.qi] === id) { vid.pause(); vid.removeAttribute('src'); V.qi = -1; V.queue = []; } toast('Vidéo supprimée'); } V.menu = null; }
  else if (a === 'pldel' && L) { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Toucher encore pour confirmer'; return; } await deleteList(L); V.open = null; V.tab = 'pl'; }
  else if (a === 'ptab') { V.ptab = id; V.sel = null; }
  else if (a === 'popenalb') V.popen = id;
  else if (a === 'pclosealb') { V.popen = null; V.ptab = 'alb'; }
  else if (a === 'pview') { const ids = b.dataset.ctx === 'alb' ? (D.lists.find(x => x.id === V.popen) || { item_ids: [] }).item_ids.filter(x => D.media.some(m => m.id === x)) : mediaOf('photo').map(p => p.id); V.view = { ids, i: +id, album: b.dataset.ctx === 'alb' ? V.popen : null }; V.pmenu = false; document.body.style.overflow = 'hidden'; paintData(); pLoadFull(); return; }
  else if (a === 'pclose') { V.view = null; V.pmenu = false; document.body.style.overflow = ''; }
  else if (a === 'pnext' || a === 'pprev') { pStep(a === 'pnext' ? 1 : -1); return; }
  else if (a === 'pmenu') { V.pmenu = !V.pmenu; paintData(); pLoadFull(); return; }
  else if (a === 'prm' && V.view) { const A = D.lists.find(x => x.id === V.view.album), pid = V.view.ids[V.view.i]; if (A) { A.item_ids = A.item_ids.filter(x => x !== pid); saveListItems(A); } V.view.ids = V.view.ids.filter(x => x !== pid); V.pmenu = false; if (!V.view.ids.length) { V.view = null; document.body.style.overflow = ''; } else V.view.i = Math.min(V.view.i, V.view.ids.length - 1); paintData(); pLoadFull(); return; }
  else if (a === 'pdel' && V.view) { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Toucher encore pour supprimer'; return; } const pid = V.view.ids[V.view.i], m = D.media.find(x => x.id === pid);
    if (m && await deleteMedia(m)) { V.view.ids = V.view.ids.filter(x => x !== pid); if (!V.view.ids.length) { V.view = null; document.body.style.overflow = ''; } else V.view.i = Math.min(V.view.i, V.view.ids.length - 1); toast('Photo supprimée'); } V.pmenu = false; paintData(); pLoadFull(); return; }
  else if (a === 'paldel') { const A = D.lists.find(x => x.id === V.popen); if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Toucher encore pour confirmer'; return; } if (A) await deleteList(A); V.popen = null; V.ptab = 'alb'; }
  paintData();
}
let tx0 = null;
document.addEventListener('touchstart', e => { tx0 = e.target.closest && e.target.closest('#pview .pvimg') ? e.touches[0].clientX : null; }, { passive: true });
document.addEventListener('touchend', e => { if (tx0 == null) return; const dx = e.changedTouches[0].clientX - tx0; tx0 = null; if (Math.abs(dx) > 50) pStep(dx < 0 ? 1 : -1); }, { passive: true });

/* ================= Routeur ================= */
function render() {
  if (!USER) { root.innerHTML = authView(); return; }
  if (!D.loaded) { root.innerHTML = '<header class="road"><h1>Ma super app</h1><p><span class="spin"></span> Chargement de tes données…</p></header>'; return; }
  const h = location.hash.slice(1);
  if (!h.startsWith('conduite-')) { document.body.classList.remove('drivemode'); clearInterval(driveTimer); keepAwake(false); lastTap = null; }
  if (h !== 'data') { vid.pause(); if (V.view) { V.view = null; document.body.style.overflow = ''; } if (VKEY) lockData(); }
  if (h === 'data') return paintData(true);
  if (h === 'musique') { root.innerHTML = musicView(); scrollTo(0, 0); return; }
  if (h === 'calc') { root.innerHTML = calcView(); updCalc(); paintHist(); scrollTo(0, 0); return; }
  let v;
  if (h === 'fautes') v = faultsView();
  else if (h === 'boutons') v = quickView();
  else if (h === 'suivi') v = list();
  else if (h.startsWith('eleve-')) { const st = stu(h.slice(6)); v = st ? detail(st) : list(); }
  else if (h.startsWith('lecon-')) { const st = stu(h.slice(6)); v = st ? lessonView(st) : list(); }
  else if (h.startsWith('recap-')) { const l = D.lessons.find(x => x.id === h.slice(6)); v = l ? recapView(l) : list(); }
  else if (h.startsWith('conduite-')) { const st = stu(h.slice(9)); if (st) { document.body.classList.add('drivemode'); root.innerHTML = driveView(st); keepAwake(true); clearInterval(driveTimer); driveTimer = setInterval(() => { const el = $('dtime'); if (el) el.textContent = dtime(); }, 1000); return; } v = list(); }
  else v = home();
  root.innerHTML = v; scrollTo(0, 0);
}
const curStudent = () => stu(location.hash.slice(1).replace(/^(eleve|lecon|conduite)-/, ''));

/* ================= Événements ================= */
root.addEventListener('submit', async e => {
  e.preventDefault(); const t = e.target.id;
  try {
    if (t === 'authF') {
      const email = $('aEmail').value.trim(), password = $('aPw').value;
      if (authMode === 'in') { await q(sb.auth.signInWithPassword({ email, password })); }
      else { const r = await q(sb.auth.signUp({ email, password })); if (!r.session) { toast('Compte créé : confirme ton email puis connecte-toi', 8000); authMode = 'in'; render(); } }
      return;
    }
    if (t === 'addF') { const n = $('newName').value.trim(), ph = $('newPhone').value.trim(); if (!n) return; const row = await q(sb.from('students').insert({ name: n, phone: ph }).select().single()); D.students.push(row); toast('Élève ajouté'); go('eleve-' + row.id); return; }
    if (t === 'faultE') {
      const er = D.errors.find(x => x.id === e.target.dataset.id); if (!er) return;
      const label = $('eLabel').value.trim(); let cat = $('eCat').value; if (cat === '__new') cat = $('eNewCat').value.trim();
      if (!label) return; if (!cat) { toast('Donne un nom à la nouvelle catégorie'); return; }
      if (D.errors.some(x => x !== er && x.label.toLowerCase() === label.toLowerCase())) { toast('Une autre faute porte déjà ce nom'); return; }
      const moved = cat !== er.cat; er.label = label; er.cat = cat;
      if (editIcon) { if (editIcon === 'auto') delete er.icon; else er.icon = editIcon; }
      const tip = $('eTip').value.trim(); if (tip) er.tip = tip; else delete er.tip;
      if (moved) { D.errors = D.errors.filter(x => x !== er); const i = D.errors.map(x => x.cat).lastIndexOf(cat); if (i >= 0) D.errors.splice(i + 1, 0, er); else D.errors.push(er); }
      iconEdit = null; editIcon = null; await saveQuick(); toast('Faute modifiée ✓'); render(); return;
    }
    if (t === 'faultF') {
      const label = $('fLabel').value.trim(); let cat = $('fCat').value; if (cat === '__new') cat = $('fNewCat').value.trim();
      if (!label) return; if (!cat) { toast('Donne un nom à la nouvelle catégorie'); return; }
      if (D.errors.some(x => x.label.toLowerCase() === label.toLowerCase())) { toast('Cette faute existe déjà'); return; }
      const er = { id: 'c' + Date.now().toString(36), cat, label, c: true }; if (newIcon !== 'auto') er.icon = newIcon; const ftip = $('fTip').value.trim(); if (ftip) er.tip = ftip; newIcon = 'auto';
      const pin = pinnedIds(); if ($('fQuick').checked) { if (pin.length >= MAXQ) toast(MAXQ + ' boutons maximum : non ajoutée aux boutons'); else er.q = pin.length + 1; }
      const i = D.errors.map(x => x.cat).lastIndexOf(cat); if (i >= 0) D.errors.splice(i + 1, 0, er); else D.errors.push(er);
      await saveQuick(); toast('« ' + label + ' » ajoutée ✓'); render(); return;
    }
    if (t === 'renF') { const st = curStudent(), n = $('ren').value.trim(), ph = $('renPhone').value.trim(); if (st && n) { await q(sb.from('students').update({ name: n, phone: ph }).eq('id', st.id)); st.name = n; st.phone = ph; toast('Élève modifié'); render(); } return; }
    if (t === 'vUnl') { const p2 = $('vPw2'); unlock($('vPw').value, p2 ? p2.value : ''); return; }
    if (t === 'plF') { const n = $('plName').value.trim(); if (!n) return; const l = await createList('mplaylist', n); M.open = l.id; paintMusic(); return; }
    if (t === 'plRen') { const L = D.lists.find(l => l.id === M.open), n = $('plRenI').value.trim(); if (L && n) { await renameList(L, n); paintMusic(); } return; }
    if (t === 'vplF') { const n = $('vplName').value.trim(); if (!n) return; const l = await createList('vplaylist', n); V.open = l.id; paintData(); return; }
    if (t === 'vplRen') { const L = D.lists.find(l => l.id === V.open), n = $('vplRenI').value.trim(); if (L && n) { await renameList(L, n); paintData(); } return; }
    if (t === 'palF') { const n = $('palName').value.trim(); if (!n) return; const l = await createList('album', n); V.popen = l.id; paintData(); return; }
    if (t === 'palRen') { const L = D.lists.find(l => l.id === V.popen), n = $('palRenI').value.trim(); if (L && n) { await renameList(L, n); paintData(); } return; }
  } catch (err) { fail(err, t === 'authF' ? 'Connexion impossible' : 'Erreur'); }
});
root.addEventListener('click', async e => {
  const vb = e.target.closest('[data-v]'); if (vb) { e.preventDefault(); vAct(vb.dataset.v, vb.dataset.id, vb); return; }
  const mb = e.target.closest('[data-m]'); if (mb) { e.preventDefault(); mAct(mb.dataset.m, mb.dataset.id, mb); return; }
  const ck = e.target.closest('[data-k]'); if (ck) { key(ck.dataset.k); return; }
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, id = b.dataset.id, st = curStudent();
  try {
    if (a === 'authmode') { authMode = authMode === 'in' ? 'up' : 'in'; render(); return; }
    if (a === 'logout') { await sb.auth.signOut(); return; }
    if (a === 'import') { importOld($('impT').value); return; }
    if (a === 'goback') { e.preventDefault(); if (history.length > 1) history.back(); else go('suivi'); return; }
    if (a === 'qtog') { const er = D.errors.find(x => x.id === id); if (!er) return; const pin = pinnedIds();
      if (er.q) { delete er.q; pinnedIds().forEach((pid, i) => D.errors.find(x => x.id === pid).q = i + 1); }
      else { if (pin.length >= MAXQ) { toast(MAXQ + ' maximum : retire d\'abord une faute'); return; } er.q = pin.length + 1; }
      const y = scrollY; render(); scrollTo(0, y); saveQuick(); return; }
    if (a === 'ficon') { newIcon = b.dataset.i; document.querySelectorAll('#faultF .ipick button').forEach(x => x.classList.toggle('on', x === b)); return; }
    if (a === 'rcopy') { const txt = $('recapT').value; try { await navigator.clipboard.writeText(txt); toast('Récap copié ✓'); } catch (err) { $('recapT').select(); toast('Sélectionne le texte puis Copier'); } return; }
    if (a === 'rsms') { location.href = 'sms:' + id + '&body=' + encodeURIComponent($('recapT').value); return; }
    if (a === 'eicon') { editIcon = b.dataset.i; document.querySelectorAll('#faultE .ipick button').forEach(x => x.classList.toggle('on', x === b)); return; }
    if (a === 'iedit') { iconEdit = iconEdit === id ? null : id; editIcon = null; const y = scrollY; render(); scrollTo(0, y); return; }
    if (a === 'iset') { const er = D.errors.find(x => x.id === id); if (er) { if (b.dataset.i === 'auto') delete er.icon; else er.icon = b.dataset.i; await saveQuick(); } iconEdit = null; const y = scrollY; render(); scrollTo(0, y); return; }
    if (a === 'fdel') { const er = D.errors.find(x => x.id === id); if (!er || !er.c) return; if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Supprimer ?'; b.classList.add('danger'); return; }
      D.errors = D.errors.filter(x => x.id !== id); pinnedIds().forEach((pid, i) => D.errors.find(x => x.id === pid).q = i + 1); await saveQuick(); toast('Faute supprimée'); render(); return; }
    if (a === 'qauto') { D.errors.forEach(x => delete x.q); render(); saveQuick(); toast('Choix automatique rétabli'); return; }
    if (a === 'dtap') { draft.err[id] = (draft.err[id] || 0) + 1; draft.log.push(id); lastTap = id; saveDraft(); beep(); const y = scrollY; render(); scrollTo(0, y); setTimeout(() => { lastTap = null; }, 400); return; }
    if (a === 'dundo') { const k = draft.log.pop(); if (k && draft.err[k]) { draft.err[k]--; if (!draft.err[k]) delete draft.err[k]; } saveDraft(); toast('Dernière faute annulée'); const y = scrollY; render(); scrollTo(0, y); return; }
    if (a === 'dmore') { driveMore = !driveMore; render(); return; }
    if (a === 'dend' && st) { go('lecon-' + st.id); return; }
    if (a === 'tog' || a === 'inc' || a === 'dec') { const c = draft.err[id] || 0, n = a === 'inc' ? c + 1 : a === 'dec' ? Math.max(0, c - 1) : (c ? 0 : 1); if (n) draft.err[id] = n; else delete draft.err[id]; saveDraft(); const y = scrollY; render(); scrollTo(0, y); return; }
    if (a === 'savel' && st) { b.disabled = true; const row = await q(sb.from('lessons').insert({ student_id: st.id, date: draft.date || today(), errors: { ...draft.err }, note: draft.note.trim() }).select().single()); D.lessons.push(row); D.lessons.sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : 0); clearDraft(); toast('Leçon enregistrée'); go('recap-' + row.id); return; }
    if (a === 'dell' && st) { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Supprimer ?'; b.classList.add('danger'); return; } await q(sb.from('lessons').delete().eq('id', id)); D.lessons = D.lessons.filter(l => l.id !== id); toast('Leçon supprimée'); render(); return; }
    if (a === 'dels' && st) { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Toucher encore pour confirmer'; return; } await q(sb.from('students').delete().eq('id', st.id)); D.students = D.students.filter(s => s.id !== st.id); D.lessons = D.lessons.filter(l => l.student_id !== st.id); toast('Élève supprimé'); go('suivi'); return; }
  } catch (err) { b.disabled = false; fail(err); }
});
root.addEventListener('input', e => {
  if (e.target.id === 'q') { const v = e.target.value.toLowerCase(); document.querySelectorAll('#lst .stu').forEach(r => r.style.display = r.textContent.toLowerCase().includes(v) ? '' : 'none'); }
  if (e.target.id === 'ldate' && draft) { draft.date = e.target.value; saveDraft(); }
  if (e.target.id === 'lnote' && draft) { draft.note = e.target.value; saveDraft(); }
});
root.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'eCat') { const n = $('eNewCat'); n.hidden = t.value !== '__new'; if (!n.hidden) n.focus(); return; }
  if (t.id === 'fCat') { const n = $('fNewCat'); n.hidden = t.value !== '__new'; if (!n.hidden) n.focus(); return; }
  if (t.id === 'readyN') { D.ready = +t.value; try { await q(sb.from('settings').upsert({ user_id: USER.id, ready_n: D.ready, error_list: D.errors })); toast('Réglage enregistré'); } catch (err) { fail(err); } render(); return; }
  if (t.id === 'mfile') { const f = [...t.files]; t.value = ''; if (f.length) addMusic(f); return; }
  if (t.id === 'vfile') { const f = [...t.files]; t.value = ''; if (f.length) addData('video', f); return; }
  if (t.id === 'pfile') { const f = [...t.files]; t.value = ''; if (f.length) addData('photo', f); return; }
  const ms = t.dataset && t.dataset.msel, vs = t.dataset && t.dataset.vsel;
  if (ms && t.value) {
    if (ms === 'addto') { const L = D.lists.find(l => l.id === t.value); if (L && !L.item_ids.includes(t.dataset.id)) { L.item_ids.push(t.dataset.id); saveListItems(L); toast('Ajouté à « ' + L.name + ' »'); } M.menu = null; }
    if (ms === 'addtrack') { const L = D.lists.find(l => l.id === M.open); if (L && !L.item_ids.includes(t.value)) { L.item_ids.push(t.value); saveListItems(L); } }
    paintMusic(); return;
  }
  if (vs && t.value) {
    if (vs === 'addto') { const L = D.lists.find(l => l.id === t.value); if (L && !L.item_ids.includes(t.dataset.id)) { L.item_ids.push(t.dataset.id); saveListItems(L); toast('Ajoutée à « ' + lname(L) + ' »'); } V.menu = null; paintData(); }
    if (vs === 'addtrack') { const L = D.lists.find(l => l.id === V.open); if (L && !L.item_ids.includes(t.value)) { L.item_ids.push(t.value); saveListItems(L); } paintData(); }
    if (vs === 'palb' && V.view) { const A = D.lists.find(x => x.id === t.value), pid = V.view.ids[V.view.i]; if (A && !A.item_ids.includes(pid)) { A.item_ids.push(pid); saveListItems(A); toast('Ajoutée à « ' + lname(A) + ' »'); } V.pmenu = false; paintData(); pLoadFull(); }
  }
});
document.addEventListener('keydown', e => {
  if (location.hash === '#calc' && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
    const m = { '*': '×', 'x': '×', '/': '÷', '-': '−', '+': '+', 'Enter': '=', '=': '=', ',': '.', '.': '.', 'Escape': 'ac', 'Backspace': 'back', '%': 'pct' };
    const k = /^[0-9]$/.test(e.key) ? e.key : m[e.key]; if (k) { e.preventDefault(); key(k); }
  }
  if (V.view && location.hash === '#data') { if (e.key === 'ArrowRight') pStep(1); else if (e.key === 'ArrowLeft') pStep(-1); else if (e.key === 'Escape') { V.view = null; document.body.style.overflow = ''; paintData(); } }
});
window.addEventListener('hashchange', render);

/* ================= Mise à jour automatique ================= */
let BUSY = 0, updReady = false;
function safeToReload() {
  const h = location.hash.slice(1);
  return !BUSY && au.paused && vid.paused && !h.startsWith('conduite-') && !h.startsWith('lecon-') && !V.view && !document.querySelector('input:focus,textarea:focus');
}
async function checkUpdate() {
  if (!window.APP_VERSION) return;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); const v = (await r.json()).v;
    if (v && v !== window.APP_VERSION) {
      if (safeToReload()) { location.reload(); return; }
      if (!updReady) { updReady = true; const b = document.createElement('button'); b.id = 'updBar'; b.type = 'button'; b.textContent = '✨ Nouvelle version disponible : toucher pour mettre à jour'; b.onclick = () => location.reload(); document.body.appendChild(b); }
    }
  } catch (e) {}
}
setInterval(checkUpdate, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
window.addEventListener('hashchange', () => { if (updReady && safeToReload()) location.reload(); });

/* ================= Démarrage ================= */
async function onSession(session) {
  const u = session ? session.user : null;
  if (u && USER && u.id === USER.id) return;
  USER = u; D.loaded = false; lockData();
  if (USER) { render(); try { await loadAll(); } catch (e) { fail(e, 'Chargement impossible'); } }
  render();
}
if (sb) { sb.auth.getSession().then(({ data }) => onSession(data.session)); sb.auth.onAuthStateChange((_ev, s) => onSession(s)); }
else render();
})();

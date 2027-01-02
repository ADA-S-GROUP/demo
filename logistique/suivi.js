// Le suivi du stock, jour par jour : trois mois en arrière, trois mois en avant, pour chaque entrepôt et chaque référence.
// Tout est inventé et calculé ici, à partir de la journée du 8 juin (journee.js). Aucun code d'affichage.
import { demande, entrepots, produits, speciales, stockDuMatin, tirage } from './journee.js';

// ---------- Le calendrier : le jour 0 est le mardi 8 juin 2027 ----------
const JOUR0 = Date.UTC(2027, 5, 8), UN_JOUR = 864e5;
export const HORIZON = 91;
export const date = (i) => new Date(JOUR0 + i * UN_JOUR);
export const iso = (i) => date(i).toISOString().slice(0, 10);
export const indice = (texte) => Math.round((Date.parse(texte) - JOUR0) / UN_JOUR);
const ecrire = (o) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...o });
const courtes = ecrire({ day: 'numeric', month: 'short' }), simples = ecrire({ day: 'numeric', month: 'long' }), longues = ecrire({ weekday: 'long', day: 'numeric', month: 'long' });
export const jourCourt = (i) => courtes.format(date(i));
export const jourSimple = (i) => simples.format(date(i));
export const jourLong = (i) => longues.format(date(i));
export const ouvre = (i) => date(i).getUTCDay() % 6 !== 0;
export const semaine = (i) => Math.floor((i + 155) / 7) + 1;
export const lundi = (s) => (s - 23) * 7 - 1;
const jourDeSemaine = (i) => date(i).getUTCDay();

// ---------- Les références suivies ----------
const france = ['blonde12', 'footppd', 'zero12', 'ambree6', 'brune6', 'triple6', 'blondefut', 'triplefut'];
const nord = ['blondecaisse', 'brunecaisse', 'zerocaisse', 'triple6', 'blondefut', 'triplefut'];
export const gamme = (e) => (!entrepots.find((x) => x.id === e).consigne ? france : e === 'bruxelles' ? [...nord, 'zero12'] : nord);
export const references = [...new Set([...france, ...nord])];
// Ce qui se vend peu n'est pas dans les commandes du jour : ventes par jour, stock de ce matin.
const petites = {
  'paris|footppd': [6, 31], 'lyon|footppd': [5, 3], 'bordeaux|footppd': [5, 41],
  'paris|triplefut': [2, 11], 'lyon|triplefut': [3, 16], 'bordeaux|triplefut': [3, 0], 'bruxelles|triplefut': [5, 27], 'amsterdam|triplefut': [4, 19], 'bruxelles|zero12': [4, 21],
};
const SECURITE = 3, MAXI = 9; // en jours de ventes
const matin = stockDuMatin();
const arrivages = { 'lyon|triple6': 2.2, 'amsterdam|brunecaisse': 2.4 }; // le camion de ce matin, avant le départ des commandes

// ---------- La prévision, publiée chaque lundi ----------
export const versions = [23, 22, 21, 20, 19];
// Ce qui fait bouger une prévision d'un coup : la semaine touchée, l'effet, et la semaine où l'équipe l'apprend.
const evenements = {
  'paris|zero12': [[24, 1.45, 23]], 'lyon|ambree6': [[26, 1.35, 21]], 'bordeaux|blonde12': [[25, 1.3, 22]], 'bordeaux|footppd': [[25, 1.5, 21]],
  'bruxelles|zerocaisse': [[24, 1.25, 22]], 'amsterdam|blondecaisse': [[24, 0.7, 23]], 'paris|blondefut': [[27, 1.3, 22]],
};
// Le temps qu'il faut à chaque métier pour réagir, en jours. Une hypothèse, à mesurer chez chacun.
export const delais = [['matieres', 21], ['production', 10], ['deploiement', 3], ['transport', 2]];
export const FINALE = 28; // après cette semaine, l'édition football ne se vend plus
const hache = (t) => tirage([...t].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 11))();
export const saison = (s) => 0.84 + 0.2 * Math.exp(-(((s - 27) / 7) ** 2));
const vivante = (p, s) => p !== 'footppd' || (s >= 17 && s <= FINALE);

function parJour(e, p) {
  const petite = petites[`${e}|${p}`];
  if (petite) return petite[0];
  return demande(e, p, speciales.map((x) => x.cas)) || 0;
}
// Ce qui se vendra, par semaine : la meilleure connaissance d'aujourd'hui, donc la version 23.
function ventes(e, p, s) {
  if (!vivante(p, s)) return 0;
  const cle = `${e}|${p}`, effet = (evenements[cle] ?? []).filter(([x]) => x === s).reduce((n, [, k]) => n * k, 1);
  return parJour(e, p) * 5 * (saison(s) / saison(23)) * effet;
}
// Ce qu'annonçait une version plus ancienne : elle ignore ce qu'on a appris depuis.
export function prevision(e, p, s, v) {
  const cle = `${e}|${p}`, vue = Math.min(v, s);
  let n = ventes(e, p, s);
  for (const [x, k, su] of evenements[cle] ?? []) if (x === s && vue < su) n /= k;
  for (let k = vue + 1; k <= Math.min(s, 23); k++) n *= 1 + (hache(`${cle}|${k}|${s}`) - 0.5) * 0.06;
  // À Paris, le zéro se vend mieux que prévu depuis trois semaines : le stock a fondu.
  if (cle === 'paris|zero12' && s >= 20 && s <= 23) n *= 0.86;
  return n;
}

// ---------- Ce que les décisions du jour changent ----------
// transfert : [jour, palettes], positif quand ça entre. sorties : remplace la commande d'un jour. avance : la production change de jour.
const effets = {
  girouette: [
    { 'lyon|footppd': { transferts: [[1, 9]] }, 'paris|footppd': { transferts: [[0, -9]] } },
    { 'lyon|footppd': { sorties: { 1: 3 } } },
    { 'lyon|footppd': { sorties: { 1: 0, 7: 12 } } },
  ],
  tirelire: [
    { 'paris|zero12': { report: [0, 1, 6] } },
    { 'paris|zero12': { report: [0, 1, 6], transferts: [[1, 6]] }, 'bruxelles|zero12': { transferts: [[0, -6]] } },
    { 'paris|zero12': { report: [0, null, 6] } },
  ],
  pamplune: [
    { 'bordeaux|triplefut': { avance: [2, 1] } },
    { 'bordeaux|triplefut': { transferts: [[2, 8]] }, 'paris|triplefut': { transferts: [[1, -8]] } },
    { 'bordeaux|triplefut': { sorties: { 2: 0, 3: 8 } } },
  ],
};
// Les camions prévus et jamais arrivés, et les prochains, pour les deux commandes dont l'histoire est connue.
const absents = { 'lyon|footppd': [-4, 24], 'bordeaux|triplefut': [-1, 12] };
const attendus = { 'lyon|footppd': { 6: 42 }, 'bordeaux|triplefut': { 2: 12, 3: 12, 8: 15 } };
const CARNET = { 3: 0.8, 6: 0.55, 7: 0.35, 8: 0.2, 9: 0.1 }; // part des ventes déjà commandée, au-delà de trois jours

// Les transferts passés : ce qui arrive dans un entrepôt est parti d'un autre, le même jour.
function transfertPasse(e, p, i) {
  const qui = entrepots.filter((x) => gamme(x.id).includes(p) && parJour(x.id, p) >= 40);
  if (!ouvre(i) || i >= -3 || qui.length < 2 || hache(`${p}|t${i}`) >= 0.08) return 0;
  const de = Math.floor(hache(`${p}|d${i}`) * qui.length), q = 12 + Math.floor(hache(`${p}|q${i}`) * 40);
  return qui[de].id === e ? -q : qui[(de + 1) % qui.length].id === e ? q : 0;
}

function calculer(e, p, decisions) {
  const cle = `${e}|${p}`, base = parJour(e, p), speciale = speciales.find((x) => x.entrepot === e && x.produit === p), petite = petites[cle];
  const agit = Object.entries(decisions).map(([c, o]) => effets[c]?.[o]?.[cle]).filter(Boolean);
  const s0 = petite ? petite[1] : matin[e][p] + (p === 'blonde12' ? matin[e].foot12 : 0);
  const grosse = base >= 40, jourFixe = e === 'lyon' || e === 'bruxelles' ? 5 : 1;
  const livre = (i) => ouvre(i) && (grosse || jourDeSemaine(i) === jourFixe);
  const cible = 5.4 + hache(cle) * 1.4, usure = cle === 'paris|zero12' ? 21 : 10;
  const securite = Math.round(base * SECURITE), maxi = Math.round(base * MAXI);
  const n = HORIZON * 2 + 1, j = Array.from({ length: n }, (_, k) => ({ i: k - HORIZON, stock: 0, production: 0, transfert: 0, absente: 0, commandes: 0, sorties: 0, prevision: 0, manque: 0 }));
  const au = (i) => j[i + HORIZON];
  for (const x of j) { x.prevision = ouvre(x.i) ? prevision(e, p, semaine(x.i), 23) / 5 : 0; x.ventes = ouvre(x.i) ? ventes(e, p, semaine(x.i)) / 5 : 0; }

  // Le passé : on part du stock de ce matin et on remonte. L'arrivée d'un jour sert les commandes du lendemain.
  let suivant = s0;
  for (let i = -1; i >= -HORIZON; i--) {
    const x = au(i), reste = vivante(p, semaine(i));
    x.commandes = x.sorties = Math.round(x.ventes * (0.88 + hache(`${cle}|c${i}`) * 0.24));
    x.transfert = transfertPasse(e, p, i);
    if (!reste) { suivant = 0; x.stock = 0; continue; }
    const niveau = base * (grosse ? cible + Math.sin(i / 9 + hache(cle) * 6) * 0.9 + (hache(`${cle}|n${i}`) - 0.5) * 0.5 : 3.3);
    const vise = i > -usure && grosse ? s0 + ((niveau - s0) * -i) / usure : niveau;
    const premier = p === 'footppd' && i === lundi(17);
    if (premier) x.production = suivant + x.sorties; else if (livre(i)) x.production = Math.max(0, Math.round(suivant + x.sorties - x.transfert - vise));
    x.stock = suivant = Math.max(0, suivant + x.sorties - x.production - x.transfert);
  }
  if (absents[cle]) au(absents[cle][0]).absente = absents[cle][1];

  // Le futur : les commandes connues, puis la prévision. Les dix premiers jours de production sont figés sur la prévision de la semaine dernière.
  let stock = s0, plan = s0;
  for (let i = 0; i <= HORIZON; i++) {
    const x = au(i);
    if (i === 0) x.commandes = petite ? 0 : demande(e, p);
    else if (speciale && i < 3) x.commandes = speciale.cas === 'tirelire' ? Math.round(x.ventes) : 0;
    else x.commandes = Math.round(x.ventes * (i < 3 ? 0.96 + hache(`${cle}|c${i}`) * 0.08 : CARNET[i] ?? 0));
    if (speciale?.cas === 'girouette' && i === 1) x.commandes = speciale.palettes;
    if (speciale?.cas === 'pamplune' && i === 2) x.commandes = speciale.palettes;
    for (const a of agit) {
      if (a.sorties && i in a.sorties) x.commandes = a.sorties[i];
      if (a.report?.[0] === i) x.commandes -= a.report[2];
      if (a.report?.[1] === i) x.commandes += a.report[2];
      for (const [quand, q] of a.transferts ?? []) if (quand === i) x.transfert += q;
    }
    x.sorties = i < 3 ? x.commandes : Math.max(x.commandes, Math.round(x.prevision));
    x.stock = stock;

    const tot = i === 0 && arrivages[cle] ? Math.round(base * arrivages[cle]) : 0; // arrive avant le départ des commandes
    const fige = i <= 10, prevu = ouvre(i) ? (fige ? prevision(e, p, semaine(i), 22) / 5 : x.prevision) : 0, vu = fige ? plan : stock;
    const niveau = base * (grosse ? cible : 3.4) * (vivante(p, semaine(i + 2)) ? 1 : 0);
    const hebdo = grosse ? 0 : prevision(e, p, semaine(i + 4), fige ? 22 : 23);
    let arrive = tot;
    if (attendus[cle] && i < 9) arrive = attendus[cle][i] ?? 0;
    else if (livre(i) && vivante(p, semaine(i + 3)) && !tot) arrive = Math.max(0, Math.round(grosse ? prevu + (niveau - vu) / (fige ? 14 : 5) : niveau + hebdo - (vu - prevu)));
    // L'édition football est une opération : on ne livre que ce qui se vendra d'ici la finale.
    if (p === 'footppd' && arrive) arrive = Math.min(arrive, Math.max(0, Math.round(j.filter((d) => d.i >= i && semaine(d.i) <= FINALE).reduce((t, d) => t + d.prevision, 0)) - vu));
    for (const a of agit) if (a.avance) { if (i === a.avance[0]) arrive = 0; if (i === a.avance[1]) arrive = attendus[cle][a.avance[0]]; }
    x.production = arrive;
    const utile = stock + tot + x.transfert; // un transfert roule la nuit et arrive avant le départ
    x.manque = Math.max(0, x.sorties - utile);
    stock = Math.max(0, utile - x.sorties) + arrive - tot;
    plan = Math.max(0, plan + tot - prevu) + arrive - tot;
  }
  return { jours: j, securite, maxi, base };
}

const garde = new Map();
// e : un entrepôt, ou « tous ».
export function suivi(e, p, decisions = {}) {
  const cle = `${e}|${p}|${JSON.stringify(decisions)}`;
  if (garde.has(cle)) return garde.get(cle);
  const r = e !== 'tous' ? calculer(e, p, decisions) : entrepots.filter((x) => gamme(x.id).includes(p)).map((x) => suivi(x.id, p, decisions)).reduce((a, b) => ({
    jours: a.jours.map((x, k) => Object.fromEntries(Object.keys(x).map((c) => [c, c === 'i' ? x.i : x[c] + b.jours[k][c]]))),
    securite: a.securite + b.securite, maxi: a.maxi + b.maxi, base: a.base + b.base,
  }));
  garde.set(cle, r);
  return r;
}
export const prevoir = (e, p, s, v) => (e === 'tous' ? entrepots.filter((x) => gamme(x.id).includes(p)).reduce((n, x) => n + prevision(x.id, p, s, v), 0) : prevision(e, p, s, v));

// Combien de jours de ventes il reste ce matin, et si c'est trop peu ou trop.
export function couverture(e, p) {
  const x = suivi(e, p), n = x.jours[HORIZON].stock / x.base;
  return { jours: n, etat: n < SECURITE ? 'bas' : n > MAXI ? 'haut' : 'bon' };
}
export const fourchette = [SECURITE, MAXI];

// La semaine à venir où la prévision a le plus bougé entre deux versions, et depuis quand l'équipe le sait.
export function mouvement(e, p, v) {
  let pire = null;
  for (let s = 24; s <= 30; s++) {
    const avant = prevoir(e, p, s, v), apres = prevoir(e, p, s, 23);
    if (avant && (!pire || Math.abs(apres / avant - 1) > Math.abs(pire.ecart))) pire = { s, avant: Math.round(avant), apres: Math.round(apres), ecart: apres / avant - 1 };
  }
  if (!pire) return null;
  let saut = 0, su = 23;
  for (let k = v + 1; k <= 23; k++) { const d = Math.abs(prevoir(e, p, pire.s, k) - prevoir(e, p, pire.s, k - 1)); if (d > saut) { saut = d; su = k; } }
  return { ...pire, su, jours: lundi(pire.s) - lundi(su) };
}

// Ce que dit le graphique, en faits : le stock de ce matin, le premier manque, le premier passage sous la sécurité, et ce qui reste après la finale.
export function constat(e, p, decisions = {}) {
  const x = suivi(e, p, decisions), futur = x.jours.slice(HORIZON);
  const manque = futur.find((d) => d.manque > 0), bas = futur.find((d) => ouvre(d.i) && d.stock < x.securite);
  // Remonté pour de bon : ce jour-là et les deux suivants.
  const ouvres = futur.filter((d) => ouvre(d.i)), remonte = bas && ouvres.find((d, k) => d.i > bas.i && ouvres.slice(k, k + 3).every((q) => q.stock >= x.securite));
  return { stock: futur[0].stock, securite: x.securite, maxi: x.maxi, manque, bas, remonte };
}
export { produits };

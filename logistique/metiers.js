// Les chiffres que chaque métier vérifie : la justesse de la prévision, les livraisons de matières, les lignes, les quais, les transporteurs.
// Données inventées, calculées ici. Aucun code d'affichage.
import { commandes, entrepots, LIMITE_QUAI, tirage } from './journee.js';
import { ouvre } from './suivi.js';
import { vues } from './pilotage.js';

const hache = (t) => tirage([...t].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 5))();
const somme = (l) => l.reduce((a, b) => a + b, 0);
export const SEMAINES = Array.from({ length: 12 }, (_, i) => 11 + i);

// ---------- La prévision : ce qu'on avait dit, ce qu'on a vendu, en milliers d'hectolitres ----------
const gamme = [
  ['blonde', 'Blonde', 62, 0.01], ['brune', 'Brune', 11, 0.08], ['ambree', 'Ambrée', 17, 0.02], ['triple', 'Triple', 13, 0.11], ['zero', 'Zéro', 21, -0.13], ['football', 'Édition football', 12, -0.19],
];
export const ventes = gamme.map(([id, nom, base, biais]) => {
  const vendu = SEMAINES.map((s) => (id === 'football' && s < 17 ? 0 : Math.round(base * (0.88 + (s - 11) * 0.01 + (hache(`${id}${s}`) - 0.5) * 0.08) * 10) / 10));
  // Plus la prévision est faite tôt, plus elle se trompe, et toujours dans le même sens.
  const vu = (part, avance) => vendu.map((v, k) => Math.round(v * (1 + biais * part + (hache(`${id}${avance}${k}`) - 0.5) * 0.1 * part) * 10) / 10);
  return { id, nom, vendu, prevu: { 1: vu(0.35, 1), 4: vu(1, 4) } };
});
const total = (f) => SEMAINES.map((_, k) => Math.round(somme(ventes.map((b) => f(b)[k])) * 10) / 10);
export const toutes = { id: 'toutes', nom: 'Toutes les bières', vendu: total((b) => b.vendu), prevu: { 1: total((b) => b.prevu[1]), 4: total((b) => b.prevu[4]) } };
// Positif : on a vendu plus que prévu.
export const ecartDePrevision = (b, avance) => somme(b.vendu) / somme(b.prevu[avance]) - 1;

// ---------- Les matières : 10 jours ouvrés passés, 20 à venir ----------
// conso : ce que la production utilise par jour. arrivees : les livraisons à venir, en jours de production. Les dates sont en jours à partir du 8 juin.
const livraisons = {
  Malt: { unite: 'tonnes', conso: 480, arrivees: { 2: 5, 9: 5, 16: 5, 23: 5 }, promise: 2 },
  Houblon: { unite: 'kilos', conso: 2900, arrivees: { 13: 20 }, promise: 13 },
  Levure: { unite: 'hectolitres', conso: 60, arrivees: { 1: 3, 6: 3, 9: 3, 14: 3, 17: 3, 22: 3, 27: 3 }, promise: 1 },
  'Canettes blonde': { unite: 'milliers', conso: 1800, arrivees: { 0: 2, 2: 2, 6: 2, 8: 2, 10: 2, 14: 2, 16: 2, 20: 2, 22: 2, 24: 2 }, promise: 0 },
  'Canettes football': { unite: 'milliers', conso: 600, arrivees: { 2: 5, 13: 5 }, promise: -5, jours: [3, 9, 10, 16, 17, 23, 24] },
  Cartons: { unite: 'milliers', conso: 400, arrivees: { 6: 5, 13: 5, 20: 5, 27: 5 }, promise: 6 },
  'Caisses vides rendues': { unite: 'milliers', conso: 40, arrivees: { 1: 2, 3: 2, 7: 2, 9: 2, 13: 2, 15: 2, 17: 2, 21: 2, 23: 2 }, promise: 1 },
};
export const matieres = vues.matieres.stocks.map(([nom, tient]) => {
  const m = livraisons[nom], prochaine = Number(Object.keys(m.arrivees)[0]), lot = m.arrivees[prochaine] * m.conso, jours = [];
  const use = (i) => (ouvre(i) && (!m.jours || i < 0 ? !m.jours || i === -5 || i === -12 : m.jours.includes(i)) ? m.conso : 0);
  let stock = tient * m.conso;
  for (let i = -1; i >= -14; i--) { // on remonte : une livraison passée fait baisser le stock d'avant
    const conso = use(i), venue = !m.jours && ouvre(i) && stock + conso > (tient + (prochaine < 3 ? 1.5 : 4)) * m.conso ? Math.min(lot, stock + conso - 5 * m.conso) : m.jours && i === -13 ? 2 * m.conso : 0;
    stock = stock + conso - venue;
    jours.unshift({ i, stock, conso, venue });
  }
  stock = tient * m.conso;
  for (let i = 0; i <= 27; i++) {
    const conso = use(i), venue = (m.arrivees[i] ?? 0) * m.conso;
    jours.push({ i, stock, conso, venue });
    stock = Math.max(0, stock - conso) + venue;
  }
  return { nom, unite: m.unite, conso: m.conso, tient, seuil: vues.matieres.seuil * m.conso, prochaine, lot, promise: m.promise, retard: prochaine - m.promise, jours: jours.filter((d) => ouvre(d.i)) };
});

// ---------- Les lignes de production, en palettes par jour ----------
export const joursDeLigne = Array.from({ length: 18 }, (_, k) => k - 14).filter(ouvre);
export const lignes = [
  { id: 'canettes1', nom: 'Canettes 1', site: 'Strasbourg', plan: 900, tient: 0.97, changements: 4, arrets: 9, note: 'Jeudi 3 juin, il manquait des canettes : 400 palettes sur 900.' },
  { id: 'canettes2', nom: 'Canettes 2', site: 'Strasbourg', plan: 800, tient: 0.97, changements: 2, arrets: 2, note: 'Elle tient son plan.' },
  { id: 'bouteilles1', nom: 'Bouteilles', site: 'Bruges', plan: 1050, tient: 0.93, changements: 3, arrets: 4, note: 'Une ligne régulière, un peu sous son plan chaque jour.' },
  { id: 'futs1', nom: 'Fûts', site: 'Bruges', plan: 480, tient: 0.99, changements: 1, arrets: 1, note: 'Elle tient son plan.' },
  { id: 'bouteilles2', nom: 'Bouteilles', site: 'Rotterdam', plan: 1050, tient: 0.88, changements: 7, arrets: 11, note: 'Sept changements de format dans la semaine : c’est là que le temps part.' },
  { id: 'futs2', nom: 'Fûts', site: 'Rotterdam', plan: 620, tient: 0.96, changements: 2, arrets: 2, note: 'Elle tient son plan.' },
].map((l) => {
  const jours = joursDeLigne.map((i) => ({ i, plan: l.plan, sorti: i >= 0 ? null : l.id === 'canettes1' && i === -5 ? 400 : l.id === 'canettes1' && i === -1 ? 880 : Math.min(l.plan, Math.round((l.plan * (l.tient + (hache(l.id + i) - 0.5) * 0.07)) / 10) * 10) }));
  const derniere = jours.filter((d) => d.i >= -8 && d.i <= -4); // la semaine du 31 mai
  return { ...l, jours, semaine: { plan: somme(derniere.map((d) => d.plan)), sorti: somme(derniere.map((d) => d.sorti)) } };
});

// ---------- Les quais : 3 quais, une heure par camion ----------
export const QUAIS = 3;
export const heuresDeQuai = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const rythmes = { amsterdam: [3, 3, 3, 4, 3, 3, 2, 3, 3, 3], bruxelles: [2, 3, 4, 4, 3, 3, 2, 3, 3, 3], paris: [3, 4, 4, 3, 3, 2, 2, 3, 3, 3], lyon: [3, 3, 3, 3, 3, 3, 2, 3, 3, 4], bordeaux: [2, 3, 3, 5, 5, 3, 2, 3, 2, 2] };
export const quais = entrepots.map((e) => {
  const siens = commandes.filter((c) => c.entrepot === e.id), cases = rythmes[e.id].flatMap((n, k) => Array(n).fill(heuresDeQuai[k]));
  const camions = siens.map((c, k) => ({ client: c.client, cas: c.cas, palettes: somme(c.lignes.map((l) => l.palettes)), heure: k < LIMITE_QUAI ? cases[k] : null }));
  return { id: e.id, nom: e.nom, camions, parHeure: heuresDeQuai.map((h) => camions.filter((c) => c.heure === h).length), reportes: camions.filter((c) => c.heure === null).length };
});

// ---------- Les transporteurs ----------
const SUR_12 = [92, 90, 91, 86, 84, 80, 77, 74, 71, 68, 64, 61]; // trajets refusés par le premier transporteur, sur 750 par semaine
export const transporteurs = [['A', 42, 1, 98], ['B', 34, 2, 97], ['C', 28, 1, 96], ['D', 22, 4, 88], ['E', 14, 3, 91], ['F', 10, 1, 95]].map(([l, proposes, refuses, aLheure]) => ({ id: l, nom: `Transporteur ${l}`, proposes, refuses, aLheure }));
export const refus = (id) => SUR_12.map((n, k) => {
  const t = transporteurs.find((x) => x.id === id), part = t ? t.refuses / somme(transporteurs.map((x) => x.refuses)) : 1;
  const tous = Math.round(n * part * (t ? 0.9 + hache(id + k) * 0.2 : 1)), jour = Math.round(tous * (0.36 - k * 0.01));
  return { semaine: SEMAINES[k], suivant: tous - jour, jour };
});

// ---------- L'outil aussi se corrige ----------
// Chaque semaine, la part des propositions gardées telles quelles. Le reste, quelqu'un l'a changé, et a dit pourquoi.
export const justesse = [71, 74, 75, 78, 80, 82, 83, 86, 87, 89, 90, 92];
export const ecarts = [
  { s: 22, vu: 'Le quai de Lyon ferme à 16 h le vendredi', fait: 'Ajouté à « 30 camions par jour et par entrepôt »' },
  { s: 20, vu: 'Une centrale refuse les palettes mélangées', fait: 'Ajouté à « Mélanger pour remplir »' },
  { s: 18, vu: 'L’outil proposait un trajet sans contrat', fait: 'Ajouté à « Le contrat avant le prix du jour »' },
  { s: 15, vu: 'Le stock bloqué par la qualité comptait comme du stock', fait: 'Retiré du calcul' },
];
export const raisons = ['Le stock réel est différent', 'Un client m’a prévenu d’une commande', 'La règle ne va pas ici'];

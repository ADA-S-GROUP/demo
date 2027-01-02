// Le poste de travail de chaque métier : ce qui entre, le plan à relire, ce qui sort, et l'ancien fichier qu'il remplace.
// Un plan a toujours les mêmes colonnes, avant et maintenant : ce que l'outil propose, et ce que la personne retient.
// Données inventées, tirées des mêmes chiffres que les autres écrans. Aucun code d'affichage.
import { charger, clients, commandes, entrepots, familles, LIMITE_QUAI, produits as noms, speciales, TOUTES, trajets, besoins, transport } from './journee.js';
import { couverture, fourchette, gamme, iso, jourCourt, ouvre, prevision, suivi } from './suivi.js';
import { heuresDeQuai, lignes as lignesDeProduction, matieres, QUAIS, quais, transporteurs } from './metiers.js';
import { commandes as choixCanettes, LIMITE as LIMITE_CANETTES, retard as retardCanettes } from './operation.js';
import { cas } from './pilotage.js';
import { brasserie } from './brasserie.js';

const somme = (l) => l.reduce((a, b) => a + b, 0);
const un = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const joursDe = (n) => `${dec(n)} jour${n >= 2 ? 's' : ''}`;
const dec = (n) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const site = Object.fromEntries([...brasserie.brasseries, ...brasserie.entrepots].map((s) => [s.id, s.nom]));

// ---------- Les articles ----------
// code : celui du logiciel de gestion, inventé. famille : ce qui compte pour remplir un camion.
export const articles = {
  blonde12: { code: 'HB1012', famille: 'canettes' }, zero12: { code: 'HB5012', famille: 'canettes' }, foot12: { code: 'HB6012', famille: 'canettes' },
  blondeppd: { code: 'HB1090', famille: 'presentoirs', nom: 'Blonde, présentoir' }, footppd: { code: 'HB6090', famille: 'presentoirs' },
  ambree6: { code: 'HB3006', famille: 'bouteilles' }, brune6: { code: 'HB2006', famille: 'bouteilles' }, triple6: { code: 'HB4006', famille: 'bouteilles' },
  blondefut: { code: 'HB1030', famille: 'futs' }, triplefut: { code: 'HB4030', famille: 'futs' },
  blondecaisse: { code: 'HB1024', famille: 'bouteilles' }, brunecaisse: { code: 'HB2024', famille: 'bouteilles' }, zerocaisse: { code: 'HB5024', famille: 'bouteilles' },
};
export const nomArticle = (p) => articles[p].nom ?? noms[p];
const consigne = (e) => entrepots.find((x) => x.id === e).consigne;

// ---------- Le déploiement : ce qui part demain ----------
// Ce que chaque brasserie fabrique, par famille de palettes.
const fabrique = {
  strasbourg: { canettes: () => ['blonde12', 'zero12'], presentoirs: () => ['blondeppd'] },
  bruges: { bouteilles: (e) => (consigne(e) ? ['brunecaisse', 'triple6'] : ['brune6', 'triple6']), futs: (e) => (e === 'bordeaux' ? ['blondefut'] : ['blondefut', 'triplefut']) },
  rotterdam: { bouteilles: (e) => (consigne(e) ? ['blondecaisse', 'zerocaisse'] : ['ambree6']), futs: () => ['blondefut'] },
};
const vendu = (e, p) => (gamme(e).includes(p) ? suivi(e, p).base : 20);
// Partage une quantité entre plusieurs articles, en palettes entières, sans rien perdre.
function partager(total, poids) {
  const t = somme(poids), parts = poids.map((x) => Math.floor((total * x) / t));
  for (let k = 0, r = total - somme(parts); r > 0; r--, k = (k + 1) % parts.length) parts[k]++;
  return parts;
}
// Ce que les décisions de l'allocation ajoutent ou changent dans les envois. C'est le même plan : personne ne ressaisit.
const navettes = {
  girouette: [{ de: 'paris', vers: 'lyon', p: 'footppd', q: 9 }], tirelire: [null, { de: 'bruxelles', vers: 'paris', p: 'zero12', q: 6 }], pamplune: [null, { de: 'paris', vers: 'bordeaux', p: 'triplefut', q: 8 }],
};
const clientDe = Object.fromEntries(cas.map((c) => [c.id, c.client]));
export function envois(etat = {}) {
  const d = etat.decisions ?? {};
  const l = trajets.flatMap(({ de, vers }) => Object.entries(besoins[de][vers]).flatMap(([f, total]) => {
    const ps = fabrique[de][f](vers), parts = partager(total, ps.map((p) => vendu(vers, p)));
    return ps.map((p, k) => ({ de, vers, p, f, propose: parts[k] }));
  }));
  // « Avancer le camion de Bruges à demain » : 12 palettes de triple montent à bord, 12 de blonde attendent vendredi.
  if (d.pamplune === 0) {
    const b = l.find((x) => x.de === 'bruges' && x.vers === 'bordeaux' && x.p === 'blondefut');
    b.propose -= 12; b.alerte = '12 palettes passent à vendredi, pour laisser la place à la triple'; b.venu = true;
    l.splice(l.indexOf(b) + 1, 0, { de: 'bruges', vers: 'bordeaux', p: 'triplefut', f: 'futs', propose: 12, alerte: `Vient de l’allocation : ${clientDe.pamplune} les attend jeudi`, venu: true });
  }
  for (const [c, options] of Object.entries(navettes)) { const n = options[d[c]]; if (n) l.push({ de: n.de, vers: n.vers, p: n.p, f: articles[n.p].famille, propose: n.q, navette: true, venu: true, alerte: `Vient de l’allocation : pour ${clientDe[c]}` }); }
  return l.map((x) => {
    const c = !x.navette && gamme(x.vers).includes(x.p) ? couverture(x.vers, x.p) : null;
    const alerte = x.alerte ?? (c?.etat === 'bas' ? `${joursDe(c.jours)} de stock là-bas, sous la sécurité : à faire partir en premier` : c?.etat === 'haut' ? `${joursDe(c.jours)} de stock là-bas, au-dessus du maxi : vous pouvez réduire` : '');
    return { ...x, id: `${x.de}|${x.vers}|${x.p}`, jours: c?.jours ?? null, sens: c?.etat === 'bas' ? 1 : c?.etat === 'haut' ? -1 : 0, alerte };
  });
}
const retenu = (etat, poste, x) => etat.plans?.[poste]?.retenu?.[x.id] ?? x.propose;
// Les camions d'un trajet, refaits avec les quantités retenues : pour chacun, ses articles.
export function camionsDe(etat, de, vers, tous = envois(etat)) {
  const siens = tous.filter((x) => x.de === de && x.vers === vers && !x.navette).map((x) => ({ ...x, q: retenu(etat, 'deploiement', x) })), besoin = {};
  for (const x of siens) besoin[x.f] = (besoin[x.f] ?? 0) + x.q;
  const reste = siens.map((x) => ({ p: x.p, f: x.f, q: x.q }));
  return charger(de, vers, etat.regles ?? TOUTES, besoin).map((c, n) => ({
    ...c, id: `${de.slice(0, 3)}-${vers.slice(0, 3)}-${n + 1}`, de, vers,
    lignes: Object.entries(c.contenu).flatMap(([f, q]) => {
      const pris = [];
      for (const r of reste) if (r.f === f && q > 0 && r.q > 0) { const k = Math.min(q, r.q); r.q -= k; q -= k; pris.push({ p: r.p, q: k }); }
      return pris;
    }),
  }));
}
const tonnes = (p, q) => Math.round(q * familles[articles[p].famille].kilos / 100) / 10;
// Combien de palettes retirer pour qu'un trajet demande un camion de moins. Rien si c'est plus de dix.
export function unDeMoins(etat, de, vers) {
  const tous = envois(etat), n = camionsDe(etat, de, vers, tous).length, f = Object.keys(besoins[de][vers])[0], b = {};
  for (const x of tous) if (x.de === de && x.vers === vers && !x.navette) b[x.f] = (b[x.f] ?? 0) + retenu(etat, 'deploiement', x);
  for (let k = 1; k <= 10 && b[f] >= k; k++) if (charger(de, vers, etat.regles ?? TOUTES, { ...b, [f]: b[f] - k }).length < n) return { k, f };
  return null;
}

// Les camions qu'on évite en retirant quelques palettes, sans toucher à un article qui manque là-bas.
export function conseils(etat, de) {
  const tous = envois(etat);
  return Object.keys(besoins[de] ?? {}).flatMap((vers) => {
    const m = unDeMoins(etat, de, vers), x = m && tous.filter((y) => y.de === de && y.vers === vers && y.f === m.f && !y.navette && y.sens <= 0 && retenu(etat, 'deploiement', y) >= m.k).sort((a, b) => a.sens - b.sens || b.propose - a.propose)[0];
    return x ? [{ id: x.id, k: m.k, vers, p: x.p, devient: retenu(etat, 'deploiement', x) - m.k }] : [];
  });
}

// ---------- L'entrepôt : les heures de quai de demain ----------
// Les camions repoussés d'aujourd'hui passent en premier. Les autres demandent leur heure habituelle : tout le monde veut le matin.
export const demainAuQuai = Object.fromEntries(quais.map((q) => {
  const repousses = q.camions.filter((c) => c.heure === null), autres = q.camions.filter((c) => c.heure !== null && !c.cas), n = Math.min(LIMITE_QUAI, q.camions.length);
  const demandes = q.parHeure.flatMap((k, i) => Array(k).fill(heuresDeQuai[i])), places = Object.fromEntries(heuresDeQuai.map((h) => [h, 0]));
  const l = Array.from({ length: n }, (_, k) => { const r = repousses[k], c = r ?? autres[(k * 7) % autres.length]; return { id: `${q.id}-d${k + 1}`, client: c.client, palettes: c.palettes, demande: r ? 6 : demandes[k % demandes.length], repousse: Boolean(r) }; })
    .sort((a, b) => b.repousse - a.repousse || a.demande - b.demande);
  // L'outil garde l'heure demandée quand il reste un quai. Sinon, la plus proche.
  for (const x of l) { const libres = heuresDeQuai.filter((h) => places[h] < QUAIS).sort((a, b) => Math.abs(a - x.demande) - Math.abs(b - x.demande) || b - a); x.propose = libres[0]; places[x.propose]++; }
  return [q.id, l.sort((a, b) => a.demande - b.demande)];
}));

// ---------- Le transport : les douze trajets refusés ----------
const refusants = transporteurs.flatMap((t) => Array(t.refuses).fill(t.id));
export const refuses = refusants.map((qui, k) => {
  const c = commandes[(k * 37 + 11) % commandes.length], auPrix = k >= transport.auSuivant, suivants = ['B', 'C', 'F', 'A', 'E'].filter((x) => x !== qui);
  return { id: `T${301 + k}`, entrepot: c.entrepot, client: c.client, palettes: somme(c.lignes.map((l) => l.palettes)), refuse: qui, propose: auPrix ? 'jour' : suivants[k % 3], auPrix };
});
const autresTrajets = transporteurs.flatMap((t) => Array(t.proposes - t.refuses).fill(t.id)).map((t, k) => { const c = commandes[(k * 41 + 3) % commandes.length]; return { id: `T${401 + k}`, entrepot: c.entrepot, client: c.client, palettes: somme(c.lignes.map((l) => l.palettes)), propose: t }; });

// ---------- La production : les ordres de la semaine ----------
const suites = {
  canettes1: ['Zéro', 'Ambrée', 'Blonde', 'Édition football'], canettes2: ['Blonde', 'Blonde', 'Zéro', 'Zéro'], bouteilles1: ['Brune', 'Brune', 'Triple', 'Triple'],
  futs1: ['Blonde', 'Blonde', 'Blonde', 'Triple'], bouteilles2: ['Ambrée', 'Ambrée', 'Blonde', 'Zéro'], futs2: ['Blonde', 'Blonde', 'Blonde', 'Blonde'],
};
export const ordres = lignesDeProduction.flatMap((l) => suites[l.id].map((biere, i) => {
  const reel = Math.round((l.plan * l.tient) / 50) * 50, faible = l.tient < 0.9;
  const alerte = l.id === 'canettes1' && i === 1 ? 'Avancée d’un jour : elle prend la place du football' : l.id === 'canettes1' && i === 3 ? 'Décalé de mercredi à vendredi : les canettes arrivent jeudi' : faible && i === 0 ? `La ligne sort ${Math.round(l.tient * 100)} % de son plan. L’outil compte ${reel}, pas ${l.plan}` : '';
  return { id: `${l.id}|${i}`, ligne: l.nom, site: l.site, jour: i, biere, prevu: l.plan, propose: faible ? reel : l.plan, alerte };
}));

// ---------- Les matières : ce qu'on commande ----------
const lieux = { Malt: 'bruges', Houblon: 'bruges', Levure: 'rotterdam', 'Canettes blonde': 'strasbourg', Cartons: 'strasbourg', 'Caisses vides rendues': 'rotterdam' };
const arrondi = (i) => { while (!ouvre(i)) i++; return i; };
export const appels = matieres.map((m, k) => {
  const a = m.jours.filter((d) => d.venue && d.i >= 0).map((d) => d.i), pas = a.length > 1 ? a.at(-1) - a.at(-2) : 28, large = m.tient > 30;
  return { id: m.nom, matiere: m.nom, tient: m.tient, prochaine: m.prochaine, unite: m.unite, lot: m.lot, propose: large ? 0 : m.lot, pour: arrondi(a.at(-1) + pas), fournisseur: `F-${String(14 + k * 9).padStart(3, '0')}`, lieu: lieux[m.nom], alerte: large ? `${m.tient} jours d’avance : rien à commander cette semaine` : '' };
});

// ---------- La prévision : semaine par semaine ----------
const raisonsDePrevision = { 'paris|zero12': 'Promotion de Marchés Tirelire, ajoutée hier', 'lyon|ambree6': 'Promotion de Centrale Bonpanier', 'bordeaux|blonde12': 'Promotion de Centrale Girouette', 'bordeaux|footppd': 'Début des matchs', 'bruxelles|zerocaisse': 'Promotion de Centrale Pamplune', 'amsterdam|blondecaisse': 'Promotion annulée par le client', 'paris|blondefut': 'Les festivals commencent' };
export const SEMAINES_PREVUES = [24, 25, 26, 27];
export const previsions = (s) => entrepots.flatMap((e) => gamme(e.id).map((p) => {
  const avant = Math.round(prevision(e.id, p, s, 22)), propose = Math.round(prevision(e.id, p, s, 23)), ecart = avant ? propose / avant - 1 : 0, fort = Math.abs(ecart) >= 0.1 && Math.abs(propose - avant) >= 5;
  return { id: `${s}|${e.id}|${p}`, s, e: e.id, p, avant, propose, ecart, alerte: fort ? `${raisonsDePrevision[`${e.id}|${p}`] ?? 'Gros changement'} : ${ecart > 0 ? '+' : '−'}${Math.round(Math.abs(ecart) * 100)} %` : '' };
}));

// ---------- L'allocation : les réservations ----------
const resolue = (etat, c) => (c.cas in (etat.decisions ?? {}) ? etat.decisions[c.cas] : null);
export const reservations = (etat, e) => commandes.filter((c) => c.entrepot === e).map((c, k) => {
  const s = speciales.find((x) => x.cas === c.cas), demande = somme(c.lignes.map((l) => l.palettes)), p = [...c.lignes].sort((a, b) => b.palettes - a.palettes)[0].produit;
  return { id: c.id, numero: `C${5001 + entrepots.findIndex((x) => x.id === e) * 100 + k}`, client: c.client, p, autres: c.lignes.length - 1, demande, propose: s ? Math.min(s.dispo, demande) : demande, cas: c.cas, choix: c.cas ? resolue(etat, c) : null, alerte: s ? `Il manque ${un(s.palettes - s.dispo, 'palette')}` : '' };
});

// ---------- Les sept postes ----------
// entrees : [ce qui entre, d'où, comment ça arrivait avant]. « poste » : c'est la sortie d'un autre métier, à l'heure où il la publie.
// sortie : le fichier, ce qu'il devient dans le logiciel de gestion, et qui le reprend.
// ancien : le fichier Excel d'avant. Inventé, mais tout le monde en a un.
export const postes = {
  prevision: {
    plan: 'La prévision', choix: { nom: 'La semaine', liste: () => SEMAINES_PREVUES.map((s) => [s, `Semaine ${s}`]), depart: 24 },
    entrees: [
      { t: 'Les ventes de la semaine', source: 'SAP', quand: '5 h 10', avant: 'Cinq extractions, collées bout à bout' },
      { t: 'Les promotions', source: 'Saisies par les commerciaux', quand: 'En direct', avant: 'Des mails, quand on y pense' },
      { t: 'Les fins de série', source: 'L’opération en cours', quand: 'En direct', avant: 'Le bouche à oreille' },
    ],
    colonnes: ['Entrepôt', 'Article', 'Lundi dernier', 'Proposé', 'Retenu'], exceptions: 'Ce qui a bougé depuis lundi dernier',
    lignes: (etat, s) => previsions(Number(s)).map((x) => ({ ...x, cases: [site[x.e], nomArticle(x.p), x.avant], geste: { pas: Math.max(1, Math.round(x.propose / 20)), min: 0, max: x.propose * 2 } })),
    unite: 'palettes', sortie: {
      fichier: 'prevision_S23.csv', devient: 'les besoins de chaque entrepôt', repris: [['matieres', 'commande les canettes et les cartons'], ['production', 'remplit ses lignes'], ['deploiement', 'sait combien envoyer']],
      lignes: (etat) => SEMAINES_PREVUES.flatMap(previsions).map((x) => ({ semaine: `2027-S${x.s}`, entrepot: site[x.e], article: articles[x.p].code, palettes: retenu(etat, 'prevision', x), version: 'S23' })),
    },
    ancien: { nom: 'Prevision_V7_finale_OK.xlsm', onglets: ['Ventes', 'Promos', 'Coeff', 'Saison 2019', 'PREV'], macro: 'CALCULER LA PREV', formule: '=SIERREUR(DECALER(Ventes!$A$1;EQUIV($B7;Ventes!$A:$A;0)-1;$H$2)*RECHERCHEV($C7;Coeff!$A:$F;6;FAUX);"")', dit: 'Calcul terminé. Les promotions reçues après vendredi ne sont pas dedans.' },
  },
  matieres: {
    plan: 'Les appels de matières',
    entrees: [
      { t: 'Le stock de matières', source: 'SAP', quand: '5 h 10', avant: 'Copié à la main' },
      { t: 'La prévision', poste: 'prevision', avant: 'Un fichier reçu le lundi soir' },
      { t: 'Les dates des fournisseurs', source: 'Une adresse commune', quand: '7 h 15', avant: 'Chacun sa boîte mail' },
    ],
    colonnes: ['Matière', 'On tient', 'Livraison voulue', 'Proposé', 'Retenu'], exceptions: 'Ce qui demande une décision',
    lignes: (etat) => [
      { id: 'foot', matiere: 'Canettes football', cases: ['Canettes football', '0 jour', jourCourt(retardCanettes.recue)], alerte: `Une semaine de retard. La dernière commande peut changer jusqu’au ${jourCourt(LIMITE_CANETTES)}`, fixe: choixCanettes.find((c) => c.id === (etat.operation?.commande ?? 1)).nom, lien: ['Décider', 'operation'] },
      ...appels.map((x) => ({ ...x, cases: [x.matiere, `${x.tient} jours`, jourCourt(x.pour)], unite: x.unite, geste: { pas: x.lot / 5, min: 0, max: x.lot * 3 } })),
    ],
    sortie: {
      fichier: 'appels_matieres_2027-06-08.csv', devient: 'des commandes fournisseurs', repris: [['production', 'sait quelles bières lancer'], ['chargement', 'prévoit les camions qui arrivent']],
      lignes: (etat) => appels.map((x, k) => ({ demande: 9001 + k, matiere: x.matiere, fournisseur: x.fournisseur, livrer_a: site[x.lieu], quantite: retenu(etat, 'matieres', x), unite: x.unite, livrer_le: iso(x.pour) })).filter((l) => l.quantite > 0),
    },
    ancien: { nom: 'Suivi matieres 2021 (copie).xlsm', onglets: ['Stock', 'Conso', 'Fournisseurs', 'NE PAS TOUCHER', 'Commandes'], macro: 'METTRE À JOUR', formule: '=SI(ESTNA(RECHERCHEV($A7;Stock!$A:$K;8;0));0;RECHERCHEV($A7;Stock!$A:$K;8;0))/SOMME.SI(Conso!$A:$A;$A7;Conso!$D:$D)', dit: 'Mis à jour. Le mail du fournisseur de canettes est resté dans une boîte.' },
  },
  production: {
    plan: 'Le plan de production', choix: { nom: 'La brasserie', liste: () => [...new Set(ordres.map((o) => o.site))].map((s) => [s, s]), depart: 'Strasbourg' },
    entrees: [
      { t: 'La prévision', poste: 'prevision', avant: 'Un fichier reçu le lundi soir' },
      { t: 'Les matières disponibles', poste: 'matieres', avant: 'Découvertes au pied de la ligne' },
      { t: 'Ce qui est sorti cette nuit', source: 'La base de la production', quand: '6 h', avant: 'Un cahier, recopié' },
    ],
    colonnes: ['Jour', 'Ligne', 'Bière', 'Proposé', 'Retenu'], exceptions: 'Ce qui change depuis hier',
    lignes: (etat, s) => ordres.filter((o) => o.site === s).map((x) => ({ ...x, cases: [jourCourt(x.jour), x.ligne, x.biere], geste: { pas: 50, min: 0, max: x.prevu } })),
    unite: 'palettes', sortie: {
      fichier: 'plan_production_2027-06-08_v2.csv', devient: 'des ordres de fabrication', repris: [['deploiement', 'sait ce qui sort, et quand'], ['matieres', 'sait ce qui sera consommé'], ['allocation', 'peut promettre une date']],
      lignes: (etat) => ordres.map((x, k) => ({ ordre: 7001 + k, brasserie: x.site, ligne: x.ligne, jour: iso(x.jour), biere: x.biere, palettes: retenu(etat, 'production', x) })).filter((l) => l.palettes > 0),
    },
    ancien: { nom: 'PLAN PROD S23 v4 BON.xlsx', onglets: ['Lignes', 'Cadences', 'Sorties nuit', 'Plan', 'Plan (2)'], macro: 'COLORER LE PLAN', formule: '=SI($D7="";"";$E6+$D7/INDEX(Cadences!$B$2:$J$40;EQUIV($C7;Cadences!$A$2:$A$40;0);3))', dit: 'Plan coloré. Envoyé par mail à 14 personnes, avec « v4 BON » dans le nom.' },
  },
  deploiement: {
    plan: 'Le plan d’envois', choix: { nom: 'D’où ça part', liste: (etat) => [...Object.keys(besoins).map((b) => [b, site[b]]), ['navettes', `Entre entrepôts${envois(etat).some((x) => x.navette) ? ` (${envois(etat).filter((x) => x.navette).length})` : ''}`]], depart: 'strasbourg' },
    entrees: [
      { t: 'Le plan de production', poste: 'production', avant: 'Une pièce jointe, parfois deux versions' },
      { t: 'Le stock au sol', source: 'Le logiciel des entrepôts', quand: '8 h 45', avant: 'Copié depuis SAP, 2 000 lignes' },
      { t: 'Les solutions trouvées pour les clients', poste: 'allocation', avant: 'Un appel, s’il reste du temps' },
      { t: 'La prévision', poste: 'prevision', avant: 'Un fichier reçu le lundi soir' },
    ],
    colonnes: ['Vers', 'Article', 'Stock là-bas', 'Proposé', 'Retenu'], exceptions: 'Les envois qui sortent de l’ordinaire',
    vide: 'Aucune navette pour l’instant. Elles viennent des solutions choisies à l’allocation.',
    lignes: (etat, de) => envois(etat).filter((x) => (de === 'navettes' ? x.navette : x.de === de && !x.navette)).map((x) => ({ ...x, cases: [x.navette ? `${site[x.de]} → ${site[x.vers]}` : site[x.vers], nomArticle(x.p), x.jours === null ? '' : `${dec(x.jours)} j`], geste: { pas: x.navette ? 1 : 5, min: 0, max: x.propose * 2 + 10 } })),
    unite: 'palettes', sortie: {
      fichier: 'envois_2027-06-08.csv', devient: 'des ordres de transfert', repris: [['transport', 'cherche un transporteur pour chaque camion'], ['chargement', 'prépare les quais'], ['allocation', 'compte ce qui arrive demain']],
      lignes(etat) {
        const tous = envois(etat);
        const l = trajets.flatMap(({ de, vers }) => camionsDe(etat, de, vers, tous)).flatMap((c) => c.lignes.map((x, k) => ({ camion: c.id, ligne: k + 1, depart: site[c.de], arrivee: site[c.vers], article: articles[x.p].code, palettes: x.q, tonnes: tonnes(x.p, x.q), part_le: iso(1), arrive_le: iso(2), note_quai: '' })));
        const n = tous.filter((x) => x.navette).map((x) => ({ x, q: retenu(etat, 'deploiement', x) })).filter(({ q }) => q > 0).map(({ x, q }) => ({ camion: `${x.de.slice(0, 3)}-${x.vers.slice(0, 3)}-N1`, ligne: 1, depart: site[x.de], arrivee: site[x.vers], article: articles[x.p].code, palettes: q, tonnes: tonnes(x.p, q), part_le: iso(0), arrive_le: iso(1), note_quai: 'Navette, dans un camion qui part déjà' }));
        return [...n, ...l];
      },
    },
    ancien: { nom: 'Plan_envois_V12_final (3).xlsm', onglets: ['Stock', 'Prod', 'Prévision', 'Articles', 'Règles Michel', 'Plan', 'Export'], macro: 'REMPLIR LES CAMIONS', formule: '=SIERREUR(RECHERCHEX($C7&"|"&$D7;Stock!$A:$A&"|"&Stock!$C:$C;Stock!$F:$F)-SOMME.SI.ENS(Plan!$G:$G;Plan!$C:$C;$C7;Plan!$D:$D;$D7);"?")', dit: 'Camions remplis en 4 minutes. L’un d’eux emporte 3 palettes : à recompter à l’œil.' },
  },
  allocation: {
    plan: 'Les réservations', choix: { nom: 'L’entrepôt', liste: () => entrepots.map((e) => [e.id, e.nom]), depart: 'lyon' },
    entrees: [
      { t: 'Les commandes', source: 'SAP', quand: '5 h 10', avant: 'Une extraction, triée à la main' },
      { t: 'Le stock au sol', source: 'Le logiciel des entrepôts', quand: '7 h 45', avant: 'Un appel à chaque entrepôt' },
      { t: 'Les camions de la nuit', source: 'Le logiciel de transport', quand: '7 h 30', avant: 'Personne ne les comptait' },
    ],
    colonnes: ['Commande', 'Client', 'Demandé', 'Réservé', 'Décision'], exceptions: 'Les commandes sans stock',
    lignes: (etat, e) => reservations(etat, e).map((x) => ({ ...x, cases: [x.numero, `${x.client}|${nomArticle(x.p)}${x.autres ? `, et ${un(x.autres, 'autre')}` : ''}`, x.demande], geste: x.cas ? { choix: cas.find((c) => c.id === x.cas).options.map((o) => o.t), depart: 'À décider', valeur: x.choix } : null, fixe: x.cas ? null : 'Réservé' })),
    unite: 'palettes', sansUnite: true, bloque: (etat) => cas.filter((c) => !(c.id in (etat.decisions ?? {}))).map((c) => `${c.client}, à ${c.entrepot}`),
    sortie: {
      fichier: 'reservations_2027-06-08.csv', devient: 'des bons de livraison', repris: [['deploiement', 'ajoute les navettes à son plan'], ['chargement', 'prépare les palettes'], ['commande', 'prévient les clients']],
      lignes: (etat) => entrepots.flatMap((e) => reservations(etat, e.id)).map((x) => ({ commande: x.numero, client: x.client, article: articles[x.p].code, demande: x.demande, reserve: x.propose, solution: x.cas ? (x.choix === null ? 'à décider' : cas.find((c) => c.id === x.cas).options[x.choix].t) : '' })),
    },
    ancien: { nom: 'Ruptures du jour.xlsm', onglets: ['Cdes', 'Stock 5 h', 'Stock 8 h', 'Ruptures', 'Mails types'], macro: 'CHERCHER LES RUPTURES', formule: '=SI(SOMME.SI.ENS(\'Stock 5 h\'!$F:$F;\'Stock 5 h\'!$B:$B;$E7)<SOMME.SI(Cdes!$E$2:$E7;$E7;Cdes!$G$2:$G7);"RUPTURE";"ok")', dit: '11 ruptures trouvées. 8 sont fausses : leur camion est arrivé à 7 h, le stock date de 5 h.' },
  },
  transport: {
    plan: 'Les camions confirmés',
    entrees: [
      { t: 'Le plan d’envois', poste: 'deploiement', avant: 'Un CSV reçu par mail, à midi passé' },
      { t: 'Les réponses des transporteurs', source: 'Le logiciel de transport', quand: 'En direct', avant: 'Par mail et par téléphone' },
      { t: 'Les contrats', source: 'Le manuel', quand: 'À jour', avant: 'Un fichier par planificateur' },
    ],
    colonnes: ['Trajet', 'De, vers', 'A refusé', 'Proposé', 'Retenu'], exceptions: 'Les trajets refusés',
    lignes: (etat) => [
      ...refuses.map((x) => ({ ...x, propose: x.auPrix ? 'Prix du jour' : `Transporteur ${x.propose}`, cases: [x.id, `${x.client}|depuis ${site[x.entrepot]}, ${x.palettes} palettes`, `Transporteur ${x.refuse}`], alerte: x.auPrix ? 'Aucun contrat libre : à vous d’accepter le prix du jour, ou non' : 'Repris par le contrat suivant', calme: !x.auPrix, geste: x.auPrix ? { choix: ['Accepter', 'Attendre midi', 'Passer à demain'], depart: 'À décider', valeur: etat.plans?.transport?.retenu?.[x.id] ?? null } : { choix: transporteurs.filter((t) => t.id !== x.refuse).map((t) => `Transporteur ${t.id}`), valeur: etat.plans?.transport?.retenu?.[x.id] ?? transporteurs.filter((t) => t.id !== x.refuse).findIndex((t) => t.id === x.propose), propose: transporteurs.filter((t) => t.id !== x.refuse).findIndex((t) => t.id === x.propose) } })),
      ...autresTrajets.map((x) => ({ ...x, propose: `Transporteur ${x.propose}`, cases: [x.id, `${x.client}|depuis ${site[x.entrepot]}, ${x.palettes} palettes`, ''], geste: null, fixe: 'Accepté' })),
    ],
    bloque: (etat) => refuses.filter((x) => x.auPrix && !(x.id in (etat.plans?.transport?.retenu ?? {}))).map((x) => `${x.id}, vers ${x.client}`),
    sortie: {
      fichier: 'camions_confirmes_2027-06-08.csv', devient: 'des ordres de transport', repris: [['chargement', 'donne une heure de quai à chacun'], ['allocation', 'sait qui arrive, et quand'], ['commande', 'prévient les clients']],
      lignes(etat) {
        const r = etat.plans?.transport?.retenu ?? {};
        return [...refuses.map((x) => { const libres = transporteurs.filter((t) => t.id !== x.refuse), v = r[x.id]; return { trajet: x.id, depart: site[x.entrepot], client: x.client, palettes: x.palettes, transporteur: x.auPrix ? '' : v === undefined ? x.propose : libres[v].id, tarif: x.auPrix ? 'prix du jour' : 'contrat', etat: x.auPrix ? ['accepté', 'en attente jusqu’à midi', 'reporté au lendemain'][v] ?? 'à décider' : 'confirmé' }; }),
          ...autresTrajets.map((x) => ({ trajet: x.id, depart: site[x.entrepot], client: x.client, palettes: x.palettes, transporteur: x.propose, tarif: 'contrat', etat: 'confirmé' }))];
      },
    },
    ancien: { nom: 'Trajets semaine 23.xlsx', onglets: ['À affréter', 'Réponses', 'Contacts', 'Tarifs 2025', 'Tarifs 2026'], macro: 'OUVRIR LES MAILS', formule: '=SIERREUR(INDEX(Contacts!$D:$D;EQUIV(GAUCHE($C7;3);Contacts!$A:$A;0));"voir avec Sophie")', dit: '150 mails ouverts. Trois contacts ont changé depuis avril.' },
  },
  chargement: {
    plan: 'Les heures de quai de demain', choix: { nom: 'L’entrepôt', liste: () => entrepots.map((e) => [e.id, e.nom]), depart: 'bordeaux' },
    entrees: [
      { t: 'Les camions confirmés', poste: 'transport', avant: 'Un fichier, en fin de journée' },
      { t: 'Les réservations', poste: 'allocation', avant: 'Imprimées' },
      { t: 'Les camions repoussés d’aujourd’hui', source: 'Le quai', quand: 'En direct', avant: 'Un papier sur la porte' },
    ],
    colonnes: ['Client', 'Palettes', 'Heure demandée', 'Proposée', 'Retenue'], exceptions: 'Ceux à qui on propose une autre heure',
    lignes: (etat, e) => demainAuQuai[e].map((x) => ({ ...x, cases: [x.client, x.palettes, `${x.demande} h`], alerte: x.repousse ? 'Repoussé d’aujourd’hui : il passe en premier' : x.propose !== x.demande ? `${QUAIS} camions sont déjà à quai à ${x.demande} h` : '', calme: !x.repousse, geste: { pas: 1, min: heuresDeQuai[0], max: heuresDeQuai.at(-1), heure: true } })),
    sortie: {
      fichier: 'quais_2027-06-09.csv', dans: 'le logiciel des entrepôts', devient: 'le planning de quai', repris: [['transport', 'envoie l’heure aux transporteurs'], ['allocation', 'confirme l’heure aux clients']],
      lignes: (etat) => entrepots.flatMap((e) => demainAuQuai[e.id].map((x) => ({ entrepot: e.nom, heure: `${retenu(etat, 'chargement', x)}:00`, client: x.client, palettes: x.palettes, demande: `${x.demande}:00` }))),
    },
    ancien: { nom: 'quai_semaine.xls', onglets: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'], macro: 'IMPRIMER', formule: '=NB.SI($D$4:$D$60;$D7)', dit: 'Imprimé à 16 h 05. Le transporteur de 9 h est déjà prévenu pour 9 h.' },
  },
};
export const ordrePostes = ['prevision', 'matieres', 'production', 'deploiement', 'allocation', 'chargement', 'transport'];

// ---------- Ce que l'outil vérifie avant de publier ----------
// Chaque contrôle : ce qu'il regarde, si c'est bon, et ce qu'il dit. Il ne bloque que ce qui n'a pas de réponse.
export function controles(id, etat) {
  const p = postes[id], l = [], attente = p.bloque?.(etat) ?? [];
  if (attente.length) l.push({ ok: false, bloque: attente.length, t: `${attente.length > 1 ? `${attente.length} lignes attendent` : 'Une ligne attend'} votre décision : ${attente.join(' ; ')}.` });
  if (id === 'deploiement') {
    const tous = envois(etat), camions = trajets.flatMap(({ de, vers }) => camionsDe(etat, de, vers, tous)), lourds = camions.filter((c) => c.refuse).length;
    l.push(lourds ? { ok: false, t: `${un(lourds, 'camion')} au-dessus de 24 tonnes. La règle est coupée dans le manuel.` } : { ok: true, t: `${camions.length} camions, tous sous 24 tonnes.` });
    const bas = tous.filter((x) => x.sens > 0 && retenu(etat, id, x) < x.propose);
    l.push(bas.length ? { ok: false, t: `Vous réduisez un envoi vers un entrepôt sous la sécurité : ${bas.map((x) => `${nomArticle(x.p).toLowerCase()}, à ${site[x.vers]}`).join(' ; ')}.` } : { ok: true, t: 'Aucun entrepôt sous la sécurité ne perd de palettes.' });
  } else if (id === 'chargement') {
    const pleins = entrepots.flatMap((e) => heuresDeQuai.map((h) => ({ e: e.nom, h, n: demainAuQuai[e.id].filter((x) => retenu(etat, id, x) === h).length })).filter((x) => x.n > QUAIS));
    l.push(pleins.length ? { ok: false, t: `Trop de camions en même temps : ${pleins.map((x) => `${x.e} à ${x.h} h, ${x.n} pour ${QUAIS} quais`).join(' ; ')}.` } : { ok: true, t: `Jamais plus de ${QUAIS} camions à la même heure.` });
  } else if (id === 'production') {
    const baisse = ordres.filter((x) => retenu(etat, id, x) > x.propose);
    l.push(baisse.length ? { ok: false, t: `Vous demandez plus que ce que la ligne sort d’habitude : ${baisse.map((x) => `${x.ligne.toLowerCase()} de ${x.site}, ${jourCourt(x.jour)}`).join(' ; ')}.` } : { ok: true, t: 'Chaque ligne reçoit ce qu’elle sait sortir.' }, { ok: true, t: 'Les matières sont là pour chaque bière, le jour prévu.' });
  } else if (id === 'matieres') {
    const zero = appels.filter((x) => x.propose > 0 && retenu(etat, id, x) === 0);
    l.push(zero.length ? { ok: false, t: `Rien de commandé pour : ${zero.map((x) => x.matiere.toLowerCase()).join(', ')}.` } : { ok: true, t: 'Chaque matière a sa prochaine livraison.' });
  } else if (id === 'prevision') l.push({ ok: true, t: 'Toutes les bières ont une prévision, dans chaque entrepôt.' });
  else if (id === 'allocation') l.push({ ok: true, t: 'Aucune palette réservée deux fois.' });
  else if (id === 'transport') l.push({ ok: true, t: 'Chaque trajet a été proposé à un contrat avant le prix du jour.' });
  return l;
}
// Ce que la personne a changé par rapport à la proposition.
export function changements(id, etat) {
  const r = etat.plans?.[id]?.retenu ?? {}, p = postes[id], vus = new Map();
  if (!Object.keys(r).length) return [];
  for (const [v] of p.choix?.liste(etat) ?? [[null]]) for (const x of p.lignes(etat, v)) vus.set(x.id, x);
  return Object.entries(r).map(([ligne, v]) => ({ x: vus.get(ligne), v })).filter(({ x, v }) => x && (x.geste?.choix ? v !== x.geste.propose : v !== x.propose))
    .map(({ x, v }) => ({ quoi: x.cases.slice(0, 2).map((c) => String(c).split('|')[0]).join(', '), avant: x.geste.choix ? x.propose : x.propose, apres: x.geste.choix ? x.geste.choix[v] : v, heure: Boolean(x.geste.heure) }));
}
export const retenuDe = (etat, id, x) => retenu(etat, id, x);
export { clients, fourchette, site };

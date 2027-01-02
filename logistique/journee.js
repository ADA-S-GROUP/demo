// La journée du mardi 8 juin chez Houblonval : 150 commandes, les stocks, les camions, et les règles du manuel.
// Tout est inventé et calculé ici, toujours pareil à chaque ouverture. Aucun code d'affichage.

// Un tirage au hasard qui redonne toujours la même suite : la démo ne change pas d'un rendez-vous à l'autre.
export function tirage(graine) {
  let a = graine;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const LIMITE_QUAI = 30; // camions qu'un entrepôt peut charger par jour
export const MINUTES = 2; // hypothèse affichée : le temps d'un cas traité à la main

export const entrepots = [
  { id: 'amsterdam', nom: 'Amsterdam', commandes: 29, consigne: true },
  { id: 'bruxelles', nom: 'Bruxelles', commandes: 30, consigne: true },
  { id: 'paris', nom: 'Paris', commandes: 30 },
  { id: 'lyon', nom: 'Lyon', commandes: 28 },
  { id: 'bordeaux', nom: 'Bordeaux', commandes: 33 },
];
export const clients = ['Centrale Girouette', 'Marchés Tirelire', 'Centrale Bonpanier', 'Centrale Pamplune'];

export const produits = {
  blonde12: 'Blonde, pack de 12',
  foot12: 'Blonde édition football, pack de 12',
  footppd: 'Blonde édition football, présentoir',
  zero12: 'Zéro, pack de 12',
  ambree6: 'Ambrée, pack de 6',
  brune6: 'Brune, pack de 6',
  triple6: 'Triple, pack de 6',
  blondefut: 'Blonde, fût',
  triplefut: 'Triple, fût',
  blondecaisse: 'Blonde, caisse consignée',
  brunecaisse: 'Brune, caisse consignée',
  zerocaisse: 'Zéro, caisse consignée',
};
const gammeFrance = ['blonde12', 'zero12', 'ambree6', 'brune6', 'triple6', 'blondefut'];
const gammeNord = ['blondecaisse', 'brunecaisse', 'zerocaisse', 'triple6', 'blondefut'];

// Deux dates différentes en stock, et camions attendus avant le départ des commandes.
const deuxDates = { paris: ['zero12'], bruxelles: ['zerocaisse'], lyon: ['ambree6'] };
const arrivages = { lyon: ['triple6'], amsterdam: ['brunecaisse'] };

// Les trois commandes que les règles ne savent pas régler. Le détail est dans pilotage.js.
export const speciales = [
  { cas: 'girouette', client: 0, entrepot: 'lyon', produit: 'footppd', palettes: 12, dispo: 3 },
  { cas: 'tirelire', client: 1, entrepot: 'paris', produit: 'zero12', palettes: 20, dispo: 14 },
  { cas: 'pamplune', client: 3, entrepot: 'bordeaux', produit: 'triplefut', palettes: 8, dispo: 0 },
];

// ---------- Les 150 commandes, une par camion ----------
const hasard = tirage(8);
export const commandes = entrepots.flatMap((e) => {
  const speciale = speciales.filter((s) => s.entrepot === e.id);
  const gamme = e.consigne ? gammeNord : gammeFrance;
  return Array.from({ length: e.commandes }, (_, i) => {
    const s = speciale[e.commandes - 1 - i];
    if (s) return { id: `${e.id}-${i}`, entrepot: e.id, client: clients[s.client], cas: s.cas, lignes: [{ produit: s.produit, palettes: s.palettes }] };
    const debut = Math.floor(hasard() * gamme.length);
    return {
      id: `${e.id}-${i}`, entrepot: e.id, client: clients[Math.floor(hasard() * clients.length)],
      entreDeux: hasard() < 0.07,
      lignes: [0, 1, 2].map((k) => ({ produit: gamme[(debut + k * 2) % gamme.length], palettes: 8 + Math.floor(hasard() * 5) })),
    };
  });
});

export const demande = (e, p, sauf = []) => commandes.filter((c) => c.entrepot === e && !sauf.includes(c.cas))
  .reduce((n, c) => n + c.lignes.filter((l) => l.produit === p).reduce((m, l) => m + l.palettes, 0), 0);

// Combien de jours de ventes un entrepôt a devant lui. Trois cas voulus : un trop-plein après une promotion annulée, un fond de stock, et une référence trop basse.
const jours = { 'amsterdam|blondecaisse': 11.5, 'bordeaux|brune6': 10.2, 'paris|ambree6': 2.4 };
const graine = (t) => [...t].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);
const couverture = (cle) => jours[cle] ?? 4.2 + tirage(graine(cle))() * 3.6;

// Le stock du matin : plusieurs jours de ventes, sauf là où l'histoire dit le contraire.
export function stockDuMatin() {
  const stock = {};
  for (const e of entrepots) {
    stock[e.id] = {};
    for (const p of Object.keys(produits)) {
      const s = speciales.find((x) => x.entrepot === e.id && x.produit === p);
      const d = demande(e.id, p, s ? [s.cas] : []);
      const attendu = arrivages[e.id]?.includes(p) ? Math.round(d * 0.3) : 0;
      stock[e.id][p] = s ? d + s.dispo : attendu ? d - attendu : Math.round(d * couverture(`${e.id}|${p}`));
    }
    // L'édition football part sous le code-barres de la blonde : elle couvre la moitié de la demande.
    if (!e.consigne) stock[e.id].foot12 = Math.round((demande(e.id, 'blonde12') + 6) / 2);
  }
  return stock;
}

// Passe les commandes une à une. regles : { region, edition, date, arrivage, quai, refus, poids, melange }, vrai si appliquée.
export function allouer(regles) {
  const stock = stockDuMatin();
  return commandes.map((c) => {
    const s = stock[c.entrepot], besoin = new Set();
    let manque = 0;
    if (c.entreDeux) besoin.add('region');
    for (const l of c.lignes) {
      let p = l.produit;
      if (p === 'blonde12' && s.foot12 >= l.palettes) { besoin.add('edition'); p = 'foot12'; }
      if (deuxDates[c.entrepot]?.includes(p)) besoin.add('date');
      if (s[p] < l.palettes && arrivages[c.entrepot]?.includes(p)) { besoin.add('arrivage'); s[p] = 1e6; }
      else if (s[p] >= 1e5) besoin.add('arrivage');
      if (s[p] < l.palettes) { manque += l.palettes - s[p]; s[p] = 0; } else s[p] -= l.palettes;
    }
    const coupees = [...besoin].filter((r) => !regles[r]);
    return { ...c, regles: [...besoin], manque, statut: manque ? 'decider' : coupees.length ? 'main' : 'auto' };
  });
}

// ---------- Les camions, des brasseries vers les entrepôts ----------
export const PLACES = 33, TONNES = 24;
export const familles = {
  canettes: { nom: 'Canettes', kilos: 800 },
  presentoirs: { nom: 'Présentoirs', kilos: 300 },
  bouteilles: { nom: 'Bouteilles', kilos: 700 },
  futs: { nom: 'Fûts', kilos: 600 },
};
// Ce qu'il faut envoyer pour demain, en palettes.
export const besoins = {
  strasbourg: {
    paris: { canettes: 417, presentoirs: 44 }, lyon: { canettes: 390, presentoirs: 38 }, bordeaux: { canettes: 363, presentoirs: 32 },
    bruxelles: { canettes: 120, presentoirs: 12 }, amsterdam: { canettes: 93, presentoirs: 6 },
  },
  bruges: {
    paris: { bouteilles: 170, futs: 88 }, lyon: { bouteilles: 148, futs: 78 }, bordeaux: { bouteilles: 168, futs: 90 },
    bruxelles: { bouteilles: 310, futs: 112 }, amsterdam: { bouteilles: 226, futs: 98 },
  },
  rotterdam: {
    paris: { bouteilles: 122, futs: 104 }, lyon: { bouteilles: 130, futs: 96 }, bordeaux: { bouteilles: 148, futs: 110 },
    bruxelles: { bouteilles: 246, futs: 144 }, amsterdam: { bouteilles: 352, futs: 138 },
  },
};

// Remplit les camions d'un trajet. Sans la règle des 24 tonnes, on remplit toutes les places ; sans le mélange, un produit après l'autre.
// besoin : les palettes par famille. Par défaut, celles du matin ; le planificateur peut les changer.
export function charger(de, vers, regles, besoin = besoins[de][vers]) {
  const reste = Object.entries(besoin).filter(([, q]) => q > 0);
  const camions = [];
  const maxi = (f) => (regles.poids ? Math.min(PLACES, Math.floor((TONNES * 1000) / familles[f].kilos)) : PLACES);
  if (regles.melange) {
    const kilos = reste.reduce((n, [f, q]) => n + q * familles[f].kilos, 0), total = reste.reduce((n, [, q]) => n + q, 0);
    let nb = Math.ceil(Math.max(total / PLACES, regles.poids ? kilos / (TONNES * 1000) : 0));
    const repartir = () => Array.from({ length: nb }, (_, i) => Object.fromEntries(reste.map(([f, q]) => [f, Math.floor(((i + 1) * q) / nb) - Math.floor((i * q) / nb)])));
    const trop = (c) => palettesDe(c) > PLACES || (regles.poids && poidsDe(c) > TONNES);
    while (repartir().some(trop)) nb++;
    camions.push(...repartir());
  } else {
    for (const [f, q] of reste) for (let r = q; r > 0; r -= maxi(f)) camions.push({ [f]: Math.min(r, maxi(f)) });
  }
  return camions.map((c) => ({ contenu: c, palettes: palettesDe(c), tonnes: poidsDe(c), refuse: poidsDe(c) > TONNES }));
}
const palettesDe = (c) => Object.values(c).reduce((a, b) => a + b, 0);
const poidsDe = (c) => Math.round(Object.entries(c).reduce((n, [f, q]) => n + q * familles[f].kilos, 0) / 100) / 10;

export const trajets = Object.entries(besoins).flatMap(([de, v]) => Object.keys(v).map((vers) => ({ de, vers })));
export const tousLesCamions = (regles) => trajets.flatMap((t) => charger(t.de, t.vers, regles));

// ---------- Les transporteurs ----------
export const transport = { trajets: 150, refus: 12, auSuivant: 9, prixDuJour: 3, retoursPleins: 117 };

// ---------- Ce que les règles font aujourd'hui ----------
export const TOUTES = { region: true, edition: true, date: true, arrivage: true, quai: true, refus: true, poids: true, melange: true };

// Combien de fois chaque règle a servi. Un cas est une décision que quelqu'un prendrait sinon à la main.
export function compter() {
  const c = allouer(TOUTES), n = {};
  for (const r of ['region', 'edition', 'date', 'arrivage']) n[r] = c.filter((x) => x.regles.includes(r)).length;
  n.quai = entrepots.reduce((s, e) => s + Math.max(0, e.commandes - LIMITE_QUAI), 0);
  n.refus = transport.refus;
  // Chaque camion compte une fois : soit le poids l'arrête, soit c'est la place, et on mélange pour la remplir.
  const camions = trajets.flatMap((x) => { const l = charger(x.de, x.vers, TOUTES); return l.map(() => x.de === 'strasbourg'); });
  n.poids = camions.filter(Boolean).length;
  n.melange = camions.length - n.poids;
  return n;
}
const comptes = compter();
export function bilan(regles) {
  const total = Object.values(comptes).reduce((a, b) => a + b, 0);
  const main = Object.entries(comptes).reduce((n, [r, k]) => n + (regles[r] ? 0 : k), 0);
  return { total, main, auto: total - main, minutes: (total - main) * MINUTES, comptes };
}

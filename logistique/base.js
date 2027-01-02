// La base de données de l'outil : les tables, leurs liens, d'où viennent les lignes, les contrôles du matin et quelques questions.
// Les lignes sont celles que les autres vues affichent déjà. Le SQL est écrit en clair, et les tests le font tourner dans une vraie base.
// Aucun code d'affichage.
import * as j from './journee.js';
import { ecarts, lignes as lignesDeProduction, matieres } from './metiers.js';
import { commandes as choixCanettes } from './operation.js';
import { cas, causes, motifs, passage, regleProposee, regles } from './pilotage.js';
import { gamme, iso, prevision, suivi, versions } from './suivi.js';
import { brasserie } from './brasserie.js';
import { heure, horaires } from './equipe.js';
import { causeDe, journal as actionsDuJournal, siteDe, toutLeJournal } from './journal.js';
import { ordrePostes, postes } from './postes.js';

const nombre = (n) => Math.round(n);
// ---------- Ce qui ne change presque pas ----------
const formatDe = { 'pack de 12': 'canettes', présentoir: 'presentoirs', 'pack de 6': 'bouteilles', fût: 'futs', 'caisse consignée': 'bouteilles' };
const produits = [
  ...Object.entries(j.produits).map(([id, nom]) => { const [biere, format] = nom.split(', '); return { produit: id, biere, format, kg_palette: j.familles[formatDe[format]].kilos, fin_de_vente: id.startsWith('foot') ? '2027-07-18' : null }; }),
  { produit: 'ete12', biere: 'Blonde édition été', format: 'pack de 12', kg_palette: null, fin_de_vente: '2027-09-05' },
];
const sites = [
  ...brasserie.brasseries.map((b) => ({ site: b.id, nom: b.nom, type: 'brasserie', camions_max: null })),
  ...j.entrepots.map((e) => ({ site: e.id, nom: e.nom, type: 'entrepôt', camions_max: j.LIMITE_QUAI })),
];
const clients = j.clients.map((nom, i) => ({ client: i + 1, nom }));

// ---------- Ce qui arrive chaque nuit ----------
const decides = Object.fromEntries(j.allouer(j.TOUTES).map((c) => [c.id, c]));
const commandes = j.commandes.map((c) => ({ commande: c.id, entrepot: c.entrepot, client: j.clients.indexOf(c.client) + 1, recue_le: iso(0), manque: decides[c.id].manque }));
const lignes = j.commandes.flatMap((c) => c.lignes.map((l, i) => ({ commande: c.id, ligne: i + 1, produit: l.produit, palettes: l.palettes })));
const matin = j.stockDuMatin();
// Dans le suivi, la classique et l'édition en pack de 12 sont comptées ensemble. Ici, l'édition a sa ligne, sans limite à elle : l'opération doit la finir à zéro.
const stocks = j.entrepots.flatMap((e) => gamme(e.id).flatMap((p) => {
  const s = suivi(e.id, p), edition = p === 'blonde12' ? matin[e.id].foot12 : 0;
  return [{ entrepot: e.id, produit: p, palettes: s.jours.find((d) => d.i === 0).stock - edition, securite: s.securite, maxi: s.maxi }, ...(edition ? [{ entrepot: e.id, produit: 'foot12', palettes: edition, securite: null, maxi: null }] : [])];
}));
const previsions = j.entrepots.flatMap((e) => gamme(e.id).flatMap((p) => versions.flatMap((v) => [24, 25, 26, 27, 28, 29, 30].map((s) => ({ entrepot: e.id, produit: p, semaine: s, version: v, palettes: nombre(prevision(e.id, p, s, v)) })))));
const production = lignesDeProduction.flatMap((l) => l.jours.map((d) => ({ ligne: `${l.nom}, ${l.site}`, jour: iso(d.i), prevu: d.plan, sorti: d.sorti })));
const camions = j.trajets.flatMap((t) => j.charger(t.de, t.vers, j.TOUTES).map((c, n) => ({ camion: `${t.de.slice(0, 3)}-${t.vers.slice(0, 3)}-${n + 1}`, depart: t.de, arrivee: t.vers, palettes: c.palettes, tonnes: c.tonnes })));
const livraisons = [...matieres.map((m) => ({ matiere: m.nom, promise: iso(m.promise), attendue: iso(m.prochaine), jours_de_stock: m.tient })), { matiere: 'Canettes football', promise: iso(-5), attendue: iso(2), jours_de_stock: 0 }];

// ---------- Ce que l'équipe écrit ----------
const ruptures = passage.flatMap((l, i) => l.map((n, k) => ({ motif_note: motifs[i], cause_trouvee: causes[k], commandes: n })).filter((x) => x.commandes));
const passees = [
  { jour: iso(-7), qui: 'Responsable des stocks', sujet: 'Tirelire, 12 palettes de blonde', choix: 'Livrer en deux fois' },
  { jour: iso(-6), qui: 'Approvisionneur', sujet: 'Retard des canettes football', choix: 'Mail rangé, aucune alerte prévue' },
  { jour: iso(-4), qui: 'Ordonnanceur', sujet: 'Semaine 23, ligne canettes', choix: 'Football décalé à vendredi' },
  { jour: iso(-1), qui: 'Chef de quai', sujet: 'Bordeaux, 34 camions pour 30 places', choix: '4 camions repoussés' },
];
// Ce que le visiteur a décidé devient des lignes, tout de suite.
export function decisions(etat = {}) {
  const ici = (sujet, choix) => ({ jour: iso(0), qui: 'Vous', sujet, choix }), o = etat.operation;
  return [ // le plus récent en haut
    ...cas.filter((c) => c.id in (etat.decisions ?? {})).map((c) => ici(`${c.client}, ${c.demande} palettes`, c.options[etat.decisions[c.id]].t)),
    ...cas.filter((c) => c.id in (etat.pistes ?? {})).map((c) => ici(`Comité : ${causes[c.cause].toLowerCase()}`, c.pistes.find((p) => p.id === etat.pistes[c.id]).t)),
    ...(etat.alerte ? [ici('Manuel, nouvelle règle', regleProposee.nom)] : []),
    ...regles.filter((r) => etat.regles && !etat.regles[r.id]).map((r) => ici(`Manuel : ${r.nom}`, 'Règle coupée')),
    ...(o?.decidee ? [ici('Édition football, fin sur la ligne', `Semaine ${o.arret}`), ici('Édition football, canettes', choixCanettes.find((c) => c.id === o.commande).nom)] : []),
    ...(etat.reprises ?? []).map((id) => { const a = actionsDuJournal.find((x) => x.id === id); return ici(`Journal : ${a.t.toLowerCase()}`, `Essayer aussi à ${siteDe[a.essayer]}`); }),
    ...(etat.ecarts ?? []).map((x) => ici(`Écart signalé : ${x.quoi}, ${x.ou}`, x.raison)),
    ...[...passees].reverse(),
  ];
}
const manuel = (etat) => [...regles.map((r) => ({ regle: r.id, etape: r.etape, nom: r.nom, active: etat.regles?.[r.id] === false ? 'non' : 'oui' })), { regle: regleProposee.id, etape: regleProposee.etape, nom: regleProposee.nom, active: etat.alerte ? 'oui' : 'à valider' }];

// Ce que chaque métier publie : le même fichier part dans SAP et reste ici, avec son heure.
const plans = (etat) => { const h = horaires('maintenant'); return ordrePostes.map((id) => ({ plan: id, metier: brasserie.etapes[id].metier, fichier: postes[id].sortie.fichier, lignes: postes[id].sortie.lignes(etat).length, heure: heure(h[id].fin), etat: etat.plans?.[id]?.publie ? 'publié' : 'à relire' })); };
const journal = (etat) => toutLeJournal(etat).map((a) => ({ action: a.t, site: a.de, avec: a.avec.map((x) => siteDe[x]).join(', '), cause: causeDe(a), metier: a.qui, etat: a.etat === 'fait' ? 'terminé' : a.etat === 'cours' ? 'en cours' : 'à faire', pour: a.pour }));

// ---------- Les tables ----------
// famille : fixe, nuit, equipe. source : d'où viennent les lignes. liens : la colonne qui mène à une autre table.
const definitions = [
  { id: 'produits', famille: 'fixe', dit: 'Ce qu’on vend, et ce que pèse une palette.', source: 'gestion', lignes: () => produits, liens: {} },
  { id: 'sites', famille: 'fixe', dit: 'Trois brasseries, cinq entrepôts, et ce que chacun peut charger.', source: 'gestion', lignes: () => sites, liens: {} },
  { id: 'clients', famille: 'fixe', dit: 'Les centrales d’achat.', source: 'gestion', lignes: () => clients, liens: {} },
  { id: 'commandes', famille: 'nuit', dit: 'Une ligne par camion demandé, et ce qui manque.', source: 'gestion', lignes: () => commandes, liens: { entrepot: 'sites', client: 'clients' } },
  { id: 'lignes', famille: 'nuit', dit: 'Le détail de chaque commande.', source: 'gestion', lignes: () => lignes, liens: { commande: 'commandes', produit: 'produits' } },
  { id: 'stocks', famille: 'nuit', dit: 'Ce qu’il y a au sol ce matin, et les limites.', source: 'entrepots', lignes: () => stocks, liens: { entrepot: 'sites', produit: 'produits' } },
  { id: 'previsions', famille: 'nuit', dit: 'Toutes les versions sont gardées. On voit donc ce qui a changé.', source: 'prevision', lignes: () => previsions, liens: { entrepot: 'sites', produit: 'produits' } },
  { id: 'production', famille: 'nuit', dit: 'Prévu et sorti, ligne par ligne, jour par jour.', source: 'atelier', lignes: () => production, liens: {} },
  { id: 'camions', famille: 'nuit', dit: 'Les camions construits pour demain.', source: 'outil', lignes: () => camions, liens: { depart: 'sites', arrivee: 'sites' } },
  { id: 'livraisons', famille: 'nuit', dit: 'La date promise par le fournisseur, et la date annoncée.', source: 'fournisseur', lignes: () => livraisons, liens: {} },
  { id: 'plans', famille: 'equipe', dit: 'Le plan de chaque métier, prêt à partir dans SAP. Tout le monde voit la même version.', source: 'equipe', lignes: plans, liens: {} },
  { id: 'journal', famille: 'equipe', dit: 'Les actions ouvertes par les huit sites, et qui y travaille.', source: 'equipe', lignes: journal, liens: { site: 'sites' } },
  { id: 'regles', famille: 'equipe', dit: 'Le manuel, lu par l’outil.', source: 'equipe', lignes: manuel, liens: {} },
  { id: 'decisions', famille: 'equipe', dit: 'Qui a décidé quoi, et quand. Vos choix dans cette démo sont en haut.', source: 'equipe', lignes: decisions, liens: {} },
  { id: 'ruptures', famille: 'equipe', dit: 'Le motif noté dans l’urgence, et la cause trouvée après.', source: 'equipe', lignes: () => ruptures, liens: {} },
  { id: 'ecarts', famille: 'equipe', dit: 'Ce que l’équipe a vu de travers dans l’outil, et ce qu’on a changé.', source: 'equipe', lignes: () => ecarts.map((e) => ({ semaine: e.s, vu: e.vu, corrige: e.fait })), liens: {} },
];
export const familles = { fixe: 'Ce qui ne change presque pas', nuit: 'Ce qui arrive chaque nuit', equipe: 'Ce que l’équipe écrit' };
export const tables = (etat = {}) => definitions.map((t) => ({ ...t, lignes: t.lignes(etat) }));

// Les heures sont celles de la dernière mise à jour, ce mardi 8 juin.
export const sources = {
  gestion: { nom: 'SAP, le logiciel de gestion', quand: 'Ce matin, 5 h 10', comment: 'Lu chaque nuit' },
  entrepots: { nom: 'Le logiciel des entrepôts', quand: 'Ce matin, 7 h 45', comment: 'Lu toutes les heures' },
  atelier: { nom: 'La base de la production', quand: 'Ce matin, 6 h', comment: 'Lue à chaque équipe' },
  prevision: { nom: 'Le fichier de prévision', quand: 'Hier, 9 h 30', comment: 'Déposé chaque lundi' },
  fournisseur: { nom: 'Les mails des fournisseurs', quand: 'Hier, 16 h 20', comment: 'Saisis à la main', main: true },
  outil: { nom: 'L’outil lui-même', quand: 'Ce matin, 7 h 50', comment: 'Calculé avec les règles' },
  equipe: { nom: 'L’équipe', quand: 'En direct', comment: 'Écrit en décidant' },
};

// ---------- Interroger ----------
const grouper = (l, cle, val) => { const m = new Map(); for (const x of l) m.set(cle(x), (m.get(cle(x)) ?? 0) + val(x)); return [...m]; };
const nomDe = (t, id, col, rend) => t.find((x) => x[col] === id)?.[rend];
const tri = (...cles) => (a, b) => { for (const [k, sens] of cles) { if (a[k] < b[k]) return -sens; if (a[k] > b[k]) return sens; } return 0; };

// Chaque question : la phrase, la requête, et le même calcul ici, pour l'afficher sans base. Le test compare les deux.
export const questions = [
  {
    id: 'bas', t: 'Quels produits sont sous leur stock de sécurité ?', voir: ['Voir le stock jour par jour', 'flux/allocation'],
    sql: `SELECT sites.nom AS entrepot, produits.biere, produits.format,
       stocks.palettes, stocks.securite
FROM stocks
JOIN sites    ON sites.site = stocks.entrepot
JOIN produits ON produits.produit = stocks.produit
WHERE stocks.palettes < stocks.securite
ORDER BY 1.0 * stocks.palettes / stocks.securite, entrepot`,
    faire: () => stocks.filter((s) => s.securite !== null && s.palettes < s.securite).map((s) => ({ entrepot: nomDe(sites, s.entrepot, 'site', 'nom'), biere: nomDe(produits, s.produit, 'produit', 'biere'), format: nomDe(produits, s.produit, 'produit', 'format'), palettes: s.palettes, securite: s.securite, r: s.palettes / s.securite })).sort(tri(['r', 1], ['entrepot', 1])).map(({ r, ...x }) => x),
    dit: (l) => `${l.length} produits sont trop bas. ${l[0].entrepot} passe en premier : ${l[0].biere.toLowerCase()}, ${l[0].format}.`,
  },
  {
    id: 'cause', t: 'D’où viennent vraiment les ruptures ?', voir: ['Remonter une rupture', 'enquete/girouette'],
    sql: `SELECT cause_trouvee, SUM(commandes) AS commandes
FROM ruptures
GROUP BY cause_trouvee
ORDER BY commandes DESC, cause_trouvee`,
    faire: () => grouper(ruptures, (x) => x.cause_trouvee, (x) => x.commandes).map(([cause_trouvee, n]) => ({ cause_trouvee, commandes: n })).sort(tri(['commandes', -1], ['cause_trouvee', 1])),
    dit: (l) => `D’abord : ${l[0].cause_trouvee.toLowerCase()}, avec ${l[0].commandes} commandes. Ce n’est pas le motif qu’on note dans l’urgence.`,
  },
  {
    id: 'change', t: 'Qu’est-ce qui a changé dans la prévision depuis lundi dernier ?', voir: ['Voir la prévision', 'flux/prevision'],
    sql: `SELECT n.entrepot, n.produit, n.semaine,
       a.palettes AS avant, n.palettes AS maintenant
FROM previsions AS n
JOIN previsions AS a
  ON a.entrepot = n.entrepot AND a.produit = n.produit
 AND a.semaine = n.semaine AND a.version = 22
WHERE n.version = 23
ORDER BY ABS(n.palettes - a.palettes) DESC, n.entrepot, n.produit, n.semaine
LIMIT 5`,
    faire: () => { const a = new Map(previsions.filter((x) => x.version === 22).map((x) => [`${x.entrepot}|${x.produit}|${x.semaine}`, x.palettes])); return previsions.filter((x) => x.version === 23).map((x) => { const avant = a.get(`${x.entrepot}|${x.produit}|${x.semaine}`); return { entrepot: x.entrepot, produit: x.produit, semaine: x.semaine, avant, maintenant: x.palettes, e: Math.abs(x.palettes - avant) }; }).sort(tri(['e', -1], ['entrepot', 1], ['produit', 1], ['semaine', 1])).slice(0, 5).map(({ e, ...x }) => x); },
    dit: (l) => `Le plus gros changement : ${nomDe(sites, l[0].entrepot, 'site', 'nom')}, semaine ${l[0].semaine}, de ${l[0].avant.toLocaleString('fr-FR')} à ${l[0].maintenant.toLocaleString('fr-FR')} palettes.`,
  },
  {
    id: 'ligne', t: 'Quelle ligne tient le moins son plan ?', voir: ['Voir la production', 'flux/production'],
    sql: `SELECT ligne, SUM(prevu) AS prevu, SUM(sorti) AS sorti,
       ROUND(100.0 * SUM(sorti) / SUM(prevu)) AS pour_cent
FROM production
WHERE sorti IS NOT NULL
GROUP BY ligne
ORDER BY 1.0 * SUM(sorti) / SUM(prevu)
LIMIT 3`,
    faire: () => { const p = production.filter((x) => x.sorti !== null), s = new Map(grouper(p, (x) => x.ligne, (x) => x.sorti)); return grouper(p, (x) => x.ligne, (x) => x.prevu).map(([ligne, prevu]) => ({ ligne, prevu, sorti: s.get(ligne), pour_cent: Math.round((100 * s.get(ligne)) / prevu), r: s.get(ligne) / prevu })).sort(tri(['r', 1])).slice(0, 3).map(({ r, ...x }) => x); },
    dit: (l) => `${l[0].ligne} : ${l[0].pour_cent} % du plan, sur les jours passés.`,
  },
  {
    id: 'client', t: 'Quel client commande le plus aujourd’hui ?', voir: ['Voir les 150 commandes', 'flux/allocation'],
    sql: `SELECT clients.nom AS client, COUNT(DISTINCT commandes.commande) AS camions,
       SUM(lignes.palettes) AS palettes
FROM lignes
JOIN commandes ON commandes.commande = lignes.commande
JOIN clients   ON clients.client = commandes.client
GROUP BY clients.nom
ORDER BY palettes DESC`,
    faire: () => { const c = new Map(commandes.map((x) => [x.commande, x.client])); return grouper(lignes, (x) => c.get(x.commande), (x) => x.palettes).map(([id, palettes]) => ({ client: nomDe(clients, id, 'client', 'nom'), camions: commandes.filter((x) => x.client === id).length, palettes })).sort(tri(['palettes', -1])); },
    dit: (l) => `${l[0].client}, avec ${l[0].camions} camions et ${l[0].palettes.toLocaleString('fr-FR')} palettes.`,
  },
];

// Les contrôles du matin. Une ligne trouvée, c'est une ligne à regarder avant de faire confiance au reste.
export const controles = [
  { id: 'inconnu', t: 'Une commande pour un produit inconnu', table: 'lignes', sql: 'SELECT * FROM lignes WHERE produit NOT IN (SELECT produit FROM produits)', trouve: () => lignes.filter((l) => !produits.some((p) => p.produit === l.produit)) },
  { id: 'negatif', t: 'Un stock négatif', table: 'stocks', sql: 'SELECT * FROM stocks WHERE palettes < 0', trouve: () => stocks.filter((s) => s.palettes < 0) },
  { id: 'lourd', t: 'Un camion au-dessus de 24 tonnes', table: 'camions', sql: 'SELECT * FROM camions WHERE tonnes > 24', trouve: () => camions.filter((c) => c.tonnes > j.TONNES) },
  { id: 'poids', t: 'Un produit sans poids', table: 'produits', sql: 'SELECT * FROM produits WHERE kg_palette IS NULL', trouve: () => produits.filter((p) => p.kg_palette === null), dit: 'L’édition été arrive. Sans son poids, l’outil ne peut pas remplir un camion : à demander à l’entrepôt.' },
  { id: 'quai', t: 'Un entrepôt au-dessus de sa limite', table: 'commandes', sql: 'SELECT sites.nom, COUNT(*) AS camions FROM commandes JOIN sites ON sites.site = commandes.entrepot GROUP BY sites.nom, sites.camions_max HAVING COUNT(*) > sites.camions_max', trouve: () => sites.filter((s) => s.camions_max).map((s) => ({ nom: s.nom, camions: commandes.filter((c) => c.entrepot === s.site).length, m: s.camions_max })).filter((x) => x.camions > x.m).map(({ m, ...x }) => x), dit: 'Bordeaux attend 33 camions pour 30 places. Trois passent à demain.' },
  { id: 'retard', t: 'Une livraison annoncée en retard', table: 'livraisons', sql: 'SELECT * FROM livraisons WHERE attendue > promise', trouve: () => livraisons.filter((l) => l.attendue > l.promise), dit: 'Les canettes football arrivent jeudi, une semaine après la date promise.' },
];

// Le contenu d'une table dans un fichier que n'importe quel tableur ouvre.
export function csv(lignes) {
  if (!lignes.length) return '';
  const champ = (v) => (v === null || v === undefined ? '' : /[";\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : typeof v === 'number' ? String(v).replace('.', ',') : String(v));
  const tetes = Object.keys(lignes[0]);
  return [tetes.join(';'), ...lignes.map((l) => tetes.map((t) => champ(l[t])).join(';'))].join('\r\n');
}

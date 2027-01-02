// La démo logistique doit se tenir : mêmes sites partout, mêmes totaux partout, et chaque combinaison de règles reste vraie.
import test from 'node:test';
import assert from 'node:assert/strict';
import { brasserie as b } from '../logistique/brasserie.js';
import * as j from '../logistique/journee.js';
import * as p from '../logistique/pilotage.js';

const somme = (l) => l.reduce((a, x) => a + x, 0);
const regles = Object.keys(j.TOUTES);
// Les 256 façons de couper ou de garder les huit règles.
const combinaisons = Array.from({ length: 2 ** regles.length }, (_, n) => Object.fromEntries(regles.map((r, i) => [r, !(n & (1 << i))])));

test('chaque produit se vend dans un format connu, et les sites sont les mêmes partout', () => {
  const formats = new Set(b.formats.map((f) => f.id));
  for (const x of b.bieres) for (const f of x.en) assert.ok(formats.has(f), `${x.nom} ${f}`);
  assert.deepEqual(j.entrepots.map((e) => e.nom), b.entrepots.map((e) => e.nom));
  assert.deepEqual(Object.keys(j.besoins).sort(), b.brasseries.map((s) => s.id).sort());
  for (const v of Object.values(j.besoins)) assert.deepEqual(Object.keys(v).sort(), j.entrepots.map((e) => e.id).sort());
});

test('la journée : 30 camions par entrepôt en moyenne, et trois commandes à décider', () => {
  assert.equal(j.commandes.length, 150);
  assert.equal(j.commandes.length / j.entrepots.length, j.LIMITE_QUAI);
  const c = j.allouer(j.TOUTES);
  assert.deepEqual(c.filter((x) => x.statut === 'decider').map((x) => x.cas).sort(), p.cas.map((x) => x.id).sort());
  for (const cas of p.cas) {
    const x = c.find((y) => y.cas === cas.id);
    assert.equal(x.manque, cas.manque, cas.id);
    assert.equal(cas.demande - cas.dispo, cas.manque);
    assert.equal(x.client, cas.client);
    assert.equal(j.entrepots.find((e) => e.id === x.entrepot).nom, cas.entrepot);
  }
});

test('couper des règles renvoie des cas à la main, sans jamais créer de rupture', () => {
  for (const r of combinaisons) {
    const c = j.allouer(r), x = j.bilan(r);
    assert.equal(c.length, 150);
    assert.equal(c.filter((y) => y.statut === 'decider').length, 3);
    assert.equal(c.some((y) => y.statut === 'main'), !(r.region && r.edition && r.date && r.arrivage));
    assert.equal(x.main + x.auto, x.total);
    assert.equal(x.main, somme(regles.filter((k) => !r[k]).map((k) => x.comptes[k])));
  }
  for (const [r, n] of Object.entries(j.compter())) assert.ok(n > 0, `la règle ${r} ne sert à rien`);
});

test('les camions : rien ne se perd, et la règle des 24 tonnes tient', () => {
  for (const t of j.trajets) for (const poids of [true, false]) for (const melange of [true, false]) {
    const camions = j.charger(t.de, t.vers, { poids, melange }), nom = `${t.de} ${t.vers} ${poids} ${melange}`;
    for (const [f, q] of Object.entries(j.besoins[t.de][t.vers])) assert.equal(somme(camions.map((c) => c.contenu[f] ?? 0)), q, nom);
    assert.ok(camions.every((c) => c.palettes > 0 && c.palettes <= j.PLACES), nom);
    if (poids) assert.ok(camions.every((c) => c.tonnes <= j.TONNES && !c.refuse), nom);
  }
  // Ce que la vue raconte sur son premier trajet.
  const lyon = (r) => j.charger('strasbourg', 'lyon', { ...j.TOUTES, ...r });
  assert.ok(lyon({ melange: false }).length > lyon({}).length);
  assert.ok(lyon({ poids: false }).every((c) => c.refuse));
});

test('les transporteurs : chaque refus trouve une suite', () => {
  const t = j.transport;
  assert.equal(t.auSuivant + t.prixDuJour, t.refus);
  assert.equal(t.trajets, j.commandes.length);
  assert.ok(t.retoursPleins < t.trajets);
});

test('les motifs et les causes comptent les mêmes commandes que le taux de service', () => {
  const total = somme(p.incompletes.slice(-4).map((s) => s.n));
  assert.equal(somme(p.passage.flat()), total);
  assert.equal(p.passage.length, p.motifs.length);
  for (const l of p.passage) assert.equal(l.length, p.causes.length);
  for (const c of p.cas) {
    const parCause = somme(p.passage.map((l) => l[c.cause]));
    assert.ok(c.constat.startsWith(`${parCause} commandes incomplètes sur ${total} `), c.id);
    assert.ok(p.passage[p.motifs.indexOf(c.note)][c.cause] > 0, c.id); // le motif noté mène bien à cette cause
  }
});

test('chaque enquête part de la commande et finit ailleurs, un outil différent à chaque pas', () => {
  for (const c of p.cas) {
    assert.equal(c.pas[0].etape, 'allocation');
    assert.ok(c.pas.every((x) => b.etapes[x.etape] && p.outils[x.outil]), c.id);
    assert.equal(new Set(c.pas.map((x) => x.outil)).size, c.pas.length, c.id);
    assert.equal(c.options.length, 3);
    assert.equal(c.pistes.length, 3);
  }
});

test('le manuel décrit exactement les règles que le calcul applique', () => {
  assert.deepEqual(p.regles.map((r) => r.id).sort(), [...regles].sort());
  for (const r of [...p.regles, p.regleProposee]) assert.ok(b.etapes[r.etape], r.id);
  for (const e of Object.keys(p.etatDuFlux)) assert.ok(b.etapes[e], e);
});

test('les projets et les mesures suivent le calendrier', () => {
  for (const x of p.projets) {
    assert.deepEqual([...x.temps].sort((a, c) => a - c), x.temps);
    assert.ok(p.causes[x.cause], x.nom);
  }
  for (const a of p.actions) {
    assert.equal(a.valeurs.length, 8);
    assert.ok(a.depuis + 4 <= p.AUJOURDHUI, `${a.nom} : pas encore quatre semaines de mesure`);
  }
  // La mesure du point du matin reprend le taux de service, semaine par semaine.
  const point = p.actions.find((a) => a.id === 'point');
  assert.deepEqual(point.valeurs, p.incompletes.filter((s) => s.semaine >= point.depuis - 4 && s.semaine < point.depuis + 4).map((s) => s.n));
  assert.equal(p.effet(p.actions.find((a) => a.id === 'futs')).ecart, 0);
});

test('les dates tombent juste', () => {
  const jour = (m, d) => new Date(Date.UTC(2027, m - 1, d)).getUTCDay();
  assert.deepEqual([jour(6, 8), jour(6, 2), jour(6, 7), jour(6, 11), jour(6, 15), jour(5, 24)], [2, 3, 1, 5, 2, 1]);
});

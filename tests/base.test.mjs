// La base : les requêtes affichées sont de vraies requêtes, et elles donnent ce que l'écran montre.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as b from '../logistique/base.js';
import * as j from '../logistique/journee.js';
import * as v from '../logistique/vente.js';
import { brasserie } from '../logistique/brasserie.js';
import { gamme, HORIZON, suivi } from '../logistique/suivi.js';
import { cas } from '../logistique/pilotage.js';

const tables = b.tables({}), trouver = (l, id) => l.find((t) => t.id === id);
const sqlite = await import('node:sqlite').catch(() => null); // absent de certaines versions de Node : le test est alors sauté

test('chaque lien mène à une ligne qui existe', () => {
  for (const t of tables) {
    assert.ok(b.sources[t.source] && b.familles[t.famille] && t.lignes.length, t.id);
    const cols = Object.keys(t.lignes[0]);
    for (const l of t.lignes) assert.deepEqual(Object.keys(l), cols, t.id);
    for (const [c, vers] of Object.entries(t.liens)) {
      const cible = trouver(tables, vers), cle = Object.keys(cible.lignes[0])[0], connus = new Set(cible.lignes.map((l) => l[cle]));
      for (const l of t.lignes) assert.ok(l[c] === null || connus.has(l[c]), `${t.id}.${c} = ${l[c]}`);
    }
  }
});

test('la base contient la journée, sans rien oublier', () => {
  assert.equal(trouver(tables, 'commandes').lignes.length, j.commandes.length);
  const total = (l) => l.reduce((a, x) => a + x, 0);
  for (const e of j.entrepots) assert.equal(total(trouver(tables, 'stocks').lignes.filter((l) => l.entrepot === e.id).map((l) => l.palettes)), total(gamme(e.id).map((p) => suivi(e.id, p).jours[HORIZON].stock)), e.nom);
});

test('les requêtes SQL donnent les réponses affichées', { skip: !sqlite }, () => {
  const db = new sqlite.DatabaseSync(':memory:');
  for (const t of tables) {
    const c = Object.keys(t.lignes[0]), ajout = (db.exec(`CREATE TABLE ${t.id} (${c.join(', ')})`), db.prepare(`INSERT INTO ${t.id} VALUES (${c.map(() => '?').join(', ')})`));
    db.exec('BEGIN'); for (const l of t.lignes) ajout.run(...c.map((k) => l[k])); db.exec('COMMIT');
  }
  const lire = (sql) => db.prepare(sql).all().map((l) => ({ ...l }));
  for (const q of b.questions) { const r = q.faire(); assert.ok(r.length, q.t); assert.deepEqual(lire(q.sql), r, q.t); assert.ok(!/undefined|NaN|null/.test(q.dit(r)), q.t); }
  for (const c of b.controles) assert.deepEqual(lire(c.sql), c.trouve(), c.t);
});

test('les choix du visiteur s’écrivent dans le journal', () => {
  const avant = b.decisions({}).length, apres = b.decisions({ decisions: { [cas[0].id]: 0 }, operation: { arret: 27, commande: 2, decidee: true } });
  assert.equal(apres.length, avant + 3); assert.ok(apres.every((d, k) => (d.qui === 'Vous') === k < 3));
  assert.equal(b.decisions({ operation: { arret: 27, commande: 2, decidee: false } }).length, avant);
});

test('l’export se relit dans un tableur français', () => {
  const t = b.csv([{ a: 1.5, b: 'deux; trois', c: null }, { a: 2, b: 'dit "non"', c: 'x' }]).split('\r\n');
  assert.deepEqual(t.slice(0, 3), ['a;b;c', '1,5;"deux; trois";', '2;"dit ""non""";x']);
});

const vues = new Set(['contexte', 'pilotage', 'journee', 'operation', 'manuel', 'projets', 'donnees', 'enquete', 'vous', ...Object.keys(brasserie.etapes).map((e) => `flux/${e}`), ...cas.map((c) => `enquete/${c.id}`), ...tables.map((t) => `donnees/${t.id}`)]);
test('« Et chez vous ? » : chaque question mène quelque part, et le calcul se refait de tête', () => {
  assert.equal(new Set(v.sujets.map((s) => s.vue)).size, v.sujets.length, 'une seule question par vue');
  for (const s of v.sujets) { assert.ok(vues.has(s.vue), s.vue); assert.ok(vues.has(s.voir[1]), s.voir[1]); assert.deepEqual(s.reponses.map(([, p]) => p), [2, 1, 0], s.id); }
  for (const q of b.questions) assert.ok(vues.has(q.voir[1]), q.voir[1]);
  assert.deepEqual(v.retenus({}), []);
  assert.deepEqual(v.retenus({ refait: 1, outils: 0, cause: 2 }).map((s) => s.id), ['outils', 'refait']);
  assert.deepEqual(v.compte({ transferts: 5, camion: 400, heures: 2 }), { euros: 96000, jours: 63 });
  for (const c of Object.values(v.calcul)) assert.ok(c.choix.includes(c.depart), c.t);
  const r = v.resume({ refait: 0 }, { transferts: 0, camion: 200, heures: 1 }, 'https://ada-s.com/rdv');
  assert.ok(r.includes('1. Le logiciel ne connaît pas le terrain') && r.includes('https://ada-s.com/rdv') && !/undefined|NaN/.test(r));
});

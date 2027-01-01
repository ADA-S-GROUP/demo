// Toutes les combinaisons de règles doivent donner une liste juste, et couper une règle doit se voir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scenario as sc } from '../logistique/scenario.js';
import { texteDe } from '../moteur/rendu.js';

const etats = [];
for (let n = 0; n < 2 ** sc.regles.length; n++) etats.push(Object.fromEntries(sc.regles.map((r, i) => [r.id, Boolean(n & (1 << i))])));
const ligne = (e, id) => sc.ruptures(e).find((r) => r.id === id);

test('la liste du matin : six ruptures sur 45 stocks, les plus urgentes d’abord', () => {
  const l = sc.ruptures(sc.depart);
  assert.equal(sc.references.length * Object.keys(sc.depots).length, 45);
  assert.equal(l.length, 6);
  assert.deepEqual(l.map((r) => r.jour), [0, 0, 1, 2, 3, 4]);
  assert.ok(l[0].manque > l[1].manque);
  for (const r of l) assert.ok(r.cause && r.manque > 0 && r.besoin >= r.manque, r.id);
  assert.deepEqual(new Set(l.map((r) => r.proposition.type)), new Set(['deplacer', 'attendre', 'commander']));
});

test('chaque phrase cite une ligne qui existe, et jamais une règle coupée', () => {
  for (const e of etats) {
    const lues = sc.lecture(e);
    for (const [id, l] of Object.entries(lues)) for (const x of l) assert.ok(sc.sources[id].fichier.lignes.some((y) => y.id === x), `${id}.${x}`);
    for (const r of sc.ruptures(e)) {
      const segs = [...r.proposition.titre, ...r.proposition.texte];
      assert.ok(!/undefined|null|NaN|\[object| {2}/.test(texteDe(segs)), texteDe(segs));
      for (const s of segs) if (s.src && !r.disparue) {
        assert.ok(lues[s.src].includes(s.l));
        assert.ok(e[s.l] !== false, `${s.l} citée mais coupée`);
      }
    }
  }
});

test('règle de livraison coupée : la proposition devient impossible, et seulement là', () => {
  for (const e of etats) for (const r of sc.ruptures(e)) {
    assert.equal(Boolean(r.proposition.impossible), !e.hayon && r.id === 'mate.ouest', r.id);
  }
  assert.equal(ligne({ hayon: true, qualite: true }, 'mate.ouest').proposition.type, 'deplacer');
  assert.equal(ligne({ hayon: false, qualite: true }, 'mate.ouest').proposition.type, 'direct');
});

test('règle du stock bloqué coupée : la rupture sort de la liste, et on le dit', () => {
  for (const e of etats) {
    const l = sc.ruptures(e);
    assert.equal(l.length, 6);
    assert.deepEqual(l.filter((r) => r.disparue).map((r) => r.id), e.qualite ? [] : ['colle.sud']);
  }
});

test('un dépôt qui cède des palettes ne se met pas en rupture', () => {
  for (const r of sc.ruptures(sc.depart)) if (r.proposition.type === 'deplacer') {
    const [stock, parJour] = r.ref[r.proposition.depuis];
    assert.ok(stock - r.proposition.q - 5 * parJour >= 2 * parJour, r.id);
  }
});

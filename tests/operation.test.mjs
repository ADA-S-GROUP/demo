// L'opération football : chaque palette et chaque canette se retrouve, quel que soit le choix.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as j from '../logistique/journee.js';
import * as o from '../logistique/operation.js';
import { tables } from '../logistique/base.js';
import { lundi } from '../logistique/suivi.js';
import { brasserie } from '../logistique/brasserie.js';

const tous = o.arrets.flatMap((arret) => o.commandes.map((c) => ({ arret, commande: c.id })));
const somme = (l) => l.reduce((a, x) => a + x, 0);

test('ce matin, l’opération part des stocks que montrent les autres écrans', () => {
  const base = tables({}).find((t) => t.id === 'stocks').lignes, france = new Set(j.entrepots.filter((e) => !e.consigne).map((e) => e.id));
  const de = (...produits) => somme(base.filter((l) => france.has(l.entrepot) && produits.includes(l.produit)).map((l) => l.palettes));
  assert.deepEqual(o.cematin, { football: de('foot12', 'footppd'), classique: de('blonde12') });
  const p = o.operation().pts.find((x) => x.s === o.AUJOURDHUI);
  assert.deepEqual([p.football, p.classique], [o.cematin.football, o.cematin.classique]);
});

test('les douze choix : rien ne se perd, rien n’apparaît', () => {
  for (const c of tous) {
    const { pts, solder, canettes, perdu, retour, prise } = o.operation(c), nom = JSON.stringify(c);
    for (let k = 0; k + 1 < pts.length; k++) {
      const [a, b] = [pts[k], pts[k + 1]];
      assert.equal(b.football, a.football + a.sortiF - a.venduF, `${nom} football S${a.s}`);
      assert.equal(b.classique, a.classique + a.sortiC - a.venduC, `${nom} classique S${a.s}`);
      assert.equal(b.canettes, a.canettes + a.recu - a.sortiF, `${nom} canettes S${a.s}`);
    }
    for (const p of pts) {
      for (const v of ['football', 'classique', 'canettes', 'sortiF', 'sortiC', 'venduF', 'venduC']) assert.ok(p[v] >= 0, `${nom} ${v} S${p.s}`);
      assert.ok(p.sortiF + p.sortiC <= o.CADENCE, `${nom} ligne S${p.s}`);
      assert.equal(p.manque, 0, `${nom} : la classique ne manque jamais`);
      assert.equal(p.venduF + p.venduC, p.demande);
      if (p.s > c.arret) assert.equal(p.sortiF, 0, `${nom} : plus de football après l’arrêt`);
    }
    assert.equal(perdu, solder + canettes);
    assert.equal(somme(pts.filter((p) => p.s >= o.AUJOURDHUI).map((p) => p.sortiF)) + canettes, o.retard.palettes + prise, `${nom} : chaque canette est remplie ou reste vide`);
    assert.ok(retour.jour > 0 && retour.jour <= lundi(c.arret + 1));
  }
});

test('le conseil tient jusqu’à la finale, et laisse moins de restes que les autres fins complètes', () => {
  const r = tous.map((c) => ({ ...c, ...o.operation(c) })), bon = r.find((x) => x.arret === o.conseil.arret && x.commande === o.conseil.commande);
  assert.ok(bon.jusquaLaFinale); assert.equal(bon.canettes, 0);
  for (const x of r.filter((y) => y.jusquaLaFinale && y !== bon)) assert.ok(x.perdu > bon.perdu);
  const prevu = r.find((x) => x.arret === o.depart.arret && x.commande === o.depart.commande);
  assert.equal(prevu.solder, 0); assert.ok(prevu.canettes > 1000, 'le piège : plus de palettes, mais encore des emballages');
});

test('les tâches vont à des métiers du flux, avant la finale', () => {
  for (const c of tous) for (const t of o.taches(o.operation(c))) { assert.ok(brasserie.etapes[t.etape]?.metier, t.etape); assert.ok(t.quand > 0 && t.quand <= o.finale, t.t); }
  for (const c of tous) for (const e of o.emballages(o.operation(c))) assert.ok(e.reste >= 0, `${JSON.stringify(c)} ${e.nom}`);
  assert.equal(o.temps.length, 4);
});

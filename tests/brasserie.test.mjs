// Le contexte de la brasserie doit se tenir : les sites, les produits et la rupture racontent la même histoire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { brasserie as b } from '../logistique/brasserie.js';

test('chaque produit se vend dans un format connu, et aucun nom ne se répète', () => {
  const formats = new Set(b.formats.map((f) => f.id));
  for (const x of b.bieres) for (const f of x.en) assert.ok(formats.has(f), `${x.nom} ${f}`);
  const sites = [...b.brasseries, ...b.entrepots].map((s) => s.nom);
  assert.equal(new Set(sites).size, sites.length);
});

test('la rupture remonte le flux, un outil différent à chaque étape', () => {
  const ordre = ['allocation', 'deploiement', 'transport', 'production', 'matieres'];
  assert.deepEqual(b.rupture.pas.map((p) => p.etape), ordre);
  for (const p of b.rupture.pas) assert.ok(b.etapes[p.etape] && b.outils[p.outil], p.etape);
  assert.equal(new Set(b.rupture.pas.map((p) => p.outil)).size, 5); // « cinq endroits à ouvrir »
});

test('les dates de la rupture tombent juste', () => {
  const jour = (j) => new Date(Date.UTC(2027, 5, j)).getUTCDay();
  assert.equal(jour(8), 2); // mardi 8 juin
  assert.equal(jour(2), 3); // mercredi 2 juin, six jours plus tôt
});

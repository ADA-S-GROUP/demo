// Les graphiques « Vérifier » doivent tenir face à quelqu'un du métier : le stock se recalcule à la main, jour par jour.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as j from '../logistique/journee.js';
import * as m from '../logistique/metiers.js';
import * as p from '../logistique/pilotage.js';
import * as s from '../logistique/suivi.js';

const somme = (l) => l.reduce((a, x) => a + x, 0);
const choix = [undefined, 0, 1, 2];
const decisions = choix.flatMap((a) => choix.flatMap((b) => choix.map((c) => Object.fromEntries([['girouette', a], ['tirelire', b], ['pamplune', c]].filter(([, v]) => v !== undefined)))));
const paires = j.entrepots.flatMap((e) => s.gamme(e.id).map((r) => [e.id, r]));
const au = (x, i) => x.jours[i + s.HORIZON];

test('le calendrier : mardi 8 juin 2027, semaine 23, publication le lundi', () => {
  assert.equal(s.iso(0), '2027-06-08');
  assert.equal(s.jourLong(0), 'mardi 8 juin');
  assert.equal(s.semaine(0), p.AUJOURDHUI);
  for (const v of s.versions) { assert.equal(s.date(s.lundi(v)).getUTCDay(), 1); assert.equal(s.semaine(s.lundi(v)), v); assert.equal(s.semaine(s.lundi(v) - 1), v - 1); }
  assert.equal(s.indice(s.iso(-40)), -40);
});

test('le stock de demain est celui d’aujourd’hui, plus ce qui entre, moins ce qui sort, pour les 64 combinaisons de choix', () => {
  for (const d of decisions) for (const [e, r] of [...paires, ...s.references.map((x) => ['tous', x])]) {
    const x = s.suivi(e, r, d);
    assert.equal(x.jours.length, 2 * s.HORIZON + 1);
    for (let i = -s.HORIZON; i < s.HORIZON; i++) {
      const a = au(x, i);
      assert.equal(au(x, i + 1).stock, a.stock + a.production + a.transfert - a.sorties + a.manque, `${e} ${r} ${s.iso(i)} ${JSON.stringify(d)}`);
      for (const k of ['stock', 'production', 'commandes', 'sorties', 'manque', 'absente']) assert.ok(a[k] >= 0 && Number.isInteger(a[k]), `${k} ${e} ${r} ${i}`);
      if (!s.ouvre(i)) assert.equal(a.production + a.sorties + Math.abs(a.transfert), 0, `rien ne bouge le week-end : ${e} ${r} ${s.iso(i)}`);
      if (i < 0) assert.equal(a.manque, 0);
    }
  }
});

test('ce qui part d’un entrepôt arrive dans un autre', () => {
  for (const d of decisions) for (const r of s.references) assert.equal(somme(s.suivi('tous', r, d).jours.map((x) => x.transfert)), 0, r);
});

test('le graphique dit la même chose que les trois commandes à décider', () => {
  const jour = { girouette: 1, tirelire: 0, pamplune: 2 };
  for (const c of p.cas) {
    const { entrepot: e, produit: r } = j.speciales.find((x) => x.cas === c.id), x = s.suivi(e, r);
    assert.equal(s.constat(e, r).manque.manque, c.manque, c.id);
    assert.equal(s.constat(e, r).manque.i, jour[c.id], c.id);
    for (const o of [0, 1, 2]) for (let i = 0; i < 3; i++) assert.equal(au(s.suivi(e, r, { [c.id]: o }), i).manque, 0, `${c.id} ${o}`);
    if (c.id !== 'tirelire') assert.equal(au(x, 0).stock, c.dispo);
  }
  // Ce que disent les solutions : 13 de trop et 11 palettes à Paris, 9 de trop à Bruxelles, 24 jamais parties, 12 repoussées.
  const trop = (e, r) => au(s.suivi(e, r), 0).stock - s.suivi(e, r).securite;
  assert.equal(trop('paris', 'footppd'), 13);
  assert.equal(trop('bruxelles', 'zero12'), 9);
  assert.equal(au(s.suivi('paris', 'triplefut'), 0).stock, 11);
  assert.equal(au(s.suivi('lyon', 'footppd'), -4).absente, 24);
  assert.equal(au(s.suivi('bordeaux', 'triplefut'), -1).absente, 12);
});

test('une vraie rupture aujourd’hui n’existe que pour les trois commandes connues', () => {
  const connues = new Set(j.speciales.map((x) => `${x.entrepot}|${x.produit}`));
  for (const [e, r] of paires) if (!connues.has(`${e}|${r}`)) for (const i of [0, 1, 2]) assert.equal(au(s.suivi(e, r), i).manque, 0, `${e} ${r}`);
});

test('la prévision : une version ancienne ignore ce qu’on a appris depuis', () => {
  const x = s.mouvement('paris', 'zero12', 22);
  assert.equal(x.s, 24); assert.equal(x.su, 23); assert.equal(x.jours, 7);
  assert.ok(x.ecart > 0.35 && x.ecart < 0.5);
  const tard = s.delais.filter(([, n]) => x.jours < n).map(([id]) => id);
  assert.deepEqual(tard, ['matieres', 'production']);
  // Apprise cinq semaines avant, la même hausse arrive à temps pour tout le monde.
  const y = s.mouvement('lyon', 'ambree6', 19);
  assert.ok(s.delais.every(([, n]) => y.jours >= n));
  for (const [e, r] of paires) for (const v of s.versions) for (let w = 12; w <= 34; w++) assert.ok(s.prevoir(e, r, w, v) >= 0);
});

test('les jours de stock : trop bas, trop haut, et le reste dans la fourchette', () => {
  const etats = paires.map(([e, r]) => [`${e}|${r}`, s.couverture(e, r)]);
  const de = (x) => etats.filter(([, c]) => c.etat === x).map(([k]) => k).sort();
  assert.deepEqual(de('haut'), ['amsterdam|blondecaisse', 'bordeaux|brune6']);
  assert.deepEqual(de('bas'), ['amsterdam|brunecaisse', 'bordeaux|triplefut', 'lyon|footppd', 'lyon|triple6', 'paris|ambree6', 'paris|zero12']);
});

test('chaque métier : ses chiffres sont ceux du reste de l’outil', () => {
  // Les canettes football se suivent dans l'opération, pas dans les courbes de tous les jours.
  assert.deepEqual(m.matieres.map((x) => [x.nom, x.tient]), p.vues.matieres.stocks.filter(([nom]) => nom !== 'Canettes football'));
  assert.ok(!JSON.stringify([m.matieres, m.lignes, m.toutes ?? []]).toLowerCase().includes('football'));
  for (const x of m.matieres) {
    assert.equal(x.jours.find((d) => d.i === 0).stock, x.tient * x.conso, x.nom);
    for (let k = 0; k + 1 < x.jours.length; k++) assert.equal(x.jours[k + 1].stock, x.jours[k].stock + x.jours[k].venue - x.jours[k].conso, `${x.nom} ${x.jours[k].i}`);
  }
  const [, , plan, sorti] = p.vues.production.jours[0], l = m.lignes[0].jours;
  assert.deepEqual([l.find((d) => d.i === -1).plan, l.find((d) => d.i === -1).sorti], [plan, sorti]);
  assert.equal(l.find((d) => d.i === -5).sorti, 400);
  for (const x of m.lignes) for (const d of x.jours) assert.ok(d.sorti === null ? d.i >= 0 : d.sorti <= d.plan);
  for (const q of m.quais) {
    const n = j.commandes.filter((c) => c.entrepot === q.id).length;
    assert.equal(somme(q.parHeure) + q.reportes, n); assert.equal(q.reportes, Math.max(0, n - j.LIMITE_QUAI));
  }
  assert.equal(m.QUAIS * m.heuresDeQuai.length, j.LIMITE_QUAI);
  assert.equal(somme(m.transporteurs.map((t) => t.proposes)), j.transport.trajets);
  assert.equal(somme(m.transporteurs.map((t) => t.refuses)), j.transport.refus);
  for (const t of ['tous', ...m.transporteurs.map((x) => x.id)]) for (const r of m.refus(t)) assert.ok(r.suivant >= 0 && r.jour >= 0);
  assert.ok(m.justesse.every((n) => n > 0 && n < 100), 'l’outil n’a jamais raison à 100 %');
});

test('un écart corrigé cite une règle qui existe dans le manuel', () => {
  const noms = new Set(p.regles.map((r) => r.nom));
  for (const e of m.ecarts) for (const [, nom] of e.fait.matchAll(/« (.+?) »/g)) assert.ok(noms.has(nom), nom);
});

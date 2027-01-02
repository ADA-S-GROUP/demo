// Les écrans de travail : ce que l'un publie, l'autre le reçoit à temps. Et le plan qui sort est juste, quelles que soient les décisions prises.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as p from '../logistique/postes.js';
import * as e from '../logistique/equipe.js';
import { besoins, commandes, entrepots, PLACES, TONNES, trajets } from '../logistique/journee.js';
import { brasserie } from '../logistique/brasserie.js';
import { cas, projets } from '../logistique/pilotage.js';
import * as j from '../logistique/journal.js';
import { heuresDeQuai, QUAIS } from '../logistique/metiers.js';

const somme = (l) => l.reduce((a, b) => a + b, 0), etatDe = (decisions = {}) => ({ decisions, plans: {} });
const toutes = [null, 0, 1, 2].flatMap((a) => [null, 0, 1, 2].flatMap((b) => [null, 0, 1, 2].map((c) => Object.fromEntries([['girouette', a], ['tirelire', b], ['pamplune', c]].filter(([, v]) => v !== null)))));
const lignesDe = (id, etat) => (p.postes[id].choix?.liste(etat) ?? [[null]]).flatMap(([v]) => p.postes[id].lignes(etat, v));

test('sept métiers, avec les mêmes colonnes partout', () => {
  assert.deepEqual([...p.ordrePostes].sort(), [...e.metiers].sort());
  for (const id of p.ordrePostes) {
    const x = p.postes[id], l = lignesDe(id, etatDe());
    assert.ok(brasserie.etapes[id] && x.entrees.length >= 3 && x.ancien.onglets.length && l.length, id);
    for (const r of l) assert.equal(r.cases.length + 2, x.colonnes.length, `${id} : ${r.id}`);
    assert.equal(new Set(l.map((r) => r.id)).size, l.length, `${id} : deux lignes ont le même nom`);
    const s = x.sortie.lignes(etatDe()), cols = Object.keys(s[0]);
    for (const r of s) { assert.deepEqual(Object.keys(r), cols, id); assert.ok(!Object.values(r).some((v) => v === undefined || Number.isNaN(v)), `${id} ${JSON.stringify(r)}`); }
    assert.ok(!/undefined|NaN/.test(JSON.stringify(l)), id);
  }
});

test('ce que l’un prend, un autre l’a publié, et avant qu’il commence', () => {
  const h = e.horaires('maintenant');
  for (const id of p.ordrePostes) {
    for (const x of p.postes[id].entrees.filter((y) => y.poste)) {
      assert.ok(p.postes[x.poste].sortie.repris.some(([y]) => y === id), `${x.poste} ne dit pas que ${id} reprend son plan`);
      assert.ok(h[x.poste].lundi || h[x.poste].fin <= h[id].debut, `${id} commence avant ${x.poste}`);
    }
    for (const [y] of p.postes[id].sortie.repris) assert.ok(brasserie.etapes[y], y);
    for (const m of e.MODES) for (const a of e.rythmes[id].attend[m]) assert.ok(p.postes[id].entrees.some((x) => x.poste === a), `${id} attend ${a}`);
  }
});

test('le plan de production est à jour à 9 h, et un retard ne casse plus la journée', () => {
  for (const m of e.MODES) assert.equal(e.heure(e.horaires(m).production.fin), '9 h');
  assert.ok(e.horaires('avant').transport.fin < e.LIMITE && e.horaires('avant', 60).transport.fin > e.LIMITE);
  assert.ok(e.horaires('maintenant', 60).transport.fin < e.LIMITE - 120);
  for (const id of e.metiers) assert.ok(e.duree(id, 'maintenant') < e.duree(id, 'avant'), id);
  for (const m of e.MODES) for (const r of [0, 60]) { const h = e.horaires(m, r); assert.ok(e.dernier(h) <= e.FERMETURE); for (let t = 300; t <= 1080; t += 10) for (const id of e.DU_MATIN) { const x = e.etatA(h, id, t); assert.ok(x.t || x.de.length, `${id} ${t}`); } }
});

test('le fichier d’envois contient chaque palette, pour les 64 combinaisons', () => {
  const attendu = somme(trajets.map(({ de, vers }) => somme(Object.values(besoins[de][vers]))));
  for (const d of toutes) {
    const etat = etatDe(d), l = p.postes.deploiement.sortie.lignes(etat), navettes = p.envois(etat).filter((x) => x.navette), camions = {};
    assert.equal(somme(l.map((x) => x.palettes)), attendu + somme(navettes.map((x) => x.propose)), JSON.stringify(d));
    for (const x of l) { const c = (camions[x.camion] ??= { p: 0, t: 0 }); c.p += x.palettes; c.t += x.tonnes; assert.ok(x.palettes > 0); }
    for (const [id, c] of Object.entries(camions)) assert.ok(c.p <= PLACES && c.t <= TONNES + 0.11, `${id} ${c.p} ${c.t}`); // les tonnes sont arrondies ligne par ligne
  }
  assert.equal(p.envois(etatDe({ girouette: 0, tirelire: 1, pamplune: 1 })).filter((x) => x.navette).length, 3);
  assert.ok(p.envois(etatDe({ pamplune: 0 })).some((x) => x.vers === 'bordeaux' && x.p === 'triplefut' && x.propose === 12));
});

test('« un camion de moins » dit vrai', () => {
  let n = 0;
  for (const de of Object.keys(besoins)) for (const c of p.conseils(etatDe(), de)) {
    const avant = p.camionsDe(etatDe(), de, c.vers).length, etat = { decisions: {}, plans: { deploiement: { retenu: { [c.id]: c.devient } } } };
    assert.equal(p.camionsDe(etat, de, c.vers).length, avant - 1, c.id); n++;
    assert.equal(p.changements('deploiement', etat).length, 1);
    assert.ok(p.controles('deploiement', etat).every((x) => x.ok), c.id);
  }
  assert.ok(n >= 3);
});

test('un plan ne part que si chaque ligne a une réponse', () => {
  const bloque = (id, etat) => p.controles(id, etat).some((c) => c.bloque);
  for (const d of toutes) assert.equal(bloque('allocation', etatDe(d)), Object.keys(d).length < cas.length);
  assert.ok(bloque('transport', etatDe()));
  const r = Object.fromEntries(p.refuses.filter((x) => x.auPrix).map((x) => [x.id, 0]));
  assert.ok(!bloque('transport', { decisions: {}, plans: { transport: { retenu: r } } }));
  for (const id of ['prevision', 'matieres', 'production', 'deploiement', 'chargement']) assert.ok(p.controles(id, etatDe()).every((c) => c.ok), id);
  assert.equal(p.postes.allocation.sortie.lignes(etatDe()).length, commandes.length);
});

test('les heures de quai proposées tiennent sur trois quais', () => {
  for (const x of entrepots) for (const h of heuresDeQuai) assert.ok(p.demainAuQuai[x.id].filter((c) => c.propose === h).length <= QUAIS, `${x.id} ${h} h`);
  const trop = { decisions: {}, plans: { chargement: { retenu: Object.fromEntries(p.demainAuQuai.lyon.slice(0, 6).map((c) => [c.id, 9])) } } };
  assert.ok(p.controles('chargement', trop).some((c) => !c.ok));
});

test('le temps gagné vient des fichiers remplacés, et les projets n’en prennent pas plus', () => {
  const s = e.semaines;
  assert.equal(s.flatMap((x) => x.nouveaux).length, e.metiers.length, 'chaque fichier est remplacé pendant la période montrée');
  for (let k = 1; k < s.length; k++) assert.ok(s[k].nouveaux.length ? s[k].ameliorer > s[k - 1].ameliorer : s[k].ameliorer === s[k - 1].ameliorer);
  assert.equal(s[0].ameliorer, e.part('avant')); assert.equal(s.at(-1).ameliorer, e.part('maintenant'));
  assert.equal(e.surProjet.length, projets.length);
  for (const id of e.metiers) { assert.ok(e.pourAmeliorer(id, 'avant') >= 0, id); assert.ok(somme(e.surProjet.flat().filter(([x]) => x === id).map(([, h]) => h)) <= e.heuresParSemaine(id, 'maintenant'), id); }
});

test('le journal d’actions : des sites connus, et une action reprise s’ajoute une fois', () => {
  for (const a of j.journal) {
    for (const s of [...j.sitesDe(a), ...a.mots.map(([x]) => x)]) assert.ok(j.siteDe[s] && j.sitesDe(a).includes(s), `${a.id} ${s}`);
    assert.ok(!a.essayer || (j.siteDe[a.essayer] && !j.sitesDe(a).includes(a.essayer)), a.id);
    assert.ok(j.etats[a.etat] && (a.etat !== 'fait' || a.resultat), a.id);
  }
  for (const x of Object.keys(j.pays)) assert.ok(j.journal.some((a) => j.surPays(a, x)), x);
  const l = j.toutLeJournal({ reprises: ['matin'] });
  assert.equal(l.length, j.journal.length + 1); assert.equal(j.siteDe[l[0].de], 'Bordeaux');
});

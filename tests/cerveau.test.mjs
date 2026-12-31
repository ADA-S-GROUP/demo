// Toutes les combinaisons de briques, d'outils et de rôles doivent donner une réponse cohérente.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scenario as sc } from '../cerveau/scenario.js';
import { texteDe, origines, blocsReponse } from '../moteur/rendu.js';

const ids = [...sc.briques, ...sc.outils].map((b) => b.id);
const etats = [];
for (let n = 0; n < 2 ** ids.length; n++) {
  for (const r of sc.roles) etats.push({ ...Object.fromEntries(ids.map((id, i) => [id, Boolean(n & (1 << i))])), role: r.id });
}
const segments = (r) => [r.intro, ...(r.mail ? [r.mail.a, r.mail.objet, ...r.mail.corps, r.mail.signature, r.mail.pj ?? []] : [])].flat();

test('chaque passage vient d’un fichier branché, lu, et d’une ligne qui existe', () => {
  for (const e of etats) for (const [nom, d] of Object.entries(sc.demandes)) {
    const r = d.repondre(e), ou = `${nom} ${JSON.stringify(e)}`;
    const lus = Object.fromEntries(r.lecture.map((x) => [x.id, x.lignes]));
    for (const [id, lignes] of Object.entries(lus)) {
      assert.ok(e[id], `${id} lu mais coupé : ${ou}`);
      for (const l of lignes) assert.ok(sc.sources[id].fichier.lignes.some((x) => x.id === l), `ligne ${id}.${l} inconnue`);
    }
    for (const s of segments(r)) if (s.src) {
      assert.ok(lus[s.src], `${s.src} cité mais pas lu : ${ou}`);
      assert.ok(lus[s.src].includes(s.l), `${s.src}.${s.l} cité mais pas surligné : ${ou}`);
    }
    assert.ok(blocsReponse(r, sc).every((b) => !/undefined|null|NaN|\[object/.test(b)), ou);
  }
});

test('la relance ne montre une donnée que si un outil la donne, et demande le reste', () => {
  for (const e of etats) {
    const r = sc.demandes.relance.repondre(e), ou = JSON.stringify(e);
    const mail = [r.mail.a, r.mail.objet, ...r.mail.corps, r.mail.signature].map(texteDe).join('\n');
    const P = e.procedure && e.skill, devis = e.crm || (e.sharepoint && P);
    assert.equal(mail.includes('8 460'), Boolean(devis), ou);
    assert.equal(r.questions.some((q) => q.includes('CRM')), !devis, ou);
    assert.equal(r.questions.length, [e.entreprise, e.verbatim, P, devis, e.mails].filter((x) => !x).length, ou);
    assert.equal(/geste/.test(mail), !P && !e.entreprise, ou);
    assert.equal(/Je me permets|entière disposition/.test(mail), !e.verbatim, ou);
    assert.equal(mail.includes('Comète Cola'), e.entreprise, ou);
    assert.equal(r.mail.charte, e.charte, ou);
    assert.ok(!/ {2}|\.\./.test(mail), `ponctuation : ${mail}`);
  }
});

test('seule la direction modifie la procédure', () => {
  for (const e of etats) {
    const r = sc.demandes.delai.repondre(e);
    assert.equal(Boolean(r.refus), e.role === 'stagiaire' && e.procedure && e.skill);
    if (e.role === 'stagiaire') assert.ok(!r.ecart);
  }
});

test('le guide va de cinq questions à zéro, et la qualité ne dépend pas de la personne', () => {
  const avant = sc.demandes.relance.repondre(sc.depart), apres = sc.demandes.relance.repondre(sc.complet);
  assert.equal(avant.questions.length, 5);
  assert.equal(apres.questions.length, 0);
  assert.deepEqual([origines(apres).trous, origines(apres).inventes], [0, 0]);
  const e = { ...sc.depart };
  for (const et of sc.guide) for (const a of et.actes) Object.assign(e, a.etat);
  assert.deepEqual(e, { ...sc.complet, role: 'stagiaire' });
  assert.deepEqual(sc.demandes.relance.repondre(e).mail.corps, apres.mail.corps);
});

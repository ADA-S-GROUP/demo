// Un graphique et un tableau par métier, sous ce que fait l'outil : chacun vérifie son propre sujet.
import { entrepots, produits } from '../journee.js';
import { couverture, fourchette, gamme, jourCourt, jourLong, jourSimple, references } from '../suivi.js';
import { ecartDePrevision, heuresDeQuai, lignes, matieres, QUAIS, quais, refus, SEMAINES, toutes, transporteurs, ventes } from '../metiers.js';
import { graphique } from '../graphique.js';
import { esc, nb, txt } from '../dessin.js';
import { tableau } from './verifier.js';

const VERT = 'var(--vert-vif)', AMBRE = 'var(--ambre)', BLEU = 'var(--bleu-vif)', BRIQUE = 'var(--brique)', ENCRE = 'var(--encre)';
const pc = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${nb(Math.abs(v) * 100)}&nbsp;%`;
const maj = (t) => t[0].toUpperCase() + t.slice(1);
const semaines = SEMAINES.map((s) => ({ court: `S${s}`, long: `Semaine ${s}` }));
// Combien de semaines sur douze l'écart va dans le même sens.
const sens = (b) => {
  const plus = b.vendu.filter((v, k) => v > b.prevu[4][k]).length, total = b.vendu.filter(Boolean).length, n = Math.max(plus, total - plus);
  return n === total ? `L’écart va dans le même sens ${total} semaines sur ${total} : ce n’est pas le hasard, c’est la prévision à corriger.` : `L’écart va dans le même sens ${n} semaines sur ${total}.${n > total * 0.75 ? ' Ce n’est pas le hasard : la prévision est à corriger.' : ''}`;
};
const jours = (l) => l.map((d) => ({ court: jourCourt(d.i), long: maj(jourLong(d.i)) }));

// Chaque métier : une question, ses choix, et pour un choix donné le graphique, la phrase à retenir, le tableau.
const metiers = {
  prevision: {
    titre: 'Avait-on bien prévu ?', aide: 'Douze semaines de ventes, face à ce qui était annoncé quatre semaines avant.', depart: 'zero', nom: 'La bière', renvoi: ['L’édition football n’est pas ici : elle ne se vend qu’une fois, il n’y a pas d’historique à comparer.', 'Voir l’opération'],
    choix: [toutes, ...ventes].map((b) => [b.id, b.nom]),
    vue(id) {
      const b = [toutes, ...ventes].find((x) => x.id === id), e = ecartDePrevision(b, 4), fort = Math.abs(e) >= 0.05;
      return {
        spec: { points: semaines, unite: 'milliers d’hectolitres', dec: 1, haut: 300, resume: `${b.nom}, ventes et prévisions.`, series: [
          { id: 'vendu', nom: 'Vendu', type: 'barre', couleur: VERT, v: b.vendu },
          { id: 'quatre', nom: 'Prévu quatre semaines avant', type: 'ligne', couleur: BRIQUE, pointille: true, v: b.prevu[4] },
          { id: 'une', nom: 'Prévu une semaine avant', type: 'ligne', couleur: BRIQUE, v: b.prevu[1] }] },
        phrase: fort ? `<b>${esc(b.nom)} : on vend ${nb(Math.abs(e) * 100)}&nbsp;% ${e > 0 ? 'de plus' : 'de moins'} que prévu.</b> ${sens(b)}` : `<b>${esc(b.nom)} : la prévision tombe juste.</b> ${id === 'toutes' ? 'Mais les écarts se compensent : regardez bière par bière.' : 'Les écarts vont dans les deux sens.'}`,
      };
    },
    table: () => tableau('La justesse de la prévision, par bière', ['Bière', 'Vendu', 'Écart à 4 semaines', 'Écart à 1 semaine', 'À faire'], ventes.map((b) => {
      const q = ecartDePrevision(b, 4), u = ecartDePrevision(b, 1), fort = Math.abs(q) >= 0.05;
      return { classe: fort ? 'alerte' : '', attr: `data-prendre="${b.id}"`, cases: [esc(b.nom), nb(b.vendu.reduce((x, y) => x + y, 0)), pc(q), pc(u), fort ? (q > 0 ? 'Relever la prévision' : 'Baisser la prévision') : 'Rien'] };
    })),
  },
  matieres: {
    titre: 'Le stock tient-il jusqu’à la prochaine livraison ?', aide: 'Ce qui entre, ce que la production utilise, et ce qui reste.', depart: 'Canettes blonde', nom: 'La matière', renvoi: ['Les canettes football n’ont pas de courbe ici : l’édition s’arrête, il n’y a plus qu’à finir ce qui est commandé.', 'Voir comment on les finit'],
    choix: matieres.map((m) => [m.nom, m.nom]),
    vue(id) {
      const m = matieres.find((x) => x.nom === id), ici = m.jours.findIndex((d) => d.i >= 0), bas = m.jours.some((d) => d.i >= 0 && d.stock < m.seuil);
      return {
        spec: { points: jours(m.jours), ici, unite: m.unite, haut: 320, resume: `${m.nom}, stock et livraisons.`, seuils: [{ id: 'seuil', nom: '5 jours de production', v: m.seuil, couleur: 'var(--acier7)' }], series: [
          { id: 'venue', nom: 'Livraisons', type: 'barre', couleur: VERT, v: m.jours.map((d) => d.venue) },
          { id: 'conso', nom: 'Utilisé par la production', type: 'barre', sens: -1, couleur: AMBRE, v: m.jours.map((d) => d.conso) },
          { id: 'stock', nom: 'Stock', type: 'ligne', aire: true, projete: true, couleur: ENCRE, v: m.jours.map((d) => d.stock) }] },
        phrase: m.retard > 0 ? `<b>${esc(m.nom)} : livraison attendue le ${jourSimple(m.promise)}, annoncée le ${jourSimple(m.prochaine)}.</b> D’ici là, le stock reste sous 5 jours : la ligne a changé son ordre pour tenir.` : `<b>${esc(m.nom)} : ${m.tient} jours devant nous.</b> ${bas ? 'Le stock passera sous 5 jours.' : 'Le stock ne passe pas sous 5 jours.'} Prochaine livraison ${m.prochaine === 0 ? 'aujourd’hui' : `le ${jourSimple(m.prochaine)}`}.`,
      };
    },
    table: () => tableau('Les matières ce matin', ['Matière', 'On tient', 'Prochaine livraison', 'Quantité', 'Retard'], matieres.map((m) => ({ classe: m.retard > 0 || m.tient < 5 ? 'alerte' : '', attr: `data-prendre="${esc(m.nom)}"`, cases: [esc(m.nom), `${m.tient}&nbsp;jours`, m.prochaine === 0 ? 'Aujourd’hui' : jourCourt(m.prochaine), `${nb(m.lot)} ${m.unite}`, m.retard > 0 ? `${m.retard}&nbsp;jours` : 'Aucun'] }))),
  },
  production: {
    titre: 'La ligne sort-elle ce qui est prévu ?', aide: 'Deux semaines passées, et la fin de celle-ci.', depart: 'canettes1', nom: 'La ligne',
    choix: lignes.map((l) => [l.id, l.nom.startsWith('Canettes') ? l.nom : `${l.nom}, ${l.site}`]),
    vue(id) {
      const l = lignes.find((x) => x.id === id), ici = l.jours.findIndex((d) => d.i >= 0);
      return {
        spec: { points: jours(l.jours), ici, unite: 'palettes', haut: 300, resume: `${l.nom}, ${l.site}, prévu et sorti.`, series: [
          { id: 'sorti', nom: 'Sorti', type: 'barre', couleur: VERT, v: l.jours.map((d) => d.sorti) },
          { id: 'perdu', nom: 'Prévu, pas sorti', type: 'barre', couleur: AMBRE, v: l.jours.map((d) => (d.sorti === null ? null : d.plan - d.sorti)) },
          { id: 'plan', nom: 'Prévu', type: 'barre', couleur: VERT, fantome: true, v: l.jours.map((d) => (d.sorti === null ? d.plan : null)) }] },
        phrase: `<b>${esc(l.nom)}, ${esc(l.site)} : ${nb((l.semaine.sorti / l.semaine.plan) * 100)}&nbsp;% du plan la semaine dernière.</b> ${txt(l.note)}`,
      };
    },
    table: () => tableau('Le respect du plan, semaine 22', ['Ligne', 'Palettes sorties', 'Respect du plan', 'Formats changés', 'Arrêts'], lignes.map((l) => ({ classe: l.semaine.sorti / l.semaine.plan < 0.9 ? 'alerte' : '', attr: `data-prendre="${l.id}"`, cases: [`${esc(l.nom).replace(' ', '&nbsp;')}<small>${esc(l.site)}</small>`, `${nb(l.semaine.sorti)} sur&nbsp;${nb(l.semaine.plan)}`, `${nb((l.semaine.sorti / l.semaine.plan) * 100)}&nbsp;%`, l.changements, `${l.arrets}&nbsp;h`] }))),
  },
  deploiement: {
    titre: 'Qui en a trop, qui n’en a pas assez ?', aide: `Le stock de ce matin, en jours de ventes. La bonne fourchette : de ${fourchette[0]} à ${fourchette[1]} jours.`, depart: 'paris', nom: 'L’entrepôt',
    choix: entrepots.map((e) => [e.id, e.nom]),
    vue(id) {
      const max = 13, l = gamme(id).map((p) => ({ p, ...couverture(id, p) })).sort((a, b) => a.jours - b.jours), bas = l.filter((x) => x.etat === 'bas'), haut = l.filter((x) => x.etat === 'haut'), e = entrepots.find((x) => x.id === id).nom;
      return {
        html: `<div class="jauges jauges--double" style="--seuil:${fourchette[0] / max};--haut:${fourchette[1] / max}"><p class="jauges__seuil"><span>${fourchette[0]} jours</span><span>${fourchette[1]} jours</span></p>${l.map((x, i) => `<div class="jauge${x.etat === 'bon' ? '' : ` jauge--${x.etat}`}"><span>${esc(produits[x.p])}</span><div><i style="--v:${x.jours / max};--d:${i * 50}ms"></i><b>${nb(x.jours, 1)}</b></div></div>`).join('')}</div>
          <p class="cle"><span><i style="background:${VERT}"></i>Dans la fourchette</span><span><i style="background:${AMBRE}"></i>Trop bas</span><span><i style="background:${BLEU}"></i>Trop haut</span></p>`,
        phrase: bas.length || haut.length ? `<b>${esc(e)} : ${[bas.length && `${bas.length} ${bas.length > 1 ? 'références trop basses' : 'référence trop basse'}`, haut.length && `${haut.length} trop ${haut.length > 1 ? 'hautes' : 'haute'}`].filter(Boolean).join(', ')}.</b> ${bas.length ? 'Ce sont elles qui passent en premier dans les camions de demain.' : 'On arrête d’en envoyer, et on regarde qui peut en prendre.'}` : `<b>${esc(e)} : tout est dans la fourchette.</b> Les camions de demain suivent la prévision.`,
      };
    },
    table: () => tableau('Jours de stock, par entrepôt et par référence', ['Référence', ...entrepots.map((e) => e.nom)], references.map((p) => ({ cases: [esc(produits[p]), ...entrepots.map((e) => { if (!gamme(e.id).includes(p)) return ''; const c = couverture(e.id, p); return `<button class="case case--${c.etat}" data-suivre="${e.id}|${p}" aria-label="${esc(`${produits[p]} à ${e.nom}, ${nb(c.jours, 1)} jours : voir le graphique`)}">${nb(c.jours, 1)}</button>`; })] })), 'matrice') + '<p class="chapo">Touchez un chiffre : le stock de cette référence s’ouvre jour par jour.</p>',
  },
  chargement: {
    titre: 'À quelle heure les quais débordent ?', aide: `${QUAIS} quais, une heure par camion, de 6 h à 16 h.`, depart: 'bordeaux', nom: 'L’entrepôt',
    choix: quais.map((q) => [q.id, q.nom]),
    vue(id) {
      const q = quais.find((x) => x.id === id), pire = Math.max(...q.parHeure), h = heuresDeQuai[q.parHeure.indexOf(pire)], attente = q.parHeure.reduce((n, x) => n + Math.max(0, x - QUAIS), 0);
      return {
        spec: { points: heuresDeQuai.map((x) => ({ court: `${x} h`, long: `De ${x} h à ${x + 1} h` })), unite: 'camions', haut: 280, resume: `${q.nom}, camions attendus heure par heure.`, seuils: [{ id: 'quais', nom: `${QUAIS} quais`, sansValeur: true, v: QUAIS, couleur: 'var(--acier7)' }], series: [
          { id: 'quai', nom: 'À quai', type: 'barre', couleur: VERT, v: q.parHeure.map((x) => Math.min(x, QUAIS)) },
          { id: 'attente', nom: 'En attente', type: 'barre', couleur: AMBRE, v: q.parHeure.map((x) => Math.max(0, x - QUAIS)) }] },
        phrase: `<b>${esc(q.nom)} : ${attente ? `${attente} ${attente > 1 ? 'camions vont attendre' : 'camion va attendre'}, surtout à ${h} h.` : 'aucune attente prévue.'}</b> ${attente > 2 ? 'Il reste de la place tôt le matin et après midi : on peut proposer ces heures aux transporteurs.' : 'Les arrivées sont bien étalées.'}`,
      };
    },
    table: () => tableau('Les quais aujourd’hui', ['Entrepôt', 'Camions à quai', 'Passés à demain', 'Heure la plus chargée', 'En attente'], quais.map((q) => { const pire = Math.max(...q.parHeure), attente = q.parHeure.reduce((n, x) => n + Math.max(0, x - QUAIS), 0); return { classe: q.reportes || attente > 2 ? 'alerte' : '', attr: `data-prendre="${q.id}"`, cases: [esc(q.nom), `${q.camions.length - q.reportes} sur ${QUAIS * heuresDeQuai.length}`, q.reportes, `${heuresDeQuai[q.parHeure.indexOf(pire)]}&nbsp;h`, attente] }; })),
  },
  transport: {
    titre: 'Qui refuse les trajets ?', aide: 'Les trajets refusés par le premier transporteur, semaine par semaine, et où ils sont allés.', depart: 'tous', nom: 'Le transporteur',
    choix: [['tous', 'Tous'], ...transporteurs.map((t) => [t.id, t.id])],
    vue(id) {
      const r = refus(id), t = transporteurs.find((x) => x.id === id), a = r[0].suivant + r[0].jour, z = r.at(-1).suivant + r.at(-1).jour, pire = transporteurs.reduce((m, x) => (x.refuses / x.proposes > m.refuses / m.proposes ? x : m));
      return {
        spec: { points: semaines, unite: 'trajets', haut: 300, resume: 'Trajets refusés par semaine.', series: [
          { id: 'suivant', nom: 'Repris par un autre contrat', type: 'barre', couleur: BLEU, v: r.map((x) => x.suivant) },
          { id: 'jour', nom: 'Payés au prix du jour', type: 'barre', couleur: AMBRE, v: r.map((x) => x.jour) }] },
        phrase: t ? `<b>${esc(t.nom)} a refusé ${t.refuses} ${t.refuses > 1 ? 'trajets' : 'trajet'} sur ${t.proposes} aujourd’hui.</b> Par semaine : ${a} refus en semaine 11, ${z} en semaine 22.` : `<b>De ${a} refus par semaine à ${z}.</b> Aujourd’hui, le transporteur&nbsp;${pire.id} a refusé ${pire.refuses}&nbsp;trajets sur ${pire.proposes} : c’est le premier à rappeler.`,
      };
    },
    table: () => tableau('Les transporteurs aujourd’hui', ['Transporteur', 'Proposés', 'Refusés', 'Acceptés', 'À l’heure'], transporteurs.map((t) => ({ classe: t.refuses / t.proposes > 0.1 ? 'alerte' : '', attr: `data-prendre="${t.id}"`, cases: [`Transporteur ${t.id}`.replace(' ', '&nbsp;'), t.proposes, t.refuses, `${nb((1 - t.refuses / t.proposes) * 100)}&nbsp;%`, `${t.aLheure}&nbsp;%`] }))),
  },
};

export function metier(el, id, { etat, aller }) {
  const m = metiers[id];
  let choix = m.depart, dessin = null;
  el.innerHTML = `<h2>${txt(m.titre)}</h2><p class="chapo">${txt(m.aide)}</p><div class="choix" role="group" aria-label="${esc(m.nom)}">${m.choix.map(([v, t]) => `<button data-choisir="${esc(v)}">${esc(t)}</button>`).join('')}</div>
    <p class="constat" aria-live="polite"></p><div class="verif__graphe"></div>${m.table()}${m.renvoi ? `<p class="renvoi">${txt(m.renvoi[0])} <button class="lien" data-aller="operation">${txt(m.renvoi[1])}</button></p>` : ''}`;
  function tout() {
    const v = m.vue(choix), hote = el.querySelector('.verif__graphe');
    for (const b of el.querySelectorAll('[data-choisir]')) b.setAttribute('aria-pressed', b.dataset.choisir === choix);
    for (const t of el.querySelectorAll('[data-prendre]')) t.classList.toggle('choisie', t.dataset.prendre === choix);
    el.querySelector('.constat').innerHTML = v.phrase;
    if (v.html) hote.innerHTML = v.html; else if (dessin) dessin(v.spec); else dessin = graphique(hote, v.spec);
  }
  el.onclick = (ev) => {
    const b = ev.target.closest('[data-choisir],[data-prendre],[data-suivre]');
    if (!b) return;
    if (b.dataset.suivre) { const [e, p] = b.dataset.suivre.split('|'); etat.suivi = { v: 22, periode: 30, de: -15, a: 15, ...etat.suivi, e, p }; etat.descendre = true; aller('flux/allocation'); return; }
    choix = b.dataset.choisir ?? b.dataset.prendre;
    tout();
  };
  tout();
}

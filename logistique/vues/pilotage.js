// La vue du responsable supply chain : la semaine, les décisions du jour, le flux, et les vraies causes.
import { brasserie } from '../brasserie.js';
import { allouer, commandes, TOUTES } from '../journee.js';
import { cas, causes, etatDuFlux, incompletes, motifs, OBJECTIF, passage } from '../pilotage.js';
import { finale, operation } from '../operation.js';
import { jourSimple } from '../suivi.js';
import { coche, compter, courbe, esc, flux, fleche, nb, txt } from '../dessin.js';
import { surEtape } from './contexte.js';

const casDeCause = Object.fromEntries(cas.map((c) => [c.cause, c.id]));

// Du motif noté à la cause trouvée. Hauteur proportionnelle au nombre de commandes ; un seul ruban est mis en avant.
function rubans() {
  const k = 3.2, vide = 22, somme = (l) => l.reduce((a, b) => a + b, 0);
  const totG = passage.map(somme), totD = causes.map((_, j) => somme(passage.map((l) => l[j])));
  const poser = (t) => { let y = 0; return t.map((n) => { const r = y; y += n * k + vide; return r; }); };
  const H = somme(totD) * k + vide * (totD.length - 1), g = poser(totG).map((y) => y + vide / 2), d = poser(totD);
  const finG = [...g], finD = [...d];
  const traits = passage.flatMap((l, i) => l.map((n, j) => {
    if (!n) return '';
    const a = finG[i], b = finD[j], h = n * k; finG[i] += h; finD[j] += h;
    return `<path class="ruban${i === 0 && j === 0 ? ' ruban--fort' : ''}" tabindex="0" data-bulle="${esc(`${n} commandes notées « ${motifs[i].toLowerCase()} » : ${causes[j].toLowerCase()}`)}" d="M0,${a}C50,${a} 50,${b} 100,${b}V${b + h}C50,${b + h} 50,${a + h} 0,${a + h}Z"/>`;
  })).join('');
  const etiquette = (t, n, y, h) => `style="top:${y}px;height:${h}px"><span><b>${n}</b> ${esc(t)}</span>`;
  return `<div class="rubans" style="height:${H}px">
    <div class="rubans__g">${motifs.map((m, i) => `<div ${etiquette(m, totG[i], g[i], totG[i] * k)}</div>`).join('')}</div>
    <svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" role="group" aria-label="Du motif noté à la cause trouvée">${traits}</svg>
    <div class="rubans__d">${causes.map((c, j) => (casDeCause[j] ? `<button data-aller="enquete/${casDeCause[j]}" ${etiquette(c, totD[j], d[j], totD[j] * k)}</button>` : `<div ${etiquette(c, totD[j], d[j], totD[j] * k)}</div>`)).join('')}</div></div>`;
}

export function pilotage({ etat, aller }) {
  const fin = incompletes.at(-1), debut = incompletes[0];
  const seules = allouer(TOUTES).filter((c) => c.statut === 'auto').length, reste = cas.filter((c) => !(c.id in etat.decisions)).length;
  const o = operation(etat.operation), pret = etat.operation.decidee;
  const suiteOperation = pret ? `La fin est préparée : la ligne repasse sur la classique le ${jourSimple(o.retour.jour)}.` : `Avec le plan actuel, ${o.fin === null ? 'l’édition tient jusqu’à la finale' : `l’édition manque dès le ${jourSimple(o.fin)}`}, et il reste des canettes vides pour ${nb(o.canettes)} palettes.`;
  const sous = (id) => (id === 'allocation' && !reste ? 'Tout est décidé' : id === 'allocation' ? `${reste} à décider` : etatDuFlux[id]?.t);
  return {
    suite: reste ? ['Trouver une solution pour les trois commandes', 'flux/allocation'] : ['Chercher la cause d’une rupture', 'enquete/girouette'],
    html: `
    <header class="tete"><h1>Mardi 8 juin, 8 h</h1><p>Tout le flux sur un écran, avec les chiffres de ce matin.</p></header>
    <div class="haut">
      <section class="service"><div><h2>Commandes livrées complètes et à l’heure</h2><p class="grand"><span>${nb(fin.taux, 1)}</span>&nbsp;%</p>
        <p>Semaine ${fin.semaine}. ${nb(fin.taux - debut.taux, 1)} points de mieux qu’il y a onze semaines, encore ${nb(OBJECTIF - fin.taux, 1)} à gagner.</p></div><div class="courbe"></div></section>
      <section class="adecider"><h2>${reste ? `${reste} ${reste > 1 ? 'commandes vous attendent' : 'commande vous attend'}` : 'Plus rien ne vous attend'}</h2>
        <p>Les ${seules} autres, sur ${commandes.length}, ont déjà leur stock.</p>
        <ul>${cas.map((c) => `<li><button data-aller="flux/allocation" class="${c.id in etat.decisions ? 'fait' : ''}"><b>${c.id in etat.decisions ? coche : `−${c.manque}`}</b><span>${esc(c.client)}<small>${c.id in etat.decisions ? esc(c.options[etat.decisions[c.id]].t) : `${esc(c.entrepot)}, pour ${txt(c.pour)}`}</small></span>${fleche}</button></li>`).join('')}</ul></section>
    </div>
    <section class="encours${pret ? ' pret' : ''}"><p class="grand">${finale}</p><div><h2>jours avant la fin de l’édition football</h2><p>${txt(suiteOperation)}</p></div><button class="btn${pret ? ' btn--clair' : ''}" data-aller="operation">${pret ? 'Revoir' : 'Préparer la fin'}</button></section>
    <section class="bloc bloc--carte"><h2>Le flux ce matin</h2><p class="chapo">Cinq étapes demandent un coup d’œil. Touchez-en une pour l’ouvrir.</p>
      ${flux(brasserie.etapes, { sous, alertes: Object.keys(etatDuFlux).filter((id) => etatDuFlux[id].alerte && !(id === 'allocation' && !reste)) })}</section>
    <section class="bloc bloc--carte"><h2>La cause est rarement celle qu’on note</h2>
      <p class="chapo">99 commandes incomplètes en quatre semaines. Dans l’urgence, on note un motif et on dépanne le client. En remontant, 31 des 46 « production en retard » viennent d’une matière livrée en retard.</p>
      <div class="rubans__titres"><span>Ce qu’on note</span><i></i><span>Ce qu’on trouve</span></div>${rubans()}</section>`,
    apres(el) {
      compter(el.querySelector('.grand span'), fin.taux, { de: 90, dec: 1, ms: 1200 });
      courbe(el.querySelector('.courbe'), incompletes, { objectif: OBJECTIF, min: 94, max: 99 });
      surEtape(el, (id) => aller(`flux/${id === 'commande' ? 'allocation' : id}`));
    },
  };
}

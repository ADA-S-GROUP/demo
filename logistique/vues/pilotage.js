// La vue du responsable supply chain : la semaine, les décisions du jour, le flux, et les vraies causes.
import { brasserie } from '../brasserie.js';
import { allouer, commandes, TOUTES } from '../journee.js';
import { cas, causes, etatDuFlux, incompletes, motifs, OBJECTIF, passage } from '../pilotage.js';
import { finale, operation } from '../operation.js';
import { jourSimple } from '../suivi.js';
import { coche, compter, courbe, esc, flux, fleche, nb, txt } from '../dessin.js';
import { heuresParSemaine, metiers, part, semaines, surProjet } from '../equipe.js';
import { postes } from '../postes.js';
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

// Le temps de l'équipe : ce qui fait tourner la journée, ce qui l'améliore. Une marche à chaque fichier remplacé.
function balance() {
  const h = metiers.map((id) => ({ id, avant: heuresParSemaine(id, 'avant'), apres: heuresParSemaine(id, 'maintenant') })).sort((a, b) => b.apres - a.apres), max = Math.max(...h.map((x) => x.apres)), pc = (x) => `${Math.round(x * 100)}&nbsp;%`;
  const total = h.reduce((n, x) => n + x.apres, 0), pris = surProjet.flat().reduce((n, [, x]) => n + x, 0), nom = (id) => brasserie.etapes[id].metier;
  return `<section class="bloc bloc--carte balance"><h2>Faire tourner la journée, ou l’améliorer</h2><p class="chapo">Chaque fichier Excel remplacé rend des heures à l’équipe. Elles ne servent pas à faire plus de plans : elles servent à chercher les causes et à mener les projets.</p>
    <div class="balance__corps"><div><p class="balance__n"><span class="grand">${pc(part('maintenant'))}</span><span>du temps de l’équipe sert à améliorer. C’était ${pc(part('avant'))} en semaine ${semaines[0].s}.</span></p>
      <div class="balance__semaines">${semaines.map((x, i) => { const qui = x.nouveaux.map((id) => `l’écran « ${postes[id].plan.toLowerCase()} » remplace le fichier`).join(', '); return `<div tabindex="0" data-bulle="${esc(`Semaine ${x.s} : ${Math.round(x.ameliorer * 100)} % pour améliorer${qui ? `. Cette semaine, ${qui}` : ''}`)}" style="--d:${i * 50}ms"><u style="height:${x.tenir * 100}%"></u><i style="height:${x.ameliorer * 100}%"></i>${x.nouveaux.length ? '<em></em>' : ''}<small>S${x.s}</small></div>`; }).join('')}</div>
      <p class="cle"><span><i class="ameliorer"></i>Améliorer</span><span><i class="tourner"></i>Faire tourner</span><span><i class="remplace"></i>Un fichier Excel remplacé</span></p></div>
    <div><h3>Heures pour améliorer, par semaine</h3><ul class="balance__metiers">${h.map((x) => `<li><span>${esc(nom(x.id))}</span><div><i style="width:${(x.apres / max) * 100}%"></i><u style="left:${(x.avant / max) * 100}%"></u></div><b>${nb(x.apres)}&nbsp;h</b></li>`).join('')}</ul><p class="balance__note">Le trait : avant l’outil. Au total, ${nb(total)}&nbsp;heures par semaine, dont ${pris} sur les trois projets en cours. <button class="lien" data-aller="projets">Voir les projets</button></p></div></div></section>`;
}

export function pilotage({ etat, aller }) {
  const fin = incompletes.at(-1), debut = incompletes[0];
  const seules = allouer(TOUTES).filter((c) => c.statut === 'auto').length, reste = cas.filter((c) => !(c.id in etat.decisions)).length;
  const o = operation(etat.operation), pret = etat.operation.decidee;
  const suiteOperation = pret ? `La fin est préparée : la ligne repasse sur la classique le ${jourSimple(o.retour.jour)}.` : `Avec le plan actuel, ${o.fin === null ? 'l’édition tient jusqu’à la finale' : `l’édition manque dès le ${jourSimple(o.fin)}`}, et il reste des canettes vides pour ${nb(o.canettes)} palettes.`;
  const sous = (id) => (id === 'allocation' && !reste ? 'Tout est décidé' : id === 'allocation' ? `${reste} à décider` : etatDuFlux[id]?.t);
  return {
    suite: ['La journée de son équipe, heure par heure', 'journee'],
    html: `
    <header class="tete"><h1>Mardi 8 juin, 8 h</h1><p>La journée du responsable supply chain commence ici. Son équipe, elle, travaille dans <button class="lien" data-aller="journee">la journée</button> et <button class="lien" data-aller="flux">le flux</button>.</p></header>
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
    ${balance()}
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

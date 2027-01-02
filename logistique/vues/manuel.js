// Le manuel : les règles de l'équipe, écrites une fois, appliquées par l'outil. Les couper montre ce qu'elles épargnent.
import { brasserie } from '../brasserie.js';
import { bilan, MINUTES } from '../journee.js';
import { ecarts, justesse, SEMAINES } from '../metiers.js';
import { graphique } from '../graphique.js';
import { regleProposee, regles } from '../pilotage.js';
import { temps } from '../operation.js';
import { coche, compter, esc, heures, nb, txt } from '../dessin.js';

export function manuel({ etat, aller, redessiner }, ouverte) {
  const b = bilan(etat.regles);
  const ligne = (r, n) => {
    const on = r === regleProposee ? etat.alerte : etat.regles[r.id], neuve = r === regleProposee && !etat.alerte;
    return `<li class="regle${on ? ' on' : ''}${neuve ? ' regle--neuve' : ''}"><details ${ouverte === r.id ? 'open' : ''} name="regle"><summary><span><b>${txt(r.nom)}</b><small>${txt(r.alors)}</small></span><span class="regle__ou">${esc(brasserie.etapes[r.etape].nom)}</span><span class="regle__n">${neuve ? 'À valider' : r === regleProposee ? 'Appliquée dès demain' : on ? `${n} cas réglés` : `${n} cas à la main`}</span></summary>
      <div class="regle__corps"><p><small>Quand</small>${txt(r.quand)}</p><p><small>Pourquoi</small>${txt(r.pourquoi)}</p><p><small>Avant, c’était où</small>${txt(r.avant)}.</p></div></details>
      ${neuve ? '<button class="btn" data-valider>Valider la règle</button>' : r === regleProposee ? `<span class="valide">${coche}Validée</span>` : `<button class="inter" role="switch" aria-checked="${on}" data-regle="${r.id}" aria-label="${esc(r.nom)}"><i></i></button>`}</li>`;
  };
  return {
    suite: ['Voir ce que les projets ont changé', 'projets'],
    html: `
    <header class="tete"><h1>Vos règles, écrites une fois, appliquées partout</h1><p>L’équipe les connaît déjà. Elles vivent dans les têtes, les mails et les macros. On les écrit, puis l’informatique les suit. Il n’y a pas d’IA ici.</p></header>
    <section class="rendu"><div><p class="grand"><span data-auto>${nb(b.auto)}</span></p><p>cas réglés aujourd’hui sans que personne n’y touche</p></div>
      <div><p class="grand"><span data-temps>${heures(b.minutes)}</span></p><p>rendues à l’équipe, à ${MINUTES} minutes le cas. Chez vous, on le mesure.</p></div>
      <div class="part"><div class="part__barre" role="img" aria-label=""><i></i></div><p data-part></p></div></section>
    <section class="bloc"><ul class="regles">${ligne(regleProposee)}${regles.map((r) => ligne(r, b.comptes[r.id])).join('')}</ul>
      <p class="chapo">Coupez une règle : ses cas retournent à la main, ici et dans le flux.</p></section>
    <section class="bloc bloc--carte procedure"><div><h2>Une opération a aussi sa procédure</h2><p class="chapo">Lancer une édition limitée, puis l’arrêter : ça n’arrive pas chaque jour, alors on oublie. Autant l’écrire.</p><button class="btn btn--clair" data-aller="operation">Voir l’opération football</button></div><ol>${temps.map(([t]) => `<li>${esc(t)}</li>`).join('')}</ol></section>
    <section class="bloc bloc--carte verif"><h2>L’outil aussi se corrige</h2><p class="chapo">Chaque semaine, on compte ses propositions gardées telles quelles. Les autres, quelqu’un les a changées : c’est là qu’on apprend.</p>
      <p class="constat"><b>${justesse.at(-1)}&nbsp;% gardées telles quelles</b>, contre ${justesse[0]}&nbsp;% il y a trois mois. Viser 100&nbsp;% serait une erreur : le terrain en saura toujours plus que l’outil.</p>
      <div class="verif__graphe"></div>
      <h3>Ce que l’équipe a vu, et ce qu’on a changé</h3>
      <ul class="ecarts">${etat.ecarts.map((x) => `<li class="neuf"><span>S23</span><p><b>${txt(x.raison)}</b>${esc(x.quoi)}, ${esc(x.ou[0].toLowerCase() === 't' ? x.ou.toLowerCase() : x.ou)}<button class="lien" data-revoir="${x.e}|${x.p}">Revoir le graphique</button></p><em>À relire vendredi</em></li>`).join('')}${ecarts.map((x) => `<li><span>S${x.s}</span><p><b>${txt(x.vu)}</b>${txt(x.fait)}</p><em>${coche}Corrigé</em></li>`).join('')}</ul></section>`,
    apres(el) {
      graphique(el.querySelector('.verif__graphe'), { points: SEMAINES.map((s) => ({ court: `S${s}`, long: `Semaine ${s}` })), unite: 'propositions sur 100', haut: 240, resume: 'Propositions de l’outil, par semaine.', series: [
        { id: 'gardees', nom: 'Gardées telles quelles', type: 'barre', couleur: 'var(--vert-vif)', v: justesse },
        { id: 'changees', nom: 'Changées par l’équipe', type: 'barre', couleur: 'var(--ambre)', v: justesse.map((n) => 100 - n) }] });
      for (const r of el.querySelectorAll('[data-revoir]')) r.onclick = () => { const [e, p] = r.dataset.revoir.split('|'); Object.assign(etat.suivi, { e, p }); etat.descendre = true; aller('flux/allocation'); };
      let avant = b;
      const maj = () => {
        const n = bilan(etat.regles);
        compter(el.querySelector('[data-auto]'), n.auto, { de: avant.auto, ms: 500 });
        compter(el.querySelector('[data-temps]'), n.minutes, { de: avant.minutes, ms: 500, format: (m) => heures(Math.round(m)) });
        const t = n.main ? `${n.main} cas sur ${n.total} retournent à la main.` : 'Aucun cas ne reste à la main.';
        el.querySelector('.part i').style.width = `${(n.auto / n.total) * 100}%`;
        el.querySelector('[data-part]').textContent = t; el.querySelector('.part__barre').setAttribute('aria-label', t);
        avant = n;
      };
      maj();
      for (const i of el.querySelectorAll('[data-regle]')) i.onclick = () => {
        const id = i.dataset.regle, on = (etat.regles[id] = !etat.regles[id]);
        i.setAttribute('aria-checked', on); i.closest('.regle').classList.toggle('on', on);
        i.closest('.regle').querySelector('.regle__n').textContent = `${b.comptes[id]} cas ${on ? 'réglés' : 'à la main'}`;
        maj();
      };
      const v = el.querySelector('[data-valider]');
      if (v) v.onclick = () => { etat.alerte = true; const y = scrollY; redessiner(); scrollTo(0, y); };
    },
  };
}

// La coque de l'outil : le menu, le passage d'une vue à l'autre, et ce que le visiteur a décidé.
import { brasserie } from './brasserie.js';
import { TOUTES } from './journee.js';
import { depart } from './operation.js';
import { cas } from './pilotage.js';
import { calcul, retenus, sujets } from './vente.js';
import { esc, fleche, immobile, poserBulle, txt } from './dessin.js';
import { contexte } from './vues/contexte.js';
import { pilotage } from './vues/pilotage.js';
import { matinee } from './vues/matinee.js';
import { flux } from './vues/flux.js';
import { enquete } from './vues/enquete.js';
import { manuel } from './vues/manuel.js';
import { projets } from './vues/projets.js';
import { vueOperation } from './vues/operation.js';
import { donnees } from './vues/donnees.js';
import { bandeau, vous } from './vues/vous.js';

const vues = { contexte, pilotage, journee: matinee, flux, enquete, manuel, projets, operation: vueOperation, donnees, vous };
// Le fil de la démo, dans l'ordre où elle se raconte.
const parcours = ['contexte', 'pilotage', 'journee', 'flux', 'enquete', 'manuel', 'projets', 'operation', 'donnees', 'vous'];
const icone = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
// Le menu : l'adresse, le nom, le nom court pour un téléphone, le dessin. Ceux de « L'outil » restent en bas de l'écran d'un téléphone, sauf l'opération, rangée dans « Plus ».
const menu = [
  ['', [['contexte', 'Contexte', 'Contexte', 'M12 21S5 14.5 5 9.5A7 7 0 0 1 19 9.5C19 14.5 12 21 12 21ZM12 12A2.5 2.5 0 1 0 12 7A2.5 2.5 0 0 0 12 12Z']]],
  ['L’outil', [
    ['pilotage', 'Pilotage', 'Pilotage', 'M4 20V12H8V20ZM10 20V4H14V20ZM16 20V9H20V20Z'],
    ['journee', 'La journée', 'Journée', 'M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM12 7V12L16 14'],
    ['flux', 'Le flux', 'Le flux', 'M2 9H7V15H2ZM17 9H22V15H17ZM7 12H16M13 9L16 12L13 15M19.5 9V3M19.5 15V21'],
    ['operation', 'L’opération', 'Opération', 'M4 21V3M4 4H19L15 8.5L19 13H4'],
    ['donnees', 'Les données', 'Données', 'M4 6C4 4 8 3 12 3S20 4 20 6S16 9 12 9S4 8 4 6ZM4 6V18C4 20 8 21 12 21S20 20 20 18V6M4 12C4 14 8 15 12 15S20 14 20 12'],
  ]],
  ['S’améliorer', [
    ['manuel', 'Le manuel', 'Manuel', 'M5 4H19V20H5ZM9 4V20M12 9H16M12 13H16'],
    ['projets', 'Les projets', 'Projets', 'M3 6H12M7 12H17M12 18H21M3 3V21'],
  ]],
];

export function monter(hote) {
  const etat = {
    regles: { ...TOUTES }, decisions: {}, pistes: {}, alerte: false, suivi: null, ecarts: [], operation: { ...depart }, plans: {}, mode: 'maintenant', reprises: [],
    vous: {}, chiffres: Object.fromEntries(Object.entries(calcul).map(([id, c]) => [id, c.depart])),
  };
  const entree = ([id, nom, court, d]) => `<button data-aller="${id}">${icone(d)}<span data-court="${esc(court)}">${esc(nom)}</span><i class="pastille" data-pastille="${id}" hidden></i></button>`;
  const liste = menu.map(([titre, l]) => `<div class="groupe${titre === 'L’outil' ? ' groupe--outil' : ''}">${titre ? `<p>${titre}</p>` : ''}${l.map(entree).join('')}</div>`).join('');
  const porte = '<button class="porte" data-aller="vous"><span>Et chez vous ?</span><i class="pastille" data-pastille="vous" hidden></i></button>';
  hote.innerHTML = `<div class="app">
    <aside class="rail">
      <button class="rail__marque" data-aller="contexte" aria-label="${esc(brasserie.nom)}, revenir au début">${brasserie.logo}<b>${esc(brasserie.nom)}</b></button>${porte}
      <nav aria-label="L’outil">${liste}<button class="plus" data-plus aria-haspopup="dialog">${icone('M4 6H20M4 12H20M4 18H20')}<span>Plus</span></button></nav>
      <p class="rail__ada"><span>Une démonstration</span> <a href="/">ADA’s Group</a></p>
    </aside>
    <div class="scene">
      <p class="avis">Démonstration, réponses préparées, données fictives</p>
      <main tabindex="-1"></main>
    </div></div>
    <dialog class="feuille feuille--menu" aria-label="Toute la démo">${liste}${porte}<button class="btn btn--clair" data-fermer>Fermer</button></dialog>`;
  const main = hote.querySelector('main'), feuille = hote.querySelector('.feuille--menu');
  let ici = '';
  // Une vue a son adresse, à garder ou à envoyer : #flux-allocation.
  const lue = () => location.hash.slice(1).replace('-', '/') || 'contexte';
  const question = (adresse) => sujets.find((s) => s.vue === adresse || s.vue === adresse.split('/')[0]);

  // Les pastilles : ce qui attend une décision, et les sujets retenus par le visiteur.
  function pastilles() {
    const n = { flux: cas.filter((c) => !(c.id in etat.decisions)).length, operation: etat.operation.decidee ? 0 : 1, vous: retenus(etat.vous).length };
    for (const p of hote.querySelectorAll('[data-pastille]')) { const v = n[p.dataset.pastille] ?? 0; p.hidden = !v; p.textContent = v; }
  }
  function rendre(adresse) {
    const [nom, sous] = adresse.split('/');
    const v = (vues[nom] ?? contexte)(ctx, sous), s = question(adresse), pas = parcours.indexOf(vues[nom] ? nom : 'contexte');
    main.className = `vue vue--${vues[nom] ? nom : 'contexte'}`;
    main.onclick = null; main.quandRepondu = null;
    main.innerHTML = v.html + (s ? bandeau(s, etat) : '') + (v.suite ? `<button class="suite" data-aller="${v.suite[1]}" style="--pas:${(pas + 1) / parcours.length}"><small>Ensuite</small><span>${txt(v.suite[0])}</span>${fleche}</button>` : '');
    const actif = nom === 'enquete' ? 'flux' : nom;
    for (const b of hote.querySelectorAll('.rail [data-aller], .feuille--menu [data-aller]')) b.toggleAttribute('aria-current', b.dataset.aller === actif && !b.matches('.rail__marque'));
    hote.querySelector('.plus').toggleAttribute('aria-current', ['contexte', 'manuel', 'projets', 'operation'].includes(actif));
    v.apres?.(main, etat);
    pastilles();
  }
  function aller(adresse) {
    if (feuille.open) feuille.close();
    if (adresse === ici) return;
    const premiere = !ici;
    ici = adresse;
    const faire = () => { rendre(adresse); scrollTo(0, 0); };
    if (document.startViewTransition && !immobile()) document.startViewTransition(faire); else faire();
    const lien = `#${adresse.replace('/', '-')}`;
    try { if (location.hash !== lien) history[premiere ? 'replaceState' : 'pushState'](null, '', lien); } catch { /* un cadre peut l'interdire */ }
  }
  // Change l'état puis redessine la vue sur place, sans bouger la page.
  const ctx = { etat, aller, redessiner: () => rendre(ici) };

  hote.addEventListener('click', (ev) => {
    const c = ev.target.closest('[data-aller]'), r = ev.target.closest('[data-repondre]');
    if (c) aller(c.dataset.aller);
    else if (r) {
      const [id, n] = r.dataset.repondre.split('|');
      etat.vous[id] = Number(n);
      const b = main.querySelector('.chezvous');
      if (b) { b.outerHTML = bandeau(sujets.find((s) => s.id === id), etat); main.querySelector(`[data-repondre="${id}|${n}"]`).focus({ preventScroll: true }); } else for (const x of r.parentElement.children) x.setAttribute('aria-pressed', x === r);
      main.quandRepondu?.();
    } else if (ev.target.closest('[data-plus]')) feuille.showModal();
    else if (ev.target === feuille || ev.target.closest('[data-fermer]')) feuille.close();
    pastilles();
  });
  addEventListener('popstate', () => aller(lue()));
  poserBulle(hote);
  aller(lue());
}

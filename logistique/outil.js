// La coque de l'outil : le menu, le passage d'une vue à l'autre, et ce que le visiteur a décidé.
import { brasserie } from './brasserie.js';
import { TOUTES } from './journee.js';
import { esc, fleche, immobile, poserBulle, txt } from './dessin.js';
import { contexte } from './vues/contexte.js';
import { pilotage } from './vues/pilotage.js';
import { flux } from './vues/flux.js';
import { enquete } from './vues/enquete.js';
import { manuel } from './vues/manuel.js';
import { projets } from './vues/projets.js';

const vues = { contexte, pilotage, flux, enquete, manuel, projets };
const icone = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
const menu = [
  ['contexte', 'Contexte', 'M12 21S5 14.5 5 9.5A7 7 0 0 1 19 9.5C19 14.5 12 21 12 21ZM12 12A2.5 2.5 0 1 0 12 7A2.5 2.5 0 0 0 12 12Z'],
  ['pilotage', 'Pilotage', 'M4 20V12H8V20ZM10 20V4H14V20ZM16 20V9H20V20Z'],
  ['flux', 'Le flux', 'M2 9H7V15H2ZM17 9H22V15H17ZM7 12H16M13 9L16 12L13 15M19.5 9V3M19.5 15V21'],
  ['manuel', 'Le manuel', 'M5 4H19V20H5ZM9 4V20M12 9H16M12 13H16'],
  ['projets', 'Les projets', 'M3 6H12M7 12H17M12 18H21M3 3V21'],
];

export function monter(hote) {
  const etat = { regles: { ...TOUTES }, decisions: {}, pistes: {}, alerte: false, suivi: null, ecarts: [] };
  hote.innerHTML = `<div class="app">
    <aside class="rail">
      <div class="rail__marque">${brasserie.logo}<b>${esc(brasserie.nom)}</b></div>
      <nav aria-label="Les vues">${menu.map(([id, nom, d]) => `<button data-aller="${id}">${icone(d)}<span>${esc(nom)}</span></button>`).join('')}</nav>
      <p class="rail__qui">Vous êtes responsable supply chain.</p>
      <p class="rail__ada"><a href="/">ADA’s Group</a></p>
    </aside>
    <div class="scene">
      <p class="avis">Démonstration, réponses préparées, données fictives</p>
      <main tabindex="-1"></main>
    </div></div>`;
  const main = hote.querySelector('main');
  let ici = '';
  // Une vue a son adresse, à garder ou à envoyer : #flux-allocation.
  const lue = () => location.hash.slice(1).replace('-', '/') || 'contexte';

  function rendre(adresse) {
    const [nom, sous] = adresse.split('/');
    const v = (vues[nom] ?? contexte)(ctx, sous);
    main.className = `vue vue--${vues[nom] ? nom : 'contexte'}`;
    main.innerHTML = v.html + (v.suite ? `<button class="suite" data-aller="${v.suite[1]}"><small>Ensuite</small><span>${txt(v.suite[0])}</span>${fleche}</button>` : '');
    const actif = nom === 'enquete' ? 'flux' : nom;
    for (const b of hote.querySelectorAll('.rail nav button')) b.toggleAttribute('aria-current', b.dataset.aller === actif);
    v.apres?.(main);
  }
  function aller(adresse) {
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

  hote.addEventListener('click', (ev) => { const c = ev.target.closest('[data-aller]'); if (c) aller(c.dataset.aller); });
  addEventListener('popstate', () => aller(lue()));
  poserBulle(hote);
  aller(lue());
}

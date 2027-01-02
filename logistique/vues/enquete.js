// Remonter une rupture jusqu'à sa cause, puis choisir une piste à présenter au comité.
import { brasserie } from '../brasserie.js';
import { cas, causes, outils } from '../pilotage.js';
import { coche, esc, flux, txt } from '../dessin.js';
import { Annule, creerDeroule } from '../../moteur/deroule.js';

const deroule = creerDeroule();

export function enquete({ etat, aller, redessiner }, id) {
  const c = cas.find((x) => x.id === id) ?? cas[0];
  const choisie = etat.pistes[c.id];
  return {
    suite: choisie ? ['Écrire la règle dans le manuel', 'manuel/alerte'] : null,
    html: `
    <header class="tete"><h1>Pourquoi <span class="lie">manquait-il</span> ${txt(`${c.manque} palettes à ${c.entrepot} ?`)}</h1><p>Le client est dépanné. On remonte maintenant le flux, étape par étape.</p>
      <div class="choix" role="group" aria-label="La rupture à remonter">${cas.map((x) => `<button data-aller="enquete/${x.id}" aria-pressed="${x === c}">${esc(x.client)}</button>`).join('')}</div></header>
    <section class="bloc bloc--carte">${flux(brasserie.etapes)}</section>
    <section class="bloc trace"><div class="trace__tete"><h2>Ce que chaque outil savait</h2><button class="lien" data-vite>Tout afficher</button></div><ol></ol><div class="trouve" hidden>
      <div class="verdict"><p><small>On aurait noté</small><s>${esc(c.note)}</s></p><p><small>La cause</small><b>${esc(causes[c.cause])}</b></p><p class="verdict__ou">${txt(c.ou)}</p></div>
      <div class="ia"><div><h2>L’IA a relu quatre semaines de ruptures</h2><p>${txt(c.constat)}</p><p class="ia__note">Elle peut le faire parce que les données sont enfin au même endroit. Elle propose, le comité décide.</p></div>
        <div class="pistes" role="group" aria-label="Trois pistes">${c.pistes.map((p) => `<button data-piste="${p.id}" aria-pressed="${choisie === p.id}"><b>${txt(p.t)}</b><span><small>Pour</small>${txt(p.pour)}</span><span><small>Contre</small>${txt(p.contre)}</span><em>${choisie === p.id ? `${coche}Au comité de vendredi` : 'Présenter au comité'}</em></button>`).join('')}</div></div></div></section>`,
    async apres(el) {
      const liste = el.querySelector('ol'), vite = el.querySelector('[data-vite]');
      const attendre = deroule.demarrer();
      vite.onclick = () => deroule.accelerer();
      for (const b of el.querySelectorAll('[data-piste]')) b.onclick = () => { etat.pistes[c.id] = b.dataset.piste; const y = scrollY; redessiner(); scrollTo(0, y); document.querySelector('.suite')?.scrollIntoView({ block: 'end', behavior: 'smooth' }); };
      if (choisie) deroule.accelerer();
      try {
        if (!choisie) setTimeout(() => el.querySelector('.bloc').scrollIntoView({ block: 'start', behavior: 'smooth' }), 500);
        await attendre(1100);
        for (const [i, p] of c.pas.entries()) {
          const o = outils[p.outil];
          for (const g of el.querySelectorAll(`g[data-etape="${p.etape}"]`)) {
            g.classList.add('lue'); g.style.setProperty('--teinte', `var(--${o.teinte})`);
            g.querySelector('.numero text').textContent = i + 1;
          }
          liste.insertAdjacentHTML('beforeend', `<li style="--teinte:var(--${o.teinte})"><b>${esc(brasserie.etapes[p.etape].nom)}</b><p>${txt(p.t)}</p><p class="ou-ecrit"><i></i>${esc(o.nom)}</p></li>`);
          await attendre(1700);
        }
        vite.hidden = true;
        el.querySelector('.trouve').hidden = false;
        if (!choisie) el.querySelector('.verdict').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } catch (e) { if (!(e instanceof Annule)) throw e; }
    },
  };
}

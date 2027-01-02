// Le cadre de la démo : qui est Houblonval, ce qu'elle vend, et comment une bière arrive chez le client.
import { brasserie as b } from '../brasserie.js';
import { ordrePostes, postes } from '../postes.js';
import { carte, compter, esc, fleche, flux, nb, txt } from '../dessin.js';

// La fiche d'une étape, sous le schéma ou dans une feuille sur téléphone.
const fiche = (e) => `<div><h3>${txt(e.question)}</h3><p>${esc(e.metier)}<br><small>Dans les offres d’emploi : ${esc(e.aussi)}</small></p></div>
  <div><h4>Le travail</h4><p>${txt(e.fait)}</p></div><div><h4>Ce qui casse</h4><p>${txt(e.casse)}</p></div>`;

export function contexte() {
  return {
    suite: ['Voir l’outil de l’équipe', 'pilotage'],
    html: `
    <section class="heros"><div class="heros__texte"><small class="heros__pour">${txt(b.pour)}</small><h1>${esc(b.titre)}</h1><p>${txt(b.texte)}</p>
      <dl>${b.chiffres.map((c) => `<div><dt>${nb(c.n)}</dt><dd>${txt(c.t)}</dd></div>`).join('')}</dl>
      <div class="heros__actions"><button class="btn" data-aller="pilotage">Ouvrir l’outil</button><button class="btn btn--clair" data-aller="vous">Et chez vous ?</button></div></div>${carte(b)}
      <p class="heros__cle"><span><i class="carre"></i>Brasserie</span><span><i></i>Entrepôt</span></p></section>
    <section class="bloc montre"><h2>${txt(b.montre.titre)}</h2><p class="chapo">${txt(b.montre.texte)}</p>
      <dl>${b.montre.points.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${txt(d)}</dd></div>`).join('')}</dl>
      <div class="places"><h3>Prenez la place de quelqu’un</h3><button class="places__chef" data-aller="pilotage"><b>Responsable supply chain</b><span>Toute la journée sur un écran</span>${fleche}</button><ul>${ordrePostes.map((id) => `<li><button data-aller="flux/${id}" data-poste><b>${esc(b.etapes[id].metier)}</b><span>${txt(postes[id].plan)}</span></button></li>`).join('')}</ul></div></section>
    <section class="bloc deux"><div><h2>Ce qu’on vend</h2>
      <table class="gamme"><thead><tr><th><span class="cache">Bière</span></th>${b.formats.map((f) => `<th scope="col">${esc(f.nom)}</th>`).join('')}</tr></thead>
      <tbody>${b.bieres.map((x) => `<tr class="${x.limitee ? 'limitee' : ''}"><th scope="row"><i style="background:${x.robe}"></i>${esc(x.nom)}</th>${b.formats.map((f) => `<td>${x.en.includes(f.id) ? '<i></i><span class="cache">oui</span>' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div><h2>Deux risques à tenir ensemble</h2>${b.risques.map((r) => `<div class="risque"><p class="risque__image" aria-hidden="true">${[...r.image].map((x) => `<i class="${{ '#': 'plein', o: 'vide', x: 'perdu' }[x]}"></i>`).join('')}</p><h3>${esc(r.nom)}</h3><p>${txt(r.t)}</p></div>`).join('')}</div></section>
    <section class="bloc"><h2>Comment une bière arrive chez le client</h2><p class="chapo">Deux mouvements se rejoignent : le stock que l’on place, et la commande qui tombe. Touchez une étape.</p>
      ${flux(b.etapes)}<div class="fiche fiche--bas" aria-live="polite"></div></section>
    <p class="note-bas">Houblonval n’existe pas. Les villes servent de décor, les chiffres et les clients sont inventés.</p>
    <dialog class="feuille" aria-label="Une étape du flux"><div class="fiche"></div><button class="btn fermer">Fermer</button></dialog>`,
    apres(el, etat) {
      for (const p of el.querySelectorAll('[data-poste]')) p.onclick = () => { etat.auPoste = true; };
      el.querySelectorAll('.heros dt').forEach((d, i) => compter(d, b.chiffres[i].n, { ms: 1400 }));
      const bas = el.querySelector('.fiche--bas'), feuille = el.querySelector('dialog');
      const montrer = (id, clic) => {
        for (const g of el.querySelectorAll('.boite')) g.classList.toggle('ici', g.dataset.etape === id);
        bas.innerHTML = fiche(b.etapes[id]);
        if (clic && matchMedia('(max-width:760px)').matches) { feuille.firstElementChild.innerHTML = bas.innerHTML; feuille.showModal(); }
      };
      surEtape(el, (id) => montrer(id, true));
      feuille.addEventListener('click', (ev) => { if (ev.target === feuille || ev.target.closest('.fermer')) feuille.close(); });
      montrer('allocation');
    },
  };
}

// Le clic et le clavier sur les étapes d'un schéma.
export function surEtape(el, faire) {
  for (const g of el.querySelectorAll('g[data-etape]')) {
    g.addEventListener('click', () => faire(g.dataset.etape));
    g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); faire(g.dataset.etape); } });
  }
}

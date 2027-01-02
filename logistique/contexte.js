// Affiche le contexte de la démo : où, quoi, le flux en T couché, et la rupture que l'on remonte.
import { esc } from '../moteur/rendu.js';
import { creerDeroule, Annule } from '../moteur/deroule.js';
import { pays } from './carte.js';

const insecables = (t) => t.replace(/ ([:?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const txt = (t) => insecables(esc(t));

// ---------- La carte ----------
function htmlCarte(b) {
  const nom = (s) => `<text x="${s.x + s.cote * 12}" y="${s.y + 5}" text-anchor="${s.cote < 0 ? 'end' : 'start'}">${esc(s.nom)}</text>`;
  return `<svg class="carte-pays" viewBox="0 0 384 480" role="img" aria-label="${b.brasseries.length} brasseries et ${b.entrepots.length} entrepôts, en France, en Belgique et aux Pays-Bas">
    ${Object.values(pays).map((d) => `<path class="terre" d="${d}"/>`).join('')}
    ${b.brasseries.flatMap((x) => b.entrepots.map((e) => `<path class="trajet" d="M${x.x},${x.y}L${e.x},${e.y}"/>`)).join('')}
    ${b.entrepots.map((e) => `<circle cx="${e.x}" cy="${e.y}" r="6"/>${nom(e)}`).join('')}
    ${b.brasseries.map((x) => `<rect x="${x.x - 7}" y="${x.y - 7}" width="14" height="14"/>${nom(x)}`).join('')}
  </svg>`;
}

// ---------- Le T couché ----------
// Deux dessins du même flux : à plat sur un grand écran, debout sur un téléphone.
const LARGE = {
  vue: '0 0 1200 448', l: 168, h: 64,
  boites: { prevision: [104, 184], matieres: [320, 184], production: [536, 184], deploiement: [752, 184], commande: [1096, 56], allocation: [1096, 184], chargement: [1096, 296], client: [1096, 408] },
  fils: ['M188,184H230', 'M404,184H446', 'M620,184H662', 'M836,184H1006', 'M1096,88V146', 'M1096,216V258', 'M1096,328V370'],
  retour: 'M1012,408H320V222',
  points: [[924, 184, 924, 212, 'middle'], [1096, 349, 1080, 354, 'end']],
  textes: [[20, 120, 'start', 'On fabrique et on place le stock, avant d’avoir la commande'], [992, 61, 'end', 'Le client commande'], [664, 396, 'middle', 'Le retour : caisses vides et remorques']],
};
const HAUT = {
  vue: '0 0 360 664', l: 176, h: 56, petite: 112,
  boites: { prevision: [128, 30], matieres: [128, 110], production: [128, 190], deploiement: [128, 270], commande: [303, 392], allocation: [128, 392], chargement: [128, 472], client: [128, 594] },
  fils: ['M128,58V76', 'M128,138V156', 'M128,218V236', 'M128,298V358', 'M246,392H222', 'M128,420V438', 'M128,500V560'],
  retour: 'M40,594H14V110H34',
  points: [[128, 328, 146, 333, 'start'], [128, 530, 146, 535, 'start']],
  textes: [[232, 26, 'start', 'On fabrique et'], [232, 44, 'start', 'on place le stock,'], [232, 62, 'start', 'sans attendre'], [232, 80, 'start', 'la commande'], [303, 352, 'middle', 'Le client demande'], [40, 646, 'start', 'Le retour : caisses vides et remorques']],
};
function htmlFlux(b, p, classe) {
  const boite = (id) => {
    const [x, y] = p.boites[id], l = id === 'commande' && p.petite ? p.petite : p.l, e = b.etapes[id];
    const bouton = e ? `data-etape="${id}" role="button" tabindex="0" aria-label="${esc(`${e.nom}, ${e.metier}`)}"` : '';
    return `<g class="boite ${id}" ${bouton}><rect x="${x - l / 2}" y="${y - p.h / 2}" width="${l}" height="${p.h}"/>
      <text class="nom" x="${x}" y="${y - 3}">${esc(e?.nom ?? 'Client livré')}</text><text x="${x}" y="${y + 17}">${esc(e?.metier ?? 'Centrale d’achat')}</text>
      <path class="bande" d="M${x - l / 2 + 3},${y - p.h / 2}v${p.h}"/><g class="numero"><circle cx="${x - l / 2}" cy="${y - p.h / 2}" r="11"/><text x="${x - l / 2}" y="${y - p.h / 2 + 5}"></text></g></g>`;
  };
  return `<svg class="flux ${classe}" viewBox="${p.vue}" aria-label="Le flux, de la prévision à la livraison">
    <defs><marker id="f-${classe}" viewBox="0 0 8 8" refX="1" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0L8,4L0,8Z"/></marker></defs>
    ${p.fils.map((d) => `<path class="fil" marker-end="url(#f-${classe})" d="${d}"/>`).join('')}
    <path class="fil retour" marker-end="url(#f-${classe})" d="${p.retour}"/>
    ${p.textes.map(([x, y, a, t]) => `<text class="note" x="${x}" y="${y}" style="text-anchor:${a}">${txt(t)}</text>`).join('')}
    ${Object.keys(p.boites).map(boite).join('')}
    <g class="boite transport" data-etape="transport" role="button" tabindex="0" aria-label="Transport, deux fois dans le flux">
      ${p.points.map(([x, y, tx, ty, a], i) => `<rect class="prise" x="${Math.min(x, tx) - 40}" y="${y - 22}" width="${a === 'middle' ? 80 : 130}" height="44"/><circle class="point" cx="${x}" cy="${y}" r="8"/><text class="nom" x="${tx}" y="${ty}" style="text-anchor:${a}">Transport</text>
      ${i === 0 ? `<g class="numero"><circle cx="${x}" cy="${y - 22}" r="11"/><text x="${x}" y="${y - 17}"></text></g>` : ''}`).join('')}</g>
  </svg>`;
}

function htmlEtape(e) {
  return `<div class="fiche__qui"><span class="mono">${esc(e.nom)}</span><h3>${txt(e.question)}</h3><p>${esc(e.metier)}<br><small>En anglais : ${esc(e.aussi)}</small></p></div>
    <div><span class="mono">Ce qu’il fait</span><p>${txt(e.fait)}</p></div><div><span class="mono">Ce qui casse</span><p>${txt(e.casse)}</p></div>`;
}

export function monter(hote, b) {
  const deroule = creerDeroule();
  const r = b.rupture;
  const nb = b.bieres.reduce((n, x) => n + x.en.length, 0);
  hote.innerHTML = `
  <div class="page stock contexte">
    <header class="entete">
      <a class="mono" href="/">ADA’s Group</a><span>Pilotage des stocks</span>
      <span class="avis">Démonstration, réponses préparées, données fictives</span>
    </header>
    <main class="outil">
      <div class="marque" style="--marque:${b.couleur}">${b.logo}<b>${esc(b.nom)}</b><span>Brasseur</span></div>
      <nav class="vues" aria-label="Les vues"><span class="vues__ici" aria-current="page">Le contexte</span><span>Les vues par métier<small>à venir</small></span></nav>

      <section class="ou">
        <div><h1>${esc(b.titre)}</h1><p class="chapo">${txt(b.texte)}</p>
          <div class="sites">
            <div><h2><i class="carre"></i>${b.brasseries.length} brasseries</h2><ul>${b.brasseries.map((x) => `<li><b>${esc(x.nom)}</b><span>${esc(x.fait)}</span></li>`).join('')}</ul></div>
            <div><h2><i></i>${b.entrepots.length} entrepôts</h2><ul>${b.entrepots.map((x) => `<li><b>${esc(x.nom)}</b><span>${x.camions} camions par jour au maximum</span></li>`).join('')}</ul></div>
          </div></div>
        ${htmlCarte(b)}
      </section>

      <section class="quoi">
        <div><h2>Ce qu’on vend</h2><p class="chapo">${b.bieres.length} bières, ${b.formats.length} formats, ${nb} références. Les caisses consignées ne se vendent qu’en Belgique et aux Pays-Bas.</p>
          <table><thead><tr><th scope="col"><span class="cache">Bière</span></th>${b.formats.map((f) => `<th scope="col">${esc(f.nom)}</th>`).join('')}</tr></thead>
          <tbody>${b.bieres.map((x) => `<tr class="${x.limitee ? 'limitee' : ''}"><th scope="row">${esc(x.nom)}</th>${b.formats.map((f) => `<td>${x.en.includes(f.id) ? '<i></i><span class="cache">oui</span>' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="risques"><h2>Deux risques à tenir ensemble</h2>${b.risques.map((x) => `<div><h3>${esc(x.nom)}</h3><p>${esc(x.t)}</p></div>`).join('')}</div>
      </section>

      <section class="comment">
        <div class="comment__tete"><div><h2>Comment une bière arrive chez le client</h2><p class="chapo">Deux flux se rejoignent : le stock que l’on place, et la commande qui tombe. <span class="consigne">Touchez une étape pour voir qui s’en occupe.</span></p></div>
          <button class="btn" data-suivre>${esc(r.bouton)}</button></div>
        ${htmlFlux(b, LARGE, 'large')}${htmlFlux(b, HAUT, 'haut')}
        <div class="fiche" aria-live="polite"></div>
        <div class="trace" hidden></div>
      </section>
      <p class="decide">${esc(b.nom)} n’existe pas. Les sites, les chiffres et les clients sont inventés.</p>
    </main>
  </div>
  <dialog class="feuille" aria-label="Une étape du flux"><div class="fiche"></div><button class="btn fermer">Fermer</button></dialog>`;

  const $ = (q) => hote.querySelector(q);
  const tous = (q) => hote.querySelectorAll(q);
  const fiche = $('.comment > .fiche'), trace = $('.trace'), feuille = $('dialog'), suivre = $('[data-suivre]');
  const etroit = () => matchMedia('(max-width: 760px)').matches;

  // ---------- Une étape ----------
  function montrer(id, auClic) {
    for (const g of tous('.boite')) g.classList.toggle('ici', g.dataset.etape === id);
    fiche.innerHTML = htmlEtape(b.etapes[id]);
    fiche.hidden = false;
    if (auClic && etroit()) { feuille.querySelector('.fiche').innerHTML = fiche.innerHTML; feuille.showModal(); }
  }

  // ---------- La rupture ----------
  function effacer() {
    for (const g of tous('.boite')) { g.classList.remove('ici', 'lue'); const n = g.querySelector('.numero text'); if (n) n.textContent = ''; }
  }
  async function remonter() {
    const attendre = deroule.demarrer();
    effacer();
    fiche.hidden = true; trace.hidden = false;
    trace.innerHTML = `<div class="trace__tete"><h3>${txt(r.depart)}</h3><button class="lien" data-vite>Tout afficher</button></div><ol></ol>`;
    trace.scrollIntoView({ block: etroit() ? 'start' : 'nearest', behavior: 'smooth' });
    const liste = trace.querySelector('ol');
    try {
      await attendre(900);
      for (const [i, p] of r.pas.entries()) {
        const o = b.outils[p.outil];
        for (const g of tous(`[data-etape="${p.etape}"]`)) {
          g.classList.add('lue'); g.style.setProperty('--teinte', `var(--${o.teinte})`);
          g.querySelector('.numero text').textContent = i + 1;
        }
        liste.insertAdjacentHTML('beforeend', `<li style="--teinte:var(--${o.teinte})"><span class="mono">${esc(b.etapes[p.etape].nom)}</span><p>${txt(p.t)}</p><p class="ou-ecrit"><i></i>${esc(o.nom)}</p></li>`);
        if (!etroit()) liste.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        await attendre(1900);
      }
      trace.querySelector('[data-vite]').remove();
      trace.insertAdjacentHTML('beforeend', `<p class="trace__fin">${txt(r.conclusion)}</p>
        <div class="face">${[r.avant, r.apres].map((x) => `<div><h3>${esc(x.titre)}</h3><p>${txt(x.t)}</p></div>`).join('')}</div>
        <p class="trace__question">${txt(r.question)}</p>`);
      if (!etroit()) trace.querySelector('.trace__question').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (e) { if (!(e instanceof Annule)) throw e; }
  }

  hote.addEventListener('click', (ev) => {
    const c = (q) => ev.target.closest(q);
    if (ev.target === feuille || c('.fermer')) return feuille.close();
    if (c('[data-suivre]')) return void remonter();
    if (c('[data-vite]')) return deroule.accelerer();
    if (c('[data-etape]')) return montrer(c('[data-etape]').dataset.etape, true);
  });
  hote.addEventListener('keydown', (ev) => {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('g[data-etape]')) { ev.preventDefault(); montrer(ev.target.dataset.etape, true); }
  });
  montrer('allocation');
}

// Monte l'outil de stock à partir de son scénario : la vue, et le panneau « Comment c'est fait ».
import { esc, htmlSegments, htmlFichier } from '../moteur/rendu.js';
import { LIENS } from '../moteur/liens.js';

const maj = (t) => t[0].toUpperCase() + t.slice(1);
const insecables = (t) => t.replace(/ ([:?!])/g, '\u00a0$1');
const etroit = () => matchMedia('(max-width: 760px)').matches;

export function monter(hote, sc) {
  const etat = { ...sc.depart };
  let fichier = null; // le fichier ouvert dans le panneau : { id, ligne }
  const p = sc.panneau;

  hote.innerHTML = `
  <div class="page stock">
    <header class="entete">
      <a class="mono" href="/">ADA’s Group</a><span>${esc(sc.titre)}</span>
      <span class="avis">Démonstration, réponses préparées, données fictives</span>
    </header>
    <div class="cote">
      <main class="outil">
        <div class="marque" style="--marque:${sc.marque.couleur}">${sc.marque.logo}<b>${esc(sc.marque.nom)}</b><span>${esc(sc.date)}</span></div>
        <nav class="vues" aria-label="Les vues">${sc.vues.map((v, i) => (i === 0
    ? `<span class="vues__ici" aria-current="page">${esc(v)}</span>` : `<span>${esc(v)}<small>à venir</small></span>`)).join('')}</nav>
        <div class="tete"><div><h1>${esc(sc.vues[0])}</h1><p class="bilan" role="status"></p></div>
          <button class="btn ouvrir" aria-expanded="false" aria-controls="panneau">${esc(p.titre)}</button></div>
        <div class="titres mono" aria-hidden="true"><span>Quand</span><span>Référence</span><span>Pourquoi</span><span>Client touché</span><span>Proposition</span></div>
        <ol class="ruptures"></ol>
        <p class="decide">L’outil propose, vous décidez. Rien ne part sans vous.</p>
      </main>
      <aside class="panneau" id="panneau" aria-label="${esc(p.titre)}" hidden>
        <div class="panneau__tete"><h2>${esc(p.titre)}</h2><button class="lien" data-fermer>Fermer</button></div>
        <div class="groupe"><p>${esc(p.intro)}</p>
          ${sc.briques.map((b) => `<div class="brique brique--lire on" style="--teinte:var(--${b.teinte})"><button class="brique__lire" data-lire="${b.id}" aria-expanded="false"><b>${esc(b.nom)}</b><span>${esc(b.phrase)}</span></button></div><div class="lecteur" data-fichier="${b.id}" hidden></div>`).join('')}</div>
        <div class="groupe"><h3>${esc(p.couper)}</h3><p>${esc(p.coupes)}</p>
          ${sc.regles.map((r) => `<div class="brique" data-regle="${r.id}" style="--teinte:var(--${sc.sources.regles.teinte})"><button class="inter" role="switch" aria-label="${esc(r.nom)}"><i></i></button><button class="brique__lire" tabindex="-1" aria-hidden="true"><b>${esc(r.nom)}</b><span>${esc(r.phrase)}</span></button></div>`).join('')}</div>
        <div class="groupe"><h3>${esc(p.reste)}</h3><p>${esc(p.resteIntro)}</p>
          <dl>${p.travail.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>
          <p>${esc(p.conclusion)}</p><a class="btn" href="${LIENS.rdv}">${esc(p.bouton)}</a></div>
      </aside>
    </div>
  </div>`;

  const $ = (q) => hote.querySelector(q);
  const page = $('.page'), panneau = $('.panneau'), ouvrir = $('.ouvrir'), liste = $('.ruptures');

  // ---------- La liste ----------
  const alerte = (a) => `<div class="alerte"><b>${esc(a.titre)}</b> ${esc(a.texte)} <button class="lien" data-remettre="${a.regle}">Remettre la règle</button></div>`;
  const cellule = (nom, cls, html) => `<div class="${cls}"><span class="mono">${nom}</span>${html}</div>`;

  function htmlRupture(r) {
    const jour = maj(sc.jours[r.jour]), pr = r.proposition, a = r.disparue ?? pr.impossible;
    const clients = r.clients.length
      ? r.clients.map((c) => `<p><b>${esc(c.client)}</b><br>${c.q} palettes, ${sc.jours[c.j]}</p>`).join('')
      : '<p>Aucune commande en attente</p>';
    const proposition = `<p class="${pr.impossible ? 'barre' : ''}"><b>${htmlSegments(pr.titre, sc.sources)}</b><br>${htmlSegments(pr.texte, sc.sources)}</p>`;
    return `<li data-id="${r.id}" tabindex="-1" class="${r.disparue ? 'disparue' : ''}">
      <div class="quand"><b class="${r.jour === 0 ? 'plein' : ''}">${jour}</b></div>
      <div class="ref"><h2>${esc(r.ref.nom)}</h2><p>Dépôt ${esc(sc.depots[r.id.split('.')[1]])}<br>${r.disponible} disponible${r.disponible > 1 ? 's' : ''}, il en manque${r.jour ? 'ra' : ''}&nbsp;${r.manque}</p></div>
      ${cellule('Pourquoi', 'cause', `<p><b>${esc(r.cause[0])}</b><br>${esc(r.cause[1])}</p>`)}
      ${cellule('Client touché', 'client', clients)}
      ${cellule('Proposition', 'proposition', r.disparue ? alerte(a) : proposition + (a ? alerte(a) : ''))}
    </li>`;
  }

  function peindre() {
    const toutes = sc.ruptures(etat), vues = toutes.filter((r) => !r.disparue);
    const ce = vues.filter((r) => r.jour === 0).length;
    $('.bilan').textContent = insecables(`${vues.length} ruptures sur ${sc.references.length * Object.keys(sc.depots).length} stocks suivis, en palettes : ${ce} aujourd’hui, ${vues.length - ce} d’ici lundi.`);
    liste.innerHTML = insecables(toutes.map(htmlRupture).join(''));
    for (const r of sc.regles) {
      const d = $(`[data-regle="${r.id}"]`);
      d.classList.toggle('on', etat[r.id]);
      d.querySelector('.inter').setAttribute('aria-checked', etat[r.id]);
    }
    peindreFichier();
  }

  // Une règle bouge : on montre tout de suite la ligne qui change.
  function regler(id, branchee) {
    const avant = new Map([...liste.children].map((li) => [li.dataset.id, li.innerHTML]));
    etat[id] = branchee;
    peindre();
    const changees = [...liste.children].filter((li) => avant.get(li.dataset.id) !== li.innerHTML);
    for (const li of changees) li.classList.add('change');
    montrer(changees[0]);
    return changees[0];
  }
  // Sur téléphone, le panneau couvre le bas de l'écran : la fin de la ligne, où est la proposition, se place juste au-dessus.
  function montrer(li) {
    li?.scrollIntoView({ block: etroit() ? 'end' : 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  // ---------- Le panneau ----------
  function basculer(ouvert) {
    panneau.hidden = !ouvert;
    page.classList.toggle('ouvert', ouvert);
    ouvrir.setAttribute('aria-expanded', ouvert);
    if (!ouvert) fichier = null;
    peindreFichier();
  }
  function peindreFichier() {
    const lues = sc.lecture(etat);
    for (const z of hote.querySelectorAll('[data-fichier]')) {
      const id = z.dataset.fichier, ici = fichier?.id === id;
      z.hidden = !ici;
      $(`[data-lire="${id}"]`).setAttribute('aria-expanded', ici);
      if (!ici) { z.innerHTML = ''; continue; }
      z.innerHTML = htmlFichier(sc.sources[id], { utiles: lues[id], vise: fichier.ligne });
      const paras = z.querySelectorAll('.lecteur__corps p');
      sc.sources[id].fichier.lignes.forEach((l, i) => { if (id === 'regles' && etat[l.id] === false) paras[i].classList.add('barre'); });
    }
  }
  function lire(id, ligne = null) {
    fichier = { id, ligne };
    if (panneau.hidden) basculer(true); else peindreFichier();
    const z = $(`[data-fichier="${id}"]`), cible = z.querySelector('.vise') ?? z;
    panneau.scrollTop += cible.getBoundingClientRect().top - panneau.getBoundingClientRect().top - 120;
  }

  // ---------- Les clics ----------
  hote.addEventListener('click', (ev) => {
    const c = (q) => ev.target.closest(q);
    if (c('.ouvrir')) return basculer(panneau.hidden);
    if (c('[data-fermer]')) { basculer(false); return ouvrir.focus(); }
    if (c('[data-remettre]')) return regler(c('[data-remettre]').dataset.remettre, true)?.focus({ preventScroll: true });
    if (c('[data-regle]')) { const id = c('[data-regle]').dataset.regle; return void regler(id, !etat[id]); }
    if (c('[data-lire]')) { const id = c('[data-lire]').dataset.lire; if (fichier?.id === id) { fichier = null; return peindreFichier(); } return lire(id); }
    if (c('[data-src]')) { lire(c('[data-src]').dataset.src, c('[data-src]').dataset.l); if (etroit()) montrer(c('li')); }
  });
  hote.addEventListener('keydown', (ev) => {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('span[data-src]')) { ev.preventDefault(); ev.target.click(); }
  });

  peindre();
}

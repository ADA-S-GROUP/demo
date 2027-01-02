// Le flux, étape par étape. En haut, l'histoire : une question, une image, qui fait quoi. En dessous, l'écran de travail, puis de quoi vérifier.
import { brasserie } from '../brasserie.js';
import { allouer, charger, commandes, entrepots, familles, LIMITE_QUAI, PLACES, produits, tousLesCamions, TOUTES, transport } from '../journee.js';
import { cas, etatDuFlux, regles, vues as images } from '../pilotage.js';
import { metier } from './metier.js';
import { poste } from './poste.js';
import { verifier } from './verifier.js';
import { coche, esc, fleche, immobile, nb, txt } from '../dessin.js';

const ordre = ['prevision', 'matieres', 'production', 'deploiement', 'allocation', 'chargement', 'transport'];
const suites = {
  prevision: ['Les matières', 'flux/matieres'], matieres: ['La production', 'flux/production'], production: ['Le déploiement', 'flux/deploiement'],
  deploiement: ['L’allocation', 'flux/allocation'], chargement: ['Le transport', 'flux/transport'], transport: ['Le manuel, d’où viennent ces règles', 'manuel'],
};
const villes = { strasbourg: 'Strasbourg', bruges: 'Bruges', rotterdam: 'Rotterdam' };
const image = (v, corps) => `<section class="bloc bloc--carte image"><h2>${txt(v.titre)}</h2>${corps}<p class="chapo">${txt(v.lecture)}</p></section>`;

// ---------- Une image par étape ----------
const dessins = {
  prevision() {
    const v = images.prevision, max = 180;
    return image(v, `<p class="cle"><span><i class="f-canettes"></i>Base, les commandes passées</span><span><i class="f-presentoirs"></i>Promotions</span></p>
      <div class="colonnes">${v.semaines.map((s, i) => `<div tabindex="0" data-bulle="Semaine ${s.s} : base ${s.base}, promotions ${s.promo}" style="--d:${i * 70}ms"><b>${s.base + s.promo}</b><i class="f-presentoirs${s.neuf ? ' neuf' : ''}" style="height:${(s.promo / max) * 220}px"></i><i class="f-canettes" style="height:${(s.base / max) * 220}px"></i><span>S${s.s}</span></div>`).join('')}</div>`);
  },
  matieres() {
    const v = images.matieres, max = 42;
    return image(v, `<div class="jauges" style="--seuil:${v.seuil / max}"><p class="jauges__seuil"><span>5 jours</span></p>${v.stocks.map(([n, j], i) => `<div class="jauge${j < v.seuil ? ' jauge--basse' : ''}"><span>${esc(n)}</span><div><i style="--v:${j / max};--d:${i * 60}ms"></i><b>${j}&nbsp;jours${j < v.seuil ? ', livraison en retard' : ''}</b></div></div>`).join('')}</div>`);
  },
  production() {
    const v = images.production;
    return image(v, `<div class="semaine">${v.jours.map(([j, biere, plan, fait, etat], i) => `<div class="${etat ? 'bouge' : ''}" style="--d:${i * 90}ms"><small>${esc(j)}</small><b>${esc(biere)}</b><span>${fait === null ? `${plan} prévues` : `${fait} sur ${plan}`}</span><em>${etat ? esc(etat[0].toUpperCase() + etat.slice(1)) : fait === null ? '' : `${coche}Tenu`}</em></div>`).join('')}</div>`);
  },
  chargement() {
    const v = images.chargement, max = 36;
    return image(v, `<div class="jauges jauges--quai" style="--seuil:${LIMITE_QUAI / max}"><p class="jauges__seuil"><span>30 camions</span></p>${entrepots.map((e, i) => { const trop = Math.max(0, e.commandes - LIMITE_QUAI); return `<div class="jauge${trop ? ' jauge--trop' : ''}"><span>${esc(e.nom)}</span><div><i style="--v:${(e.commandes - trop) / max};--d:${i * 60}ms"></i>${trop ? `<i class="trop" style="--v:${trop / max}"></i>` : ''}<b>${e.commandes}</b></div></div>`; }).join('')}</div>`);
  },
  transport() {
    const t = transport, v = images.transport, premier = t.trajets - t.refus;
    const genre = (i) => (i < premier ? 'premier' : i < premier + t.auSuivant ? 'suivant' : 'jour');
    return image(v, `<div class="parc">${Array.from({ length: t.trajets }, (_, i) => `<svg viewBox="0 0 20 12" class="${genre(i)}" style="--d:${i * 5}ms" aria-hidden="true"><path d="M0 1H12V9H0ZM13 4H17L20 7V9H13Z"/></svg>`).join('')}</div>
      <p class="cle cle--parc"><span><i class="premier"></i><b>${premier}</b> au premier transporteur sous contrat</span><span><i class="suivant"></i><b>${t.auSuivant}</b> au suivant sous contrat</span><span><i class="jour"></i><b>${t.prixDuJour}</b> au prix du jour</span></p>
      <div class="retours"><p><b>${t.retoursPleins} retours pleins sur ${t.trajets}</b><span>Caisses vides, palettes, matières. Les ${t.trajets - t.retoursPleins} autres roulent à vide, et se paient quand même.</span></p><div><i style="width:${(t.retoursPleins / t.trajets) * 100}%"></i></div></div>`);
  },
  deploiement: () => `<section class="bloc bloc--carte image"><h2>Les camions à construire pour demain</h2><div class="reglages">
      <div class="choix" role="group" aria-label="La brasserie">${Object.entries(villes).map(([id, n]) => `<button data-de="${id}" aria-pressed="${id === 'strasbourg'}">${n}</button>`).join('')}</div>${fleche}
      <div class="choix" role="group" aria-label="L’entrepôt">${entrepots.map((e) => `<button data-vers="${e.id}" aria-pressed="${e.id === 'lyon'}">${esc(e.nom)}</button>`).join('')}</div></div>
      <div class="bascules">${['poids', 'melange'].map((id) => { const r = regles.find((x) => x.id === id); return `<button role="switch" data-bascule="${id}" aria-label="${esc(r.nom)}"><span class="inter"><i></i></span>${esc(r.nom)}</button>`; }).join('')}</div>
      <p class="verdict-camions" aria-live="polite"></p><p class="cle"></p><div class="convoi"></div></section>`,
  allocation: () => `<section class="bloc bloc--carte image"><div class="image__tete"><div><h2 data-pluie-titre></h2><p class="chapo" data-pluie-texte></p></div><button class="btn btn--clair" data-rejouer>Rejouer</button></div>
      <div class="pluie" role="img"></div><p class="cle"><span><i class="auto"></i>Stock réservé par les règles</span><span><i class="decider"></i>À décider</span><span data-cle-main><i class="main"></i>À la main, règle coupée</span></p></section>
      <section class="bloc cas" id="cas"></section>`,
};

// ---------- La pluie de commandes ----------
function pluie(el, etat, { animer = true } = {}) {
  const lignes = allouer(etat.regles), boite = el.querySelector('.pluie'), L = boite.clientWidth;
  const main = lignes.filter((c) => c.statut === 'main').length, auto = lignes.filter((c) => c.statut === 'auto').length, reste = cas.filter((c) => !(c.id in etat.decisions)).length;
  el.querySelector('[data-pluie-titre]').textContent = `${auto} commandes sur ${commandes.length} ont trouvé leur stock toutes seules`;
  el.querySelector('[data-pluie-texte]').innerHTML = txt(`${main ? `${main} attendent quelqu’un, parce qu’une règle est coupée dans le manuel. ` : ''}${reste ? `${reste > 1 ? `${reste} manquent` : 'Une manque'} de stock : c’est là que l’équipe a besoin de temps.` : 'Les trois ruptures du matin ont une solution.'}`);
  el.querySelector('[data-cle-main]').hidden = !main;
  if (L < 100) return; // la page n'a pas encore sa largeur : le dessin se fait dès qu'elle l'a
  const colonnes = 5, parLigne = 6, l = L / colonnes, pas = Math.min(26, Math.floor((l - 12) / parLigne)), t = pas - 4, haut = 72, regle = 40, bas = haut + regle + 28;
  const rangs = {};
  const jetons = lignes.map((c, i) => {
    const e = entrepots.findIndex((x) => x.id === c.entrepot), n = (rangs[e] = (rangs[e] ?? -1) + 1), regle1 = c.statut === 'decider' && c.cas in etat.decisions ? 'auto' : c.statut;
    const x = e * l + (l - pas * parLigne + 4) / 2 + (n % parLigne) * pas, y = bas + Math.floor(n / parLigne) * pas;
    const detail = `${c.client}, ${c.lignes.map((k) => `${k.palettes} palettes de ${produits[k.produit].toLowerCase()}`).join(', ')}${c.manque ? `. Il en manque ${c.manque}` : ''}`;
    return { c, x, y, html: `<i class="jeton ${regle1}" data-bulle="${esc(detail)}" ${c.cas ? `data-cas="${c.cas}"` : ''} style="left:${x}px;top:${y}px;width:${t}px;height:${t}px"></i>`, i };
  });
  const H = bas + 6 * pas + 48;
  boite.style.height = `${H}px`;
  boite.setAttribute('aria-label', `${commandes.length} commandes réparties entre cinq entrepôts : ${auto} servies par les règles, ${main} à la main, ${reste} à décider.`);
  const depart = (k) => { const o = (k * 67) % commandes.length; return { o, sx: ((o % 50) + 0.5) * (L / 50) - t / 2, sy: 30 + Math.floor(o / 50) * 13 }; };
  const traces = jetons.map((_, k) => { const { sx, sy } = depart(k); return `<rect x="${sx + t / 4}" y="${sy + t / 4}" width="${t / 2}" height="${t / 2}"/>`; }).join('');
  boite.innerHTML = `<svg class="pluie__traces" width="${L}" height="${haut}" aria-hidden="true">${traces}</svg><span class="pluie__source">150 commandes ce matin</span><span class="pluie__regles" style="top:${haut}px;height:${regle}px">Les règles du manuel</span>${jetons.map((j) => j.html).join('')}
    ${entrepots.map((e, k) => `<span class="pluie__nom" style="left:${k * l}px;width:${l}px;top:${bas + 6 * pas + 8}px"><b>${esc(e.nom)}</b>${e.commandes}</span>`).join('')}`;
  if (animer && !immobile()) for (const [k, n] of [...boite.querySelectorAll('.jeton')].entries()) {
    const j = jetons[k], { o, sx, sy } = depart(k);
    const dx = sx - j.x, dy = sy - j.y;
    n.animate([
      { transform: `translate(${dx}px,${dy}px) scale(.5)`, background: '#8A9299', offset: 0 },
      { transform: `translate(${dx * 0.55}px,${haut + regle / 2 - j.y}px) scale(.5)`, background: '#8A9299', offset: 0.45 },
      { transform: 'none', offset: 1 }], { duration: 1100, delay: 250 + o * 11, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' });
  }
}

// ---------- Les trois commandes à décider ----------
// graphe : ce que le choix change se voit tout de suite dans le graphique, plus bas.
function lesCas(el, etat, ouvert, refaire, graphe) {
  const c = cas.find((x) => x.id === ouvert), d = etat.decisions[c.id];
  el.innerHTML = `<h2>Trois commandes, trois solutions à choisir</h2>
    <div class="choix" role="group" aria-label="La commande">${cas.map((x) => `<button data-voir="${x.id}" aria-pressed="${x === c}">${x.id in etat.decisions ? coche : ''}${esc(x.client)}</button>`).join('')}</div>
    <div class="cas__boite"><div class="cas__quoi"><p class="grand">−${c.manque}</p><div><p><b>${esc(c.client)}</b> attend ${txt(`${c.demande} palettes`)} (${esc(c.produit)}), ${txt(c.pour)}. ${esc(c.entrepot)} en a ${c.dispo || 'zéro'}.</p><button class="lien" data-graphe>Vérifier sur le graphique</button></div></div>
    <div class="options" role="group" aria-label="Les solutions">${c.options.map((o, i) => `<button data-option="${i}" aria-pressed="${d === i}" class="${d !== undefined && d !== i ? 'ecartee' : ''}">${i === 0 ? '<small class="conseil">L’outil conseille</small>' : ''}<b>${txt(o.t)}</b><span>${txt(o.d)}</span><span class="options__bas"><strong>${txt(o.quand)}</strong>${txt(o.prix)}</span></button>`).join('')}</div>
    ${d === undefined ? '' : `<div class="reponse-cas"><div><h3>${coche}Décidé. Le reste est prêt.</h3><p>${d === 0 ? `Message pour ${esc(c.client)}, à relire avant envoi :` : 'L’outil prépare le message au client avec cette solution. Vous le relisez avant l’envoi.'}</p>${d === 0 ? `<blockquote>${txt(c.message)}</blockquote>` : ''}</div>
      <div><h3>Et pourquoi c’est arrivé ?</h3><p>D’habitude, on s’arrête ici : la rupture suivante attend déjà.</p><button class="btn" data-aller="enquete/${c.id}">Chercher la cause</button></div></div>`}</div>`;
  for (const b of el.querySelectorAll('[data-voir]')) b.onclick = () => { lesCas(el, etat, b.dataset.voir, refaire, graphe); graphe.suivre(b.dataset.voir); };
  el.querySelector('[data-graphe]').onclick = () => { graphe.suivre(c.id); document.querySelector('#verifier').scrollIntoView({ behavior: immobile() ? 'auto' : 'smooth' }); };
  for (const b of el.querySelectorAll('[data-option]')) b.onclick = () => {
    etat.decisions[c.id] = Number(b.dataset.option); lesCas(el, etat, c.id, refaire, graphe); refaire(); graphe.suivre(c.id);
    el.querySelector('.reponse-cas').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
}

// ---------- Le convoi ----------
function convoi(el, etat, trajet) {
  const camions = charger(trajet.de, trajet.vers, etat.regles), types = Object.keys(camions[0] && Object.assign({}, ...camions.map((c) => c.contenu)));
  const refuses = camions.filter((c) => c.refuse).length, mieux = charger(trajet.de, trajet.vers, TOUTES).length, sansMelange = charger(trajet.de, trajet.vers, { ...TOUTES, melange: false }).length;
  const ville = entrepots.find((e) => e.id === trajet.vers).nom;
  const t = refuses ? `<b>${refuses} ${refuses > 1 ? 'camions trop lourds' : 'camion trop lourd'} sur ${camions.length}.</b> Au-delà de 24 tonnes, ils ne partent pas. Quelqu’un doit tout refaire à la main.`
    : camions.length > mieux ? `<b>${camions.length} camions, au lieu de ${mieux}.</b> Les derniers partent presque vides, et coûtent autant que les autres.`
      : `<b>${camions.length} camions prêts pour ${ville}.</b> ${sansMelange > mieux ? `En chargeant un produit après l’autre, il en faudrait ${sansMelange}.` : 'Tous sous 24 tonnes.'} Pour tout le réseau, ${tousLesCamions(etat.regles).length} camions sont construits.`;
  el.querySelector('.verdict-camions').innerHTML = t; el.querySelector('.verdict-camions').classList.toggle('mauvais', refuses > 0 || camions.length > mieux);
  el.querySelector('.cle').innerHTML = types.map((f) => `<span><i class="f-${f}"></i>${familles[f].nom}, ${familles[f].kilos}&nbsp;kg la palette</span>`).join('');
  el.querySelector('.convoi').innerHTML = camions.map((c, n) => {
    const places = Object.entries(c.contenu).flatMap(([f, q]) => Array(q).fill(f));
    return `<div class="camion${c.refuse ? ' camion--refuse' : ''}"><div class="camion__dessin" role="img" aria-label="${c.palettes} palettes, ${nb(c.tonnes, 1)} tonnes"><div class="remorque">${Array.from({ length: PLACES }, (_, i) => `<i class="${places[i] ? `f-${places[i]}` : ''}" style="--d:${n * 60 + i * 14}ms"></i>`).join('')}</div><span class="cabine"></span></div><p><b>${nb(c.tonnes, 1)}&nbsp;t</b> ${c.refuse ? 'trop lourd' : `${c.palettes} palettes`}</p></div>`;
  }).join('');
  for (const b of el.querySelectorAll('[data-de]')) b.setAttribute('aria-pressed', b.dataset.de === trajet.de);
  for (const b of el.querySelectorAll('[data-vers]')) b.setAttribute('aria-pressed', b.dataset.vers === trajet.vers);
  for (const b of el.querySelectorAll('[data-bascule]')) { b.setAttribute('aria-checked', etat.regles[b.dataset.bascule]); b.classList.toggle('on', etat.regles[b.dataset.bascule]); }
}

export function flux(ctx, demandee) {
  const { etat } = ctx;
  const id = ordre.includes(demandee) ? demandee : 'allocation', e = brasserie.etapes[id];
  const siennes = regles.filter((r) => r.etape === id), ouvert = cas.find((c) => !(c.id in etat.decisions)) ?? cas[0];
  return {
    suite: id === 'allocation' ? ['Chercher la cause', `enquete/${ouvert.id in etat.decisions ? 'girouette' : Object.keys(etat.decisions).at(-1) ?? 'girouette'}`] : suites[id],
    html: `
    <nav class="etapes" aria-label="Les étapes du flux">${ordre.map((x) => `<button data-aller="flux/${x}" ${x === id ? 'aria-current="step"' : ''}><span>${esc(brasserie.etapes[x].nom)}</span>${etatDuFlux[x].alerte ? '<i title="À regarder"></i>' : ''}</button>`).join('')}</nav>
    <header class="tete"><h1>${txt(e.question)}</h1><p>${esc(e.metier)}. ${txt(e.fait)}</p><button class="lien" data-descendre>Aller à son écran de travail</button></header>
    ${dessins[id]()}
    <section class="bloc partage"><div><h3>L’outil</h3><p>${txt(e.outil)}</p>${siennes.length ? `<p class="partage__regles">${siennes.map((r) => `<button class="lien" data-aller="manuel/${r.id}">${txt(r.nom)}</button>`).join('')}</p>` : ''}</div><div><h3>Vous</h3><p>${txt(e.vous)}</p></div></section>
    <section class="poste" id="poste"></section>
    <section class="bloc bloc--carte verif" id="verifier"></section>`,
    apres(el) {
      el.querySelector('.etapes [aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
      const bas = el.querySelector('#verifier'), ecran = el.querySelector('#poste');
      el.querySelector('[data-descendre]').onclick = () => ecran.scrollIntoView({ behavior: immobile() ? 'auto' : 'smooth' });
      if (etat.auPoste) { etat.auPoste = false; requestAnimationFrame(() => ecran.scrollIntoView()); }
      let rafraichir;
      if (id !== 'allocation') { rafraichir = poste(ecran, id, ctx); metier(bas, id, ctx); }
      else {
        pluie(el, etat);
        const graphe = verifier(bas, etat, ouvert.id);
        // Un choix se fait en haut ou dans l'écran de travail : les deux disent la même chose.
        const choisi = poste(ecran, id, ctx, (c) => { pluie(el, etat, { animer: false }); lesCas(el.querySelector('#cas'), etat, c, refaire, graphe); graphe.suivre(c); });
        const refaire = () => { pluie(el, etat, { animer: false }); if (etat.plans.allocation) etat.plans.allocation.publie = false; choisi(); };
        lesCas(el.querySelector('#cas'), etat, ouvert.id, refaire, graphe);
        // On arrive du tableau des jours de stock : droit au graphique.
        if (etat.descendre) { etat.descendre = false; requestAnimationFrame(() => bas.scrollIntoView()); }
        el.querySelector('[data-rejouer]').onclick = () => pluie(el, etat);
        el.querySelector('.pluie').onclick = (ev) => { const j = ev.target.closest('[data-cas]'); if (j) { lesCas(el.querySelector('#cas'), etat, j.dataset.cas, refaire, graphe); graphe.suivre(j.dataset.cas); el.querySelector('#cas').scrollIntoView({ behavior: 'smooth' }); } };
        let largeur = el.querySelector('.pluie').clientWidth;
        new ResizeObserver(() => { const l = el.querySelector('.pluie')?.clientWidth; if (l && l !== largeur) { largeur = l; pluie(el, etat, { animer: false }); } }).observe(el.querySelector('.pluie').parentElement);
      }
      if (id === 'deploiement') {
        const trajet = { de: 'strasbourg', vers: 'lyon' };
        convoi(el, etat, trajet);
        el.querySelector('.image').addEventListener('click', (ev) => {
          const b = ev.target.closest('[data-de],[data-vers],[data-bascule]');
          if (!b) return;
          if (b.dataset.de) trajet.de = b.dataset.de; else if (b.dataset.vers) trajet.vers = b.dataset.vers; else etat.regles[b.dataset.bascule] = !etat.regles[b.dataset.bascule];
          convoi(el, etat, trajet);
          if (b.dataset.bascule) rafraichir();
        });
      }
    },
  };
}

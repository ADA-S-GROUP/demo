// L'écran de travail d'un métier : ce qui entre, le plan à relire, ce qui sort. Et le fichier Excel qu'il remplace, avec les mêmes colonnes.
import { brasserie } from '../brasserie.js';
import { csv } from '../base.js';
import { duree, heure, horaires, rythmes } from '../equipe.js';
import { changements, conseils, controles, nomArticle, postes, retenuDe, site, camionsDe } from '../postes.js';
import { trajets } from '../journee.js';
import { coche, compter, esc, fleche, immobile, nb, txt } from '../dessin.js';
import { copierLignes, libre, telecharger } from './fichier.js';

const COURT = 8; // lignes montrées avant « voir les autres »
export const temps = (m) => (m < 60 ? `${m} min` : heure(m));
const attention = '<svg class="attention" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1L15.5 15H0.5Z" fill="currentColor"/><path d="M8 6V10M8 12V13.6" stroke="#fff" stroke-width="1.8"/></svg>';
const du = (m) => (/^[aeiouyéèêhAEIOUYÉÈÊ]/.test(m) ? `de l’${m[0].toLowerCase()}${m.slice(1)}` : `du ${m[0].toLowerCase()}${m.slice(1)}`);
const par = (m) => (/^[AEIOUYÉ]/.test(m) ? `l’${m[0].toLowerCase()}${m.slice(1)}` : `le ${m[0].toLowerCase()}${m.slice(1)}`);
const double = (c) => { const [a, b] = String(c).split('|'); return b ? `${esc(a)}<small>${esc(b)}</small>` : typeof c === 'number' ? nb(c) : esc(a); };

// ---------- Le plan, dans l'outil ----------
function geste(p, x, etat, id) {
  const g = x.geste, q = retenuDe(etat, id, x), nom = esc(String(x.cases[0]).split('|')[0]);
  if (!g) return x.lien ? `<span class="fixe">${esc(x.fixe)}<button class="lien" data-aller="${x.lien[1]}">${esc(x.lien[0])}</button></span>` : `<span class="fixe">${coche}${esc(x.fixe ?? '')}</span>`;
  if (g.choix) return `<select data-choix="${esc(x.id)}" aria-label="${nom}, votre choix" class="${g.valeur === null ? 'vide' : g.valeur !== g.propose ? 'change' : ''}">${g.depart ? `<option value="" ${g.valeur === null ? 'selected' : ''} disabled>${esc(g.depart)}</option>` : ''}${g.choix.map((t, i) => `<option value="${i}" ${g.valeur === i ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const ecrit = g.heure ? `${q} h` : nb(q);
  return `<span class="pas${q !== x.propose ? ' change' : ''}"><button data-pas="-1" data-ligne="${esc(x.id)}" aria-label="${nom}, moins" ${q <= g.min ? 'disabled' : ''}>−</button><b>${ecrit}</b><button data-pas="1" data-ligne="${esc(x.id)}" aria-label="${nom}, plus" ${q >= g.max ? 'disabled' : ''}>+</button></span>`;
}
function plan(p, id, etat, vue) {
  const toutes = p.lignes(etat, vue.choix), rang = (x) => (!x.alerte ? 2 : x.calme ? 1 : 0), rangees = [0, 1, 2].flatMap((r) => toutes.filter((x) => rang(x) === r));
  const alertes = toutes.filter((x) => !rang(x)).length, reglees = toutes.filter((x) => rang(x) === 1).length, n = vue.tout ? rangees.length : Math.max(COURT, alertes), l = rangees.slice(0, n), reste = rangees.length - l.length;
  const c = p.colonnes, tetes = p.unite ? [...c.slice(0, -2), `${c.at(-2)}<small>${p.unite}</small>`, p.sansUnite ? c.at(-1) : `${c.at(-1)}<small>${p.unite}</small>`] : c;
  if (!rangees.length) return `<p class="poste__vide">${txt(p.vide ?? 'Rien pour l’instant.')}</p>`;
  const propose = (x) => (x.propose === undefined ? '' : typeof x.propose === 'string' ? esc(x.propose) : x.geste?.heure ? `${x.propose} h` : `${nb(x.propose)}${x.unite ? ` <small>${esc(x.unite)}</small>` : ''}`);
  const suivent = rangees.length - alertes - reglees, bilan = [alertes ? `<b>${alertes} ${alertes > 1 ? 'lignes méritent' : 'ligne mérite'} votre regard.</b>` : '<b>Rien ne sort de l’ordinaire.</b>', reglees ? `Pour ${reglees} ${reglees > 1 ? 'autres' : 'autre'}, l’outil a déjà une solution.` : '', suivent ? (suivent > 1 ? `Les ${suivent} ${alertes || reglees ? 'autres ' : 'lignes '}suivent vos règles.` : 'L’autre suit vos règles.') : ''].filter(Boolean).join(' ');
  return `<p class="poste__bilan">${bilan}</p>
    <div class="feuille-plan" role="region" aria-label="${esc(p.plan)}" tabindex="0"><table><thead><tr>${tetes.map((t) => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${l.map((x) => `<tr class="${x.alerte ? (x.calme ? 'vu' : 'alerte') : ''}">${x.cases.map((v, i) => `<td data-t="${esc(c[i])}">${double(v)}${i === 1 && x.alerte ? `<em>${txt(x.alerte)}</em>` : ''}</td>`).join('')}<td data-t="${esc(c.at(-2))}">${propose(x)}</td><td data-t="${esc(c.at(-1))}">${geste(p, x, etat, id)}</td></tr>`).join('')}</tbody></table></div>
    ${reste || vue.tout ? `<button class="lien poste__tout" data-tout>${vue.tout ? 'Montrer moins' : `Voir les ${reste} autres lignes`}</button>` : ''}`;
}

// ---------- Le même plan, dans l'ancien fichier ----------
const lettre = (i) => String.fromCharCode(65 + i);
function excel(p, etat, vue) {
  const l = p.lignes({ regles: etat.regles }, vue.choix ?? p.choix?.depart).slice(0, 7), c = p.colonnes, a = p.ancien;
  const plat = (v) => esc(String(v).split('|')[0]);
  const propose = (x) => (x.propose === undefined ? '' : typeof x.propose === 'string' ? esc(x.propose) : x.geste?.heure ? `${x.propose}:00` : x.propose);
  return `<div class="excel"><p class="excel__nom">${esc(a.nom)}<span>Modifié par 6 personnes</span></p>
    <p class="excel__formule"><i>fx</i><code>${esc(a.formule)}</code></p>
    <div class="excel__grille" tabindex="0" role="region" aria-label="L’ancien fichier"><table><thead><tr><td></td>${c.map((_, i) => `<td>${lettre(i)}</td>`).join('')}</tr></thead><tbody><tr><td>6</td>${c.map((t) => `<th scope="col">${esc(t)}</th>`).join('')}</tr>
    ${l.map((x, k) => `<tr><td>${7 + k}</td>${x.cases.map((v) => `<td>${plat(v)}</td>`).join('')}<td class="${k === 0 ? 'ici' : ''}">${propose(x)}</td><td class="${k === 3 ? 'faux' : 'main'}">${k === 3 ? '#N/A' : propose(x)}</td></tr>`).join('')}</tbody></table></div>
    <div class="excel__bas"><p class="excel__onglets">${a.onglets.map((o, i) => `<span class="${i === a.onglets.length - (p === postes.deploiement ? 2 : 1) ? 'ici' : ''}">${esc(o)}</span>`).join('')}</p><button data-macro>${esc(a.macro)}</button></div>
    <p class="excel__dit" role="status" hidden>${txt(a.dit)}</p></div>`;
}

// ---------- Les trois temps ----------
const attendu = (e, mode) => { const h = horaires(mode)[e.poste]; return h.lundi ? `Lundi, ${heure(h.fin)}` : heure(h.fin); };
const entrees = (p, avant) => `<ul class="entrees">${p.entrees.map((e) => {
  const qui = e.poste ? brasserie.etapes[e.poste].metier : null;
  return `<li class="${e.poste && !avant ? 'suit' : ''}"><b>${txt(e.t)}</b>${avant ? `<span>${txt(e.avant)}</span>` : `<span>${qui ? `Publié par ${par(qui)}` : txt(e.source)}</span><strong>${e.poste ? attendu(e, 'maintenant') : txt(e.quand)}</strong>`}${e.poste ? `<button class="lien" data-aller="flux/${e.poste}">Voir son écran</button>` : ''}</li>`;
}).join('')}</ul>`;
function apercu(lignes) {
  const t = csv(lignes.slice(0, 5)).split('\r\n');
  return `<pre class="fichier__lignes" tabindex="0" aria-label="Les premières lignes du fichier"><b>${esc(t[0])}</b>\n${esc(t.slice(1).join('\n'))}</pre>`;
}
function sortie(p, id, etat, avant) {
  const s = p.sortie, lignes = s.lignes(avant ? { regles: etat.regles, decisions: {} } : etat), c = controles(id, etat), bloque = c.find((x) => x.bloque)?.bloque ?? 0, dans = s.dans ?? 'SAP', publie = etat.plans[id]?.publie, change = changements(id, etat), h = horaires('maintenant')[id];
  const quand = `${h.lundi ? 'lundi ' : ''}à ${heure(h.fin)}`;
  const fichier = `<div class="fichier"><p class="fichier__nom"><b>${esc(s.fichier)}</b><span>${nb(lignes.length)} lignes</span></p>${apercu(lignes)}
    ${avant ? '' : `<div class="fichier__bas"><button class="btn btn--clair" data-copier>Copier pour Excel</button>${libre() ? '<button class="btn btn--clair" data-fichier>Télécharger en CSV</button>' : ''}</div>`}</div>`;
  const repris = `<div class="repris"><p>${esc(dans[0].toUpperCase() + dans.slice(1))} l’importe. Les lignes deviennent <b>${txt(s.devient)}</b>.</p><ul>${s.repris.map(([x, t]) => { const e = brasserie.etapes[x]; return `<li><b>${esc(e.metier)}</b><span>${txt(t)}</span>${postes[x] && !avant ? `<button class="lien" data-aller="flux/${x}" aria-label="Voir l’écran ${esc(du(e.metier))}">${fleche}</button>` : ''}</li>`; }).join('')}</ul></div>`;
  if (avant) return `<div class="sortie">${fichier}<div><p class="sortie__dit"><b>${esc(dans[0].toUpperCase() + dans.slice(1))} recevait déjà ce fichier.</b> Il était enregistré à la main, puis importé. En cas d’erreur, on recommençait.</p>${repris}</div></div>`;
  return `<ul class="verifs">${c.map((x) => `<li class="${x.ok ? '' : 'non'}">${x.ok ? coche : attention}<span>${txt(x.t)}</span></li>`).join('')}</ul>
    ${change.length ? `<div class="changes"><p><b>${change.length > 1 ? `Vous avez changé ${change.length} lignes.` : 'Vous avez changé une ligne.'}</b> ${change.slice(0, 3).map((x) => `${esc(x.quoi)} : ${typeof x.avant === 'number' ? nb(x.avant) : esc(x.avant)}${x.heure ? ' h' : ''} → ${typeof x.apres === 'number' ? nb(x.apres) : esc(x.apres)}${x.heure ? ' h' : ''}`).join('. ')}${change.length > 3 ? `. Et ${change.length - 3} de plus` : ''}.</p><p>L’outil s’en souvient. Si la même correction revient chaque semaine, il propose d’en faire une règle du <button class="lien" data-aller="manuel">manuel</button>.</p></div>` : ''}
    <div class="publier${publie ? ' publie' : ''}"><div><p class="publier__t">${publie ? `${coche}Publié ${quand}` : bloque ? (bloque > 1 ? `Il reste ${bloque} décisions à prendre` : 'Il reste une décision à prendre') : 'Relu ? Vous pouvez publier.'}</p><p>${publie ? 'Tout le monde voit la même version.' : bloque ? 'Le plan part quand chaque ligne a une réponse.' : 'Rien ne part sans vous.'}</p></div>${publie ? '' : `<button class="btn" data-publier ${bloque ? 'disabled' : ''}>Publier le plan</button>`}</div>
    <div class="sortie">${fichier}${repris}</div>`;
}

// Quand l'outil voit qu'un camion partirait pour quelques palettes.
function enPlus(p, id, etat, vue) {
  if (id !== 'deploiement') return '';
  const n = trajets.reduce((t, { de, vers }) => t + camionsDe(etat, de, vers).length, 0), l = vue.choix === 'navettes' ? [] : conseils(etat, vue.choix);
  return `<div class="camions-plan"><p><b data-camions>${n}</b> camions demain, pour tout le réseau</p>${l.map((c) => `<p class="conseil-camion"><span>Retirez ${c.k > 1 ? `${c.k} palettes` : 'une palette'} de ${esc(nomArticle(c.p).toLowerCase())} vers ${esc(site[c.vers])} : <b>un camion de moins</b>, et l’entrepôt garde son stock de sécurité.</span><button class="btn btn--clair" data-retirer="${esc(c.id)}" data-devient="${c.devient}">Le faire</button></p>`).join('')}</div>`;
}

export function poste(hote, id, ctx, refaire = () => {}) {
  const { etat } = ctx, p = postes[id], metier = brasserie.etapes[id].metier, vue = { choix: p.choix?.depart ?? null, tout: false };
  const max = Math.max(duree(id, 'avant'), duree(id, 'maintenant'));
  const barre = (mode, nom) => { const h = horaires(mode)[id]; return `<button data-mode="${mode}"><span>${nom}</span><i class="barre-temps" style="width:${(duree(id, mode) / max) * 100}%">${rythmes[id][mode].map(([, m]) => `<u style="flex:${m}"></u>`).join('')}</i><b>${temps(duree(id, mode))}</b><small>${h.lundi ? 'lundi, ' : ''}de ${heure(h.debut)} à ${heure(h.fin)}</small></button>`; };
  hote.innerHTML = `<header class="poste__tete"><div><p>Son écran de travail</p><h2>${txt(`${p.plan}, côté ${metier.toLowerCase()}`)}</h2></div><div class="poste__modes" role="group" aria-label="Avant, ou avec l’outil">${barre('avant', 'Avant, dans Excel')}${barre('maintenant', 'Avec l’outil')}</div></header><div class="poste__corps"></div>`;
  const corps = hote.querySelector('.poste__corps');
  function tout() {
    const avant = etat.mode === 'avant', choix = p.choix?.liste(etat);
    if (choix && !choix.some(([v]) => v === vue.choix)) vue.choix = p.choix.depart;
    hote.classList.toggle('poste--avant', avant);
    for (const b of hote.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === etat.mode);
    corps.innerHTML = `<ol class="gestes" aria-label="Sa matinée">${rythmes[id][etat.mode].map(([t, m]) => `<li>${txt(t)}<b>${temps(m)}</b></li>`).join('')}</ol>
      <section class="temps-poste"><h3><i>1</i>Ce qui entre</h3>${entrees(p, avant)}</section>
      <section class="temps-poste"><h3><i>2</i>${avant ? 'Le fichier' : 'Le plan à relire'}</h3>${choix ? `<div class="choix" role="group" aria-label="${esc(p.choix.nom)}">${choix.map(([v, t]) => `<button data-choisir="${esc(v)}" aria-pressed="${v === vue.choix}">${esc(t)}</button>`).join('')}</div>` : ''}
        ${avant ? excel(p, etat, vue) : plan(p, id, etat, vue) + enPlus(p, id, etat, vue)}</section>
      <section class="temps-poste"><h3><i>3</i>Ce qui sort</h3>${sortie(p, id, etat, avant)}</section>
      <p class="poste__pied">${avant ? 'Les colonnes étaient les bonnes. C’est tout le travail autour qui prenait la matinée.' : 'Les mêmes colonnes qu’avant, et le même fichier à la sortie. Ce qui a changé, c’est ce qu’il ne faut plus faire à la main.'}</p>`;
  }
  // Redessine en gardant la main là où elle était.
  function garder(cible) {
    const haut = corps.querySelector('.feuille-plan')?.scrollLeft ?? 0;
    tout();
    const t = corps.querySelector('.feuille-plan'); if (t) t.scrollLeft = haut;
    if (cible) corps.querySelector(cible)?.focus({ preventScroll: true });
  }
  const noter = (ligne, v) => {
    const mien = (etat.plans[id] ??= { retenu: {} }), x = p.lignes(etat, vue.choix).find((y) => y.id === ligne);
    if (x && !x.geste?.choix && v === x.propose) delete mien.retenu[ligne]; else mien.retenu[ligne] = v;
    mien.publie = false;
  };
  hote.onclick = (ev) => {
    const b = ev.target.closest('button'), d = b?.dataset;
    if (!b) return;
    if (d.aller) { etat.auPoste = d.aller.startsWith('flux/'); return; } // d'un écran à l'autre, sans repasser par l'histoire
    if (d.mode) { if (d.mode === etat.mode) return; etat.mode = d.mode; tout(); } else if (d.choisir) { vue.choix = d.choisir; vue.tout = false; garder(`[data-choisir="${d.choisir}"]`); } else if ('tout' in d) { vue.tout = !vue.tout; garder('[data-tout]'); } else if (d.pas) {
      const x = p.lignes(etat, vue.choix).find((y) => y.id === d.ligne), g = x.geste;
      noter(x.id, Math.max(g.min, Math.min(g.max, retenuDe(etat, id, x) + Number(d.pas) * g.pas)));
      garder(`[data-ligne="${CSS.escape(x.id)}"][data-pas="${d.pas}"]`);
    } else if (d.retirer) { const avantCamions = Number(corps.querySelector('[data-camions]').textContent); noter(d.retirer, Number(d.devient)); garder('[data-tout]'); const c = corps.querySelector('[data-camions]'); compter(c, Number(c.textContent), { de: avantCamions }); } else if ('publier' in d) { (etat.plans[id] ??= { retenu: {} }).publie = true; garder(); corps.querySelector('.publier').scrollIntoView({ block: 'nearest', behavior: immobile() ? 'auto' : 'smooth' }); } else if ('copier' in d) copierLignes(b, p.sortie.lignes(etat)); else if ('fichier' in d) telecharger(p.sortie.fichier, p.sortie.lignes(etat)); else if ('macro' in d) { b.disabled = true; b.textContent = 'Calcul…'; setTimeout(() => { b.textContent = p.ancien.macro; corps.querySelector('.excel__dit')?.removeAttribute('hidden'); }, immobile() ? 0 : 1100); }
  };
  hote.onchange = (ev) => {
    const c = ev.target.closest('[data-choix]');
    if (!c) return;
    const x = p.lignes(etat, vue.choix).find((y) => y.id === c.dataset.choix);
    if (x.cas) { etat.decisions[x.cas] = Number(c.value); if (etat.plans[id]) etat.plans[id].publie = false; refaire(x.cas); } else noter(x.id, Number(c.value));
    garder(`[data-choix="${CSS.escape(x.id)}"]`);
  };
  tout();
  return tout;
}

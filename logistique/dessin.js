// Les dessins partagés par les vues : la carte, le flux en T couché, les courbes, et les petits outils de texte.
import { esc } from '../moteur/rendu.js';
import { pays } from './carte.js';

export { esc };
// Les espaces insécables du français, devant ? : ; ! % et dans les guillemets.
export const txt = (t) => esc(t).replace(/ ([:?!;%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=(palettes?|camions?|tonnes|jours|h)\b)/g, '$1\u00a0');
export const nb = (n, dec = 0) => n.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
export const heures = (m) => `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${String(m % 60).padStart(2, '0')}` : ''}`;
export const immobile = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const fleche = '<svg class="fleche" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8H13M9 4L13 8L9 12" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
export const coche = '<svg class="coche" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5L6.5 12L13 4.5" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>';

// Fait monter un nombre jusqu'à sa valeur. Le texte final est déjà dans la page.
export function compter(el, n, { de = 0, dec = 0, ms = 900, format = (x) => nb(x, dec) } = {}) {
  cancelAnimationFrame(el._tour);
  if (immobile() || de === n) { el.textContent = format(n); return; }
  const debut = performance.now();
  const pas = (t) => {
    const k = Math.min(1, (t - debut) / ms), v = de + (n - de) * (1 - (1 - k) ** 3);
    el.textContent = format(dec ? v : Math.round(v));
    if (k < 1) el._tour = requestAnimationFrame(pas);
  };
  el._tour = requestAnimationFrame(pas);
}

// ---------- L'infobulle ----------
// Tout élément avec data-bulle l'affiche au survol et au clavier. Le même texte existe toujours ailleurs dans la page.
export function poserBulle(hote) {
  const b = document.createElement('div');
  b.className = 'bulle'; b.hidden = true; b.setAttribute('role', 'status');
  hote.append(b);
  const montrer = (cible, x, y) => {
    b.textContent = cible.dataset.bulle; b.hidden = false;
    const l = b.offsetWidth;
    b.style.transform = `translate(${Math.max(8, Math.min(innerWidth - l - 8, x - l / 2))}px,${Math.max(8, y - b.offsetHeight - 14)}px)`;
  };
  hote.addEventListener('pointermove', (ev) => { const c = ev.target.closest?.('[data-bulle]'); if (c) montrer(c, ev.clientX, ev.clientY); else b.hidden = true; });
  hote.addEventListener('pointerleave', () => { b.hidden = true; });
  hote.addEventListener('focusin', (ev) => { const c = ev.target.closest?.('[data-bulle]'); if (c && c.matches(':focus-visible')) { const r = c.getBoundingClientRect(); montrer(c, r.x + r.width / 2, r.y); } });
  hote.addEventListener('focusout', () => { b.hidden = true; });
}

// ---------- La carte ----------
export function carte(b) {
  const nom = (s) => `<text x="${s.x + s.cote * 13}" y="${s.y + 5}" text-anchor="${s.cote < 0 ? 'end' : 'start'}">${esc(s.nom)}</text>`;
  const trajets = b.brasseries.flatMap((x) => b.entrepots.map((e) => {
    const mx = (x.x + e.x) / 2, my = (x.y + e.y) / 2, c = 0.14;
    return `M${x.x},${x.y}Q${(mx - (e.y - x.y) * c).toFixed(0)},${(my + (e.x - x.x) * c).toFixed(0)} ${e.x},${e.y}`;
  }));
  const camions = immobile() ? '' : trajets.map((d, i) => `<circle class="camion-carte" r="2.6"><animateMotion dur="${5 + (i % 4)}s" begin="-${(i * 1.7).toFixed(1)}s" repeatCount="indefinite" path="${d}"/></circle>`).join('');
  return `<svg class="carte-pays" viewBox="0 0 384 480" role="img" aria-label="Trois brasseries : Rotterdam, Bruges, Strasbourg. Cinq entrepôts : Amsterdam, Bruxelles, Paris, Lyon, Bordeaux.">
    ${Object.values(pays).map((d) => `<path class="terre" d="${d}"/>`).join('')}
    ${trajets.map((d) => `<path class="trajet" d="${d}"/>`).join('')}${camions}
    ${b.entrepots.map((e) => `<circle class="site" cx="${e.x}" cy="${e.y}" r="6"/>${nom(e)}`).join('')}
    ${b.brasseries.map((x) => `<rect class="site" x="${x.x - 7}" y="${x.y - 7}" width="14" height="14"/>${nom(x)}`).join('')}
  </svg>`;
}

// ---------- Le T couché ----------
// Deux dessins du même flux : à plat sur un grand écran, debout sur un téléphone.
const LARGE = {
  vue: '0 0 1200 448', l: 172, h: 64,
  boites: { prevision: [104, 184], matieres: [320, 184], production: [536, 184], deploiement: [752, 184], commande: [1096, 56], allocation: [1096, 184], chargement: [1096, 296], client: [1096, 408] },
  fils: ['M190,184H228', 'M406,184H444', 'M622,184H660', 'M838,184H1004', 'M1096,88V146', 'M1096,216V258', 'M1096,328V370'],
  courses: [['M104,184H1096', 13, 8], ['M1096,56V184', 4, 2], ['M1096,184V408', 6, 3]],
  retour: 'M1010,408H320V222', course: 'M1096,408H320V184',
  points: [[922, 184, 922, 212, 'middle'], [1096, 349, 1080, 354, 'end']],
  textes: [[18, 120, 'start', 'On fabrique et on place le stock, avant d’avoir la commande'], [992, 61, 'end', 'Le client commande'], [664, 396, 'middle', 'Le retour : caisses vides et palettes']],
};
const HAUT = {
  vue: '0 0 360 664', l: 184, h: 56, petite: 116,
  boites: { prevision: [126, 30], matieres: [126, 110], production: [126, 190], deploiement: [126, 270], commande: [301, 392], allocation: [126, 392], chargement: [126, 472], client: [126, 594] },
  fils: ['M126,58V76', 'M126,138V156', 'M126,218V236', 'M126,298V358', 'M242,392H224', 'M126,420V438', 'M126,500V560'],
  courses: [['M126,30V392', 9, 6], ['M301,392H126', 4, 1], ['M126,392V594', 6, 3]],
  retour: 'M34,594H12V110H28', course: 'M126,594H12V110H126',
  points: [[126, 328, 144, 333, 'start'], [126, 530, 144, 535, 'start']],
  textes: [[232, 26, 'start', 'On fabrique et'], [232, 44, 'start', 'on place le stock,'], [232, 62, 'start', 'sans attendre'], [232, 80, 'start', 'la commande'], [301, 352, 'middle', 'Le client commande'], [34, 646, 'start', 'Le retour : caisses vides et palettes']],
};
// sous : ce qui s'écrit sous le nom de l'étape. alertes : les étapes à signaler.
function unFlux(etapes, p, classe, sous, alertes) {
  const boite = (id) => {
    const [x, y] = p.boites[id], l = id === 'commande' && p.petite ? p.petite : p.l, e = etapes[id], alerte = alertes.includes(id);
    const s = sous(id) ?? 'Centrale d’achat';
    const g = x - l / 2, h = y - p.h / 2;
    return `<g class="boite ${id}${alerte ? ' alerte' : ''}" ${e ? `data-etape="${id}" role="button" tabindex="0" aria-label="${esc(`${e.nom}, ${s}`)}"` : ''}><rect x="${g}" y="${h}" width="${l}" height="${p.h}"/>
      <text class="nom" x="${x}" y="${y - 3}">${esc(e?.nom ?? 'Client livré')}</text><text x="${x}" y="${y + 17}">${esc(s)}</text>
      <path class="bande" d="M${g + 3},${h}v${p.h}"/>${alerte ? `<g class="signal"><circle cx="${g + l}" cy="${h}" r="10"/><path d="M${g + l},${h - 5}v6M${g + l},${h + 3.6}v1.6"/></g>` : ''}
      <g class="numero"><circle cx="${g}" cy="${h}" r="12"/><text x="${g}" y="${h + 5}"></text></g></g>`;
  };
  const courses = immobile() ? '' : [...p.courses, [p.course, 12, 4, 'vide']].map(([d, s, n, c = '']) => Array.from({ length: n }, (_, i) => `<circle class="course ${c}" r="4"><animateMotion dur="${s}s" begin="-${((i * s) / n).toFixed(2)}s" repeatCount="indefinite" path="${d}"/></circle>`).join('')).join('');
  return `<svg class="flux ${classe}" viewBox="${p.vue}" role="group" aria-label="Le flux, de la prévision à la livraison">
    <defs><marker id="f-${classe}" viewBox="0 0 8 8" refX="1" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0L8,4L0,8Z"/></marker></defs>
    ${p.fils.map((d) => `<path class="fil" marker-end="url(#f-${classe})" d="${d}"/>`).join('')}
    <path class="fil retour" marker-end="url(#f-${classe})" d="${p.retour}"/>${courses}
    ${p.textes.map(([x, y, a, t]) => `<text class="note" x="${x}" y="${y}" style="text-anchor:${a}">${txt(t)}</text>`).join('')}
    ${Object.keys(p.boites).map(boite).join('')}
    <g class="boite transport" data-etape="transport" role="button" tabindex="0" aria-label="Transport, deux fois dans le flux">
      ${p.points.map(([x, y, tx, ty, a], i) => `<rect class="prise" x="${Math.min(x, tx) - (a === 'end' ? 76 : 40)}" y="${y - 22}" width="${a === 'middle' ? 80 : 130}" height="44"/><circle class="point" cx="${x}" cy="${y}" r="8"/><text class="nom" x="${tx}" y="${ty}" style="text-anchor:${a}">Transport</text>
      ${i === 0 ? `<g class="numero"><circle cx="${x}" cy="${y - 22}" r="12"/><text x="${x}" y="${y - 17}"></text></g>` : ''}`).join('')}</g>
  </svg>`;
}
export const flux = (etapes, { sous = (id) => etapes[id]?.metier, alertes = [] } = {}) => unFlux(etapes, LARGE, 'large', sous, alertes) + unFlux(etapes, HAUT, 'haut', sous, alertes);

// ---------- La courbe du taux de service ----------
// Se redessine à la largeur réelle. Un trait suit le doigt ou la souris.
export function courbe(el, points, { objectif, min, max }) {
  const dessiner = () => {
    const L = el.clientWidth, H = el.clientHeight, g = 8, d = 62, h = 20, b = 28;
    if (!L) return;
    const x = (i) => g + (i * (L - g - d)) / (points.length - 1), y = (v) => h + ((max - v) * (H - h - b)) / (max - min);
    const trait = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.taux).toFixed(1)}`).join('');
    const fin = points.length - 1;
    el.innerHTML = `<svg width="${L}" height="${H}" role="img" aria-label="Taux de service, de ${nb(points[0].taux, 1)} % en semaine ${points[0].semaine} à ${nb(points[fin].taux, 1)} % en semaine ${points[fin].semaine}. Objectif ${nb(objectif, 1)} %.">
      <path class="base" d="M${g},${H - b}H${L - d}"/>
      <path class="objectif" d="M${g},${y(objectif)}H${L - d}"/><text x="${L - d + 8}" y="${y(objectif) + 5}">${nb(objectif, 1)} %</text><text x="${g}" y="${y(objectif) - 7}">Objectif</text>
      <path class="trait" pathLength="1" d="${trait}"/>
      ${[0, 4, 8, fin].map((i) => `<text x="${x(i)}" y="${H - 8}" style="text-anchor:${i ? 'middle' : 'start'}">S${points[i].semaine}</text>`).join('')}
      <path class="curseur" d=""/><circle class="point" cx="${x(fin)}" cy="${y(points[fin].taux)}" r="6"/></svg><p class="lecture" hidden></p>`;
    const c = el.querySelector('.curseur'), pt = el.querySelector('.point'), l = el.querySelector('.lecture');
    el.onpointermove = (ev) => {
      const i = Math.max(0, Math.min(fin, Math.round(((ev.clientX - el.getBoundingClientRect().x - g) / (L - g - d)) * fin))), p = points[i];
      c.setAttribute('d', `M${x(i)},${h - 12}V${H - b}`); pt.setAttribute('cx', x(i)); pt.setAttribute('cy', y(p.taux));
      l.hidden = false; l.innerHTML = `<b>${nb(p.taux, 1)}\u00a0%</b> semaine ${p.semaine}, ${p.n} commandes incomplètes`;
    };
    el.onpointerleave = () => { c.setAttribute('d', ''); pt.setAttribute('cx', x(fin)); pt.setAttribute('cy', y(points[fin].taux)); l.hidden = true; };
  };
  const ro = new ResizeObserver(dessiner);
  ro.observe(el);
}

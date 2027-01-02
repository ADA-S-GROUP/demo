// Le graphique des vues « Vérifier » : des barres, des lignes et des seuils sur une seule échelle, dans la même unité.
// Ce qui entre monte, ce qui sort descend. La légende cache ou montre une série. Le doigt, la souris et les flèches lisent un jour.
//
// Une vue donne : { points: [{ court, long, repere }], series: [...], seuils: [...], marques: [...], ici, unite, dec, resume }
// Une série : { id, nom, type: 'barre' | 'ligne', v: [...], couleur, sens: 1 | -1, marche, pointille, aire, fantome }
import { esc, nb } from './dessin.js';

let numero = 0;
const rond = (v) => { const p = 10 ** Math.floor(Math.log10(v)); return [1, 2, 5, 10].find((k) => k * p >= v * 0.999) * p; };
const signe = (s) => s.sens ?? 1;

export function graphique(hote, depart) {
  const clip = `g${++numero}`, caches = new Set();
  let spec = depart, ici = null, geo = null, large = 0;
  hote.classList.add('graphe');
  hote.innerHTML = '<div class="graphe__cle" role="group" aria-label="Montrer ou cacher"></div><div class="graphe__zone" tabindex="0" role="group"><div class="graphe__dessin"></div><div class="graphe__bulle" hidden aria-live="polite"></div></div>';
  const [cle, zone] = hote.children, [dessin, bulle] = zone.children;

  function legende() {
    cle.innerHTML = [...spec.series, ...(spec.seuils ?? []).map((s) => ({ ...s, type: 'seuil', nom: s.sansValeur ? s.nom : `${s.nom} : ${nb(s.v)}` }))].filter((s) => !s.muette).sort((a, b) => (a.rang ?? 1) - (b.rang ?? 1))
      .map((s) => `<button data-serie="${s.id}" aria-pressed="${!caches.has(s.id)}"><i class="${s.type}${s.pointille ? ' pointille' : ''}${s.fantome ? ' fantome' : ''}" style="--c:${s.couleur}"></i>${esc(s.nom)}</button>`).join('');
  }

  function dessiner(animer) {
    const L = zone.clientWidth;
    if (!L) return;
    large = L;
    const petit = L < 560, H = spec.haut ?? (petit ? 300 : 380), d = 8, h = 26, b = 30, n = spec.points.length;
    const vues = spec.series.filter((s) => !caches.has(s.id)), seuils = (spec.seuils ?? []).filter((s) => !caches.has(s.id));
    const barres = vues.filter((s) => s.type === 'barre'), lignes = vues.filter((s) => s.type === 'ligne');
    const bout = (sens) => Math.max(0, ...spec.points.map((_, i) => barres.filter((s) => signe(s) === sens).reduce((t, s) => t + (s.v[i] ?? 0), 0)),
      ...lignes.filter((s) => signe(s) === sens).flatMap((s) => s.v.map((v) => v ?? 0)), ...seuils.filter(() => sens > 0).map((s) => s.v));
    const haut = bout(1) * 1.06, bas = bout(-1) * 1.06, saut = rond(Math.max(1, (haut + bas) / (petit ? 4 : 6)));
    const sommet = Math.max(saut, haut), fond = bas, g = sommet >= 10000 ? 60 : sommet >= 1000 ? 50 : petit ? 36 : 44;
    const y = (v) => h + ((sommet - v) * (H - h - b)) / (sommet + fond), pas = (L - g - d) / n, x = (i) => g + (i + 0.5) * pas, l = Math.max(1.5, Math.min(40, pas * 0.68));
    geo = { x, y, pas, g, n, h, H, b };
    const f = (v) => v.toFixed(1);
    const futur = (i) => spec.ici !== undefined && i >= spec.ici;

    // Les barres s'empilent, avec un filet blanc entre deux.
    const pile = { 1: Array(n).fill(0), '-1': Array(n).fill(0) };
    const traces = barres.map((s) => {
      const p = { passe: '', futur: '' }, t = signe(s);
      s.v.forEach((v, i) => {
        if (!v) return;
        const de = pile[t][i], a = (pile[t][i] += v), y1 = y(t * a), y2 = y(t * de), ecart = de ? 1.5 * t : 0, e = Math.abs(y2 - y1);
        if (e < 0.4) return;
        p[futur(i) ? 'futur' : 'passe'] += `M${f(x(i) - l / 2)},${f(y1)}h${f(l)}V${f(e > 3 ? y2 - ecart : y2)}h${f(-l)}Z`;
      });
      return `<path class="barre${s.fantome ? ' fantome' : ''}" style="--c:${s.couleur}" d="${p.passe}"/><path class="barre futur${s.fantome ? ' fantome' : ''}" style="--c:${s.couleur}" d="${p.futur}"/>`;
    }).join('');
    const suite = (s, de, a) => {
      let t = '', leve = true;
      for (let i = de; i <= a; i++) {
        const v = s.v[i];
        if (v === null || v === undefined) { leve = true; continue; }
        const Y = f(y(signe(s) * v));
        t += s.marche ? `${leve ? 'M' : 'L'}${f(x(i) - pas / 2)},${Y}H${f(x(i) + pas / 2)}` : `${leve ? 'M' : 'L'}${f(x(i))},${Y}`;
        leve = false;
      }
      return t;
    };
    const courbes = lignes.map((s) => {
      const coupe = s.projete ? spec.ici : n - 1, aire = s.aire ? `<path class="aire" style="--c:${s.couleur}" d="${suite(s, 0, n - 1)}L${f(x(n - 1))},${f(y(0))}L${f(x(0))},${f(y(0))}Z"/>` : '';
      return `${aire}${s.aire ? '' : `<path class="halo" d="${suite(s, 0, n - 1)}"/>`}<path class="ligne${s.pointille ? ' pointille' : ''}${s.aire ? ' forte' : ''}" style="--c:${s.couleur}" d="${suite(s, 0, coupe)}"/>${s.projete ? `<path class="ligne forte projete" style="--c:${s.couleur}" d="${suite(s, coupe, n - 1)}"/>` : ''}`;
    }).join('');

    const grille = [];
    for (let v = -Math.floor(fond / saut) * saut; v <= sommet + 0.001; v += saut) grille.push(`<path class="${Math.abs(v) < saut / 2 ? 'zero' : 'grille'}" d="M${g},${f(y(v))}H${L - d}"/><text x="${g - 8}" y="${f(y(v) + 4)}" class="axe">${nb(Math.abs(v), saut < 1 ? 1 : 0)}</text>`);
    let dernier = -1e9;
    const place = petit ? 52 : 64, auMoinsUn = spec.points.some((p) => p.repere);
    const dates = spec.points.map((p, i) => { if ((auMoinsUn && !p.repere) || x(i) - dernier < Math.max(place, p.court.length * 7.5) || x(i) > L - p.court.length * 3.6) return ''; dernier = x(i); return `<text x="${f(Math.max(g + 4, x(i)))}" y="${H - 8}" class="date">${esc(p.court)}</text>`; }).join('');
    const bord = spec.ici !== undefined ? x(spec.ici) - pas / 2 : 0;
    const limites = seuils.map((s) => `<path class="seuil" style="--c:${s.couleur}" d="M${g},${f(y(s.v))}H${L - d}"/>${L < 760 ? '' : `<text class="seuil__nom" x="${g + 6}" y="${f(y(s.v) - 6)}">${esc(s.nom)}</text>`}`).join('');
    const marques = (spec.marques ?? []).map((m) => { const w = m.t.length * 7.6 + 12, X = Math.max(g + w / 2, Math.min(L - d - w / 2, x(m.i))); const Y = y(m.v ?? 0) - 4; return `<g class="marque"><path d="M${f(X - w / 2)},${f(Y - 29)}h${f(w)}v22H${f(x(m.i) + 5)}L${f(x(m.i))},${f(Y)}L${f(x(m.i) - 5)},${f(Y - 7)}H${f(X - w / 2)}Z"/><text x="${f(X)}" y="${f(Y - 13)}">${esc(m.t)}</text></g>`; }).join('');
    // Sur un petit écran, « Aujourd'hui » passe à gauche du trait quand une marque prend sa place.
    const gauche = (spec.marques ?? []).some((m) => x(m.i) > bord && Math.min(L - d, x(m.i) + m.t.length * 3.8) - m.t.length * 7.6 - 12 < bord + 84);
    dessin.innerHTML = `<svg width="${L}" height="${H}" aria-hidden="true"><defs><clipPath id="${clip}"><rect class="${animer ? 'rideau' : ''}" x="0" y="0" width="${L}" height="${H}"/></clipPath></defs>
      ${spec.ici !== undefined ? `<rect class="demain" x="${f(bord)}" y="${h}" width="${f(L - d - bord)}" height="${H - h - b}"/>` : ''}${grille.join('')}
      <g clip-path="url(#${clip})">${traces}${courbes}</g>${limites}
      ${spec.ici !== undefined && !spec.sansTrait ? `<path class="aujourdhui" d="M${f(bord)},${h - 8}V${H - b}"/><text class="aujourdhui__nom" x="${f(gauche ? bord - 6 : Math.min(bord, L - 90) + 6)}" y="${h - 12}"${gauche ? ' style="text-anchor:end"' : ''}>${esc(spec.nomIci ?? 'Aujourd’hui')}</text>` : ''}
      ${marques}${dates}<path class="curseur" d=""/></svg>`;
    zone.style.height = `${H}px`;
    zone.setAttribute('aria-label', `${spec.resume ?? ''} Graphique en ${spec.unite}. Les flèches gauche et droite lisent chaque point.`);
  }

  function lire(i) {
    ici = i === null ? null : Math.max(0, Math.min(geo.n - 1, i));
    const c = dessin.querySelector('.curseur');
    bulle.hidden = ici === null;
    if (ici === null) { c?.setAttribute('d', ''); return; }
    const X = geo.x(ici), dec = spec.dec ?? 0;
    c.setAttribute('d', `M${X},${geo.h}V${geo.H - geo.b}`);
    const lignes = spec.series.filter((s) => !caches.has(s.id) && s.v[ici] !== null && s.v[ici] !== undefined && (s.type === 'ligne' || s.v[ici]));
    bulle.innerHTML = `<b>${esc(spec.points[ici].long)}</b>${lignes.map((s) => `<span><i class="${s.type}${s.pointille ? ' pointille' : ''}${s.fantome ? ' fantome' : ''}" style="--c:${s.couleur}"></i>${esc(s.nom)}<strong>${nb(s.v[ici], dec)}</strong></span>`).join('')}${spec.points[ici].note ? `<em>${esc(spec.points[ici].note)}</em>` : ''}<small>en ${esc(spec.unite)}</small>`;
    const w = bulle.offsetWidth, gauche = X + 14 + w > large ? X - 14 - w : X + 14;
    bulle.style.transform = `translate(${Math.max(0, Math.min(large - w, gauche))}px,${geo.h + 4}px)`;
  }

  const suivre = (ev) => lire(Math.floor((ev.clientX - zone.getBoundingClientRect().x - geo.g) / geo.pas));
  zone.addEventListener('pointermove', suivre);
  zone.addEventListener('pointerdown', suivre);
  zone.addEventListener('pointerleave', () => lire(null));
  zone.addEventListener('blur', () => lire(null));
  zone.addEventListener('keydown', (ev) => {
    const k = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
    if (k) { ev.preventDefault(); lire((ici ?? spec.ici ?? 0) + (ici === null ? 0 : k)); } else if (ev.key === 'Escape') lire(null);
  });
  cle.addEventListener('click', (ev) => {
    const s = ev.target.closest('[data-serie]');
    if (!s) return;
    const id = s.dataset.serie;
    if (!caches.delete(id)) caches.add(id);
    s.setAttribute('aria-pressed', !caches.has(id));
    dessiner(false);
  });
  for (const s of [...depart.series, ...(depart.seuils ?? [])]) if (s.cachee) caches.add(s.id);
  legende();
  dessiner(true);
  new ResizeObserver(() => { if (zone.clientWidth && zone.clientWidth !== large) dessiner(false); }).observe(zone);
  return (nouveau) => { spec = nouveau; lire(null); legende(); dessiner(true); };
}

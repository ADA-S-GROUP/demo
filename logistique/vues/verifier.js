// « Vérifier par soi-même », sous l'allocation : tout ce que l'outil a regardé, sur une seule image, avec ses filtres.
// L'outil peut se tromper : un écart se signale en un clic et arrive dans le manuel.
import { entrepots, produits, speciales } from '../journee.js';
import { HORIZON, constat, couverture, date, delais, gamme, indice, iso, jourCourt, jourLong, jourSimple, lundi, mouvement, ouvre, prevoir, references, semaine, suivi, versions } from '../suivi.js';
import { raisons } from '../metiers.js';
import { brasserie } from '../brasserie.js';
import { graphique } from '../graphique.js';
import { coche, esc, nb, txt } from '../dessin.js';

const nomDe = (e) => (e === 'tous' ? 'Tous les entrepôts' : entrepots.find((x) => x.id === e).nom);
const liste = (e) => (e === 'tous' ? references : gamme(e));
const choisi = (id, nom, options, valeur) => `<label><span>${nom}</span><select data-filtre="${id}">${options.map(([v, t]) => `<option value="${v}"${String(v) === String(valeur) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;

const DESSUS = '<span class="entier">au-dessus</span>';

// Un tableau de chiffres : la première colonne se lit, les autres s'alignent à droite.
export const tableau = (titre, tetes, lignes, genre = '') => `<div class="tableau${genre && ` tableau--${genre}`}" tabindex="0" role="region" aria-label="${esc(titre)}"><table><caption class="cache">${esc(titre)}</caption><thead><tr>${tetes.map((t) => `<th scope="col">${txt(t)}</th>`).join('')}</tr></thead><tbody>${lignes.map(({ cases, classe = '', attr = '' }) => `<tr class="${classe}" ${attr}>${cases.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;

// Le cas choisi plus haut ouvre le graphique sur son entrepôt et sa référence.
export const filtresDe = (cas) => { const s = speciales.find((x) => x.cas === cas); return { e: s.entrepot, p: s.produit }; };

const html = () => `<h2>Vérifiez par vous-même</h2><p class="chapo">L’outil peut se tromper. Voici ce qu’il a regardé, sur une seule image : refaites son raisonnement, ou cherchez ce qu’on vous a signalé au téléphone.</p>
  <div class="filtres"></div><p class="constat" aria-live="polite"></p><div class="verif__graphe"></div><div class="revision"></div><details class="chiffres"><summary>Les mêmes chiffres en tableau</summary><div></div></details><div class="signaler"></div>`;

export function verifier(el, etat, cas) {
  el.innerHTML = html();
  const f = (etat.suivi ??= { ...filtresDe(cas), v: 22, periode: 30, de: -15, a: 15 });
  const q = (s) => el.querySelector(s);
  let dessin = null;

  function filtres() {
    const nomRef = (p) => { const { jours } = f.e === 'tous' ? { jours: suivi('tous', p).jours[HORIZON].stock / suivi('tous', p).base } : couverture(f.e, p); return `${produits[p]} (${nb(jours, 1)} j)`; };
    q('.filtres').innerHTML = `${choisi('e', 'Entrepôt', [['tous', 'Tous les entrepôts'], ...entrepots.map((e) => [e.id, e.nom])], f.e)}
      ${choisi('p', 'Référence, et jours de stock', liste(f.e).map((p) => [p, nomRef(p)]), f.p)}
      ${choisi('v', 'Comparer la prévision avec', versions.slice(1).map((v) => [v, `Celle du ${jourSimple(lundi(v))} (S${v})`]), f.v)}
      <div class="filtres__periode"><span>Période</span><div class="choix" role="group" aria-label="La période">${[[30, '30 jours'], [90, '90 jours'], ['dates', 'Dates']].map(([p, t]) => `<button data-periode="${p}" aria-pressed="${f.periode === p}">${t}</button>`).join('')}</div></div>
      ${f.periode === 'dates' ? `<label><span>Du</span><input type="date" data-filtre="de" min="${iso(-HORIZON)}" max="${iso(HORIZON - 7)}" value="${iso(f.de)}"></label><label><span>Au</span><input type="date" data-filtre="a" min="${iso(7 - HORIZON)}" max="${iso(HORIZON)}" value="${iso(f.a)}"></label>` : ''}`;
  }

  function spec() {
    const s = suivi(f.e, f.p, etat.decisions), j = s.jours.filter((d) => ouvre(d.i) && d.i >= f.de && d.i <= f.a), ici = j.findIndex((d) => d.i >= 0);
    const avant = j.map((d) => prevoir(f.e, f.p, semaine(d.i), f.v) / 5), serie = (g) => j.map(g), manque = j.find((d) => d.manque > 0);
    const series = [
      { id: 'production', nom: 'Production', type: 'barre', couleur: 'var(--vert-vif)', v: serie((d) => d.production) },
      { id: 'transferts', nom: 'Transferts', type: 'barre', couleur: 'var(--bleu-vif)', v: serie((d) => Math.max(0, d.transfert)) },
      { id: 'absente', nom: 'Camion prévu, pas arrivé', type: 'barre', couleur: 'var(--vert-vif)', fantome: true, v: serie((d) => d.absente) },
      { id: 'commandes', nom: 'Commandes', type: 'barre', sens: -1, couleur: 'var(--ambre)', v: serie((d) => d.commandes) },
      { id: 'transferts', nom: 'Transferts, départ', type: 'barre', sens: -1, muette: true, couleur: 'var(--bleu-vif)', v: serie((d) => Math.max(0, -d.transfert)) },
      { id: 'avant', nom: `Prévision du ${jourSimple(lundi(f.v))}`, type: 'ligne', marche: true, pointille: true, sens: -1, couleur: 'var(--brique)', v: avant },
      { id: 'prevision', nom: 'Dernière prévision', type: 'ligne', marche: true, sens: -1, couleur: 'var(--brique)', v: serie((d) => d.prevision) },
      { id: 'stock', nom: 'Stock au sol', rang: 0, type: 'ligne', aire: true, projete: ici >= 0, couleur: 'var(--encre)', v: serie((d) => d.stock) },
    ].filter((x) => x.id === 'stock' || x.type === 'ligne' || x.v.some(Boolean));
    return {
      jours: j, avant, unite: 'palettes', ici: ici < 0 ? undefined : ici, sansTrait: ici === 0 && j[0].i > 0, series,
      seuils: [{ id: 'securite', nom: 'Stock de sécurité', v: s.securite, couleur: 'var(--acier7)' }, { id: 'maxi', nom: 'Stock maxi', v: s.maxi, couleur: 'var(--acier4)', cachee: true }],
      points: j.map((d) => ({ court: jourCourt(d.i), long: jourLong(d.i)[0].toUpperCase() + jourLong(d.i).slice(1), repere: date(d.i).getUTCDay() === 1, note: d.manque ? `Il en manque ${nb(d.manque)}` : '' })),
      marques: manque ? [{ i: j.indexOf(manque), v: Math.max(...j.slice(Math.max(0, j.indexOf(manque) - 1), j.indexOf(manque) + 2).map((d) => Math.max(d.stock, d.production + Math.max(0, d.transfert)))), t: `Manque ${nb(manque.manque)}` }] : [],
      resume: `${produits[f.p]}, ${nomDe(f.e)}.`,
    };
  }

  function phrase() {
    const c = constat(f.e, f.p, etat.decisions), quand = (i) => (i === 0 ? 'aujourd’hui' : i === 1 ? 'demain' : `le ${jourLong(i)}`);
    const t = [`<b>${nb(c.stock)} palettes ce matin</b>, pour un stock de sécurité de ${nb(c.securite)}.`];
    if (c.manque) {
      const { i, manque, sorties } = c.manque, la = f.e === 'tous' ? entrepots.filter((e) => gamme(e.id).includes(f.p) && suivi(e.id, f.p, etat.decisions).jours[i + HORIZON].manque).map((e) => e.nom).join(' et ') : '';
      t.push(i > 2 ? `Au rythme prévu, il en manquera ${nb(manque)} ${quand(i)}${la && `, à ${la}`}.` : la ? `Il en manque ${nb(manque)} ${quand(i)}, à ${la}.` : `${nb(sorties)} sont commandées pour ${quand(i)} : il en manque ${nb(manque)}.`);
    }
    if (c.bas && c.remonte) t.push(`${c.bas.i <= 0 ? 'Le stock repasse' : `Il passe sous la sécurité ${quand(c.bas.i)}, et repasse`} ${DESSUS} ${quand(c.remonte.i)}.`);
    else if (!c.bas) t.push(`Le stock reste ${DESSUS} de la sécurité.`);
    if (f.p === 'footppd') t.push('C’est une opération, pas un flux : après la finale, on n’en vend plus. <button class="lien" data-aller="operation">Voir comment on la finit</button>');
    return t.join(' ');
  }

  function revision() {
    const m = mouvement(f.e, f.p, f.v), net = m && Math.abs(m.ecart) >= 0.1;
    q('.revision').classList.toggle('calme', !net);
    q('.revision').innerHTML = !m ? '' : net ? `<p><b>La prévision a changé.</b> ${txt(`Pour la semaine ${m.s}, elle est passée de ${nb(m.avant)} à ${nb(m.apres)} palettes. L’équipe l’a su le ${jourSimple(lundi(m.su))}, soit ${m.jours} jours avant.`)}</p>
      <ul>${delais.map(([id, n]) => { const ok = m.jours >= n; return `<li class="${ok ? 'ok' : 'tard'}"><b>${esc(brasserie.etapes[id].nom)}</b><span>${ok ? `${coche}À temps` : 'Trop tard'}</span><small>a besoin de ${n} jours</small></li>`; }).join('')}</ul>`
      : `<p>Entre ces deux prévisions, presque rien n’a changé : ${nb(Math.abs(m.ecart) * 100)}&nbsp;% d’écart au plus, sur les huit semaines à venir.</p>`;
  }

  function chiffres(s) {
    q('.chiffres div').innerHTML = tableau(`${produits[f.p]}, ${nomDe(f.e)}, en palettes`, ['Jour', 'Stock le matin', 'Production', 'Transferts', 'Commandes', 'Dernière prévision', `Prévision du ${jourSimple(lundi(f.v))}`, 'Manque'],
      s.jours.map((d, k) => ({ classe: d.i === 0 ? 'jour0' : d.manque ? 'alerte' : '', cases: [d.i === 0 ? 'Aujourd’hui' : jourCourt(d.i).replace(' ', '&nbsp;'), nb(d.stock), d.production ? nb(d.production) : '', d.transfert ? `${d.transfert > 0 ? '+' : '−'}${nb(Math.abs(d.transfert))}` : '', d.commandes ? nb(d.commandes) : '', nb(d.prevision), nb(s.avant[k]), d.manque ? nb(d.manque) : ''] })), 'large');
  }

  function signaler() {
    const sien = etat.ecarts.find((x) => x.e === f.e && x.p === f.p);
    q('.signaler').innerHTML = sien ? `<h3>${coche}Noté : « ${esc(sien.raison)} »</h3><p>L’écart est dans le manuel, avec cet entrepôt et cette référence. L’équipe le relit vendredi, et corrige la règle ou l’outil.</p><button class="btn btn--clair" data-aller="manuel">Le voir dans le manuel</button>`
      : `<h3>Vous voyez autre chose que l’outil ?</h3><p>Dites-le. C’est comme ça qu’il s’améliore.</p><div class="choix" role="group" aria-label="Ce qui ne va pas">${raisons.map((r, i) => `<button data-raison="${i}">${esc(r)}</button>`).join('')}</div>`;
  }

  function tout(parts = true) {
    const s = spec();
    if (parts) filtres();
    q('.constat').innerHTML = phrase();
    if (dessin) dessin(s); else dessin = graphique(q('.verif__graphe'), s);
    revision(); chiffres(s); signaler();
  }

  el.addEventListener('change', (ev) => {
    const id = ev.target.dataset.filtre, v = ev.target.value;
    if (!id) return;
    if (id === 'e') { f.e = v; if (!liste(v).includes(f.p)) [f.p] = liste(v); } else if (id === 'p') f.p = v; else if (id === 'v') f.v = Number(v);
    else if (v) {
      f[id] = Math.max(-HORIZON, Math.min(HORIZON, indice(v)));
      if (f.a - f.de < 7) { if (id === 'de') f.a = Math.min(HORIZON, f.de + 7); else f.de = Math.max(-HORIZON, f.a - 7); }
      if (f.a - f.de < 7) { f.de = Math.min(f.de, HORIZON - 7); f.a = f.de + 7; }
    }
    tout();
    q(`[data-filtre="${id}"]`)?.focus({ preventScroll: true });
  });
  el.addEventListener('click', (ev) => {
    const p = ev.target.closest('[data-periode]')?.dataset.periode, r = ev.target.closest('[data-raison]')?.dataset.raison;
    if (p) {
      if (p !== 'dates') { f.periode = Number(p); f.de = -p / 2; f.a = p / 2; } else f.periode = 'dates';
      tout();
      q(`[data-periode="${p}"]`).focus({ preventScroll: true });
    } else if (r) { etat.ecarts.unshift({ e: f.e, p: f.p, ou: nomDe(f.e), quoi: produits[f.p], raison: raisons[r] }); signaler(); }
  });
  tout();
  return { suivre(c) { Object.assign(f, filtresDe(c)); tout(); }, refaire: () => tout(false) };
}

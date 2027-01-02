// Les projets d'amélioration et leur effet mesuré : quatre semaines avant, quatre semaines après.
import { actions, AUJOURDHUI, cas, causes, effet, phases, projets as enCours } from '../pilotage.js';
import { brasserie } from '../brasserie.js';
import { surProjet } from '../equipe.js';
import { causeDe, etats, pays, siteDe, sitesDe, surPays, toutLeJournal } from '../journal.js';
import { coche, esc, nb, txt } from '../dessin.js';

const metier = (id) => brasserie.etapes[id].metier;
const qui = (l) => l.map(([id, h]) => `${metier(id)} ${h} h`).join(', ');
const S0 = 20, S1 = 34;
const moy = (n) => nb(n, n % 1 ? 1 : 0);
const place = (s) => `${((s - S0) / (S1 - S0)) * 100}%`;

function graphique(a) {
  const e = effet(a), max = Math.max(...a.valeurs) * 1.15, H = 220, x = (i) => 8 + i * 48 + (i > 3 ? 24 : 0), y = (v) => H - (v / max) * H;
  const palier = (v, i, c) => `<path class="palier ${c}" d="M${x(i) - 4},${y(v)}H${x(i + 3) + 36}"/>`;
  return `<div class="mesure"><div class="mesure__tete"><h3>${esc(a.mesure)}</h3><p class="grand ${e.ecart < 0 ? '' : 'nul'}">${e.ecart < 0 ? `−${-e.ecart}&nbsp;%` : 'Aucun effet'}</p><p>${txt(a.suite)}</p></div>
    <svg viewBox="0 0 424 272" role="img" aria-label="${esc(`${a.mesure}. Moyenne avant : ${nb(e.avant, 1)}. Moyenne après : ${nb(e.apres, 1)}.`)}"><path class="base" d="M0,${H}H424"/>
      ${a.valeurs.map((v, i) => `<g tabindex="0" data-bulle="Semaine ${a.depuis - 4 + i} : ${v}"><rect class="prise" x="${x(i) - 8}" y="0" width="48" height="${H}"/><rect class="barre ${i > 3 ? 'apres' : ''}" style="--d:${i * 60}ms" x="${x(i) + 4}" y="${y(v)}" width="24" height="${Math.max(1, H - y(v))}"/></g><text x="${x(i) + 16}" y="${H + 20}">S${a.depuis - 4 + i}</text>`).join('')}
      ${palier(e.avant, 0, '')}${palier(e.apres, 4, 'apres')}
      <path class="depart" d="M206,0V${H + 8}"/><text class="fort" x="104" y="${H + 44}">Avant : ${moy(e.avant)}</text><text class="fort" x="316" y="${H + 44}">Après : ${moy(e.apres)}</text></svg></div>`;
}

export function projets({ etat }) {
  const aPresenter = Object.entries(etat.pistes).map(([c, p]) => { const x = cas.find((y) => y.id === c); return { ...x.pistes.find((y) => y.id === p), cause: x.cause }; });
  return {
    suite: ['L’opération du moment : finir l’édition football', 'operation'],
    html: `
    <header class="tete"><h1>On règle la cause, puis on mesure</h1><p>Chaque projet part d’une cause trouvée. Le comité du vendredi choisit, suit, et garde ce qui marche.</p></header>
    <section class="bloc bloc--carte"><h2>Les projets en cours</h2>
      <div class="gantt"><div class="gantt__axe" aria-hidden="true">${[20, 23, 26, 29, 32].map((s) => `<span style="left:${place(s)}">${s === AUJOURDHUI ? '' : `S${s}`}</span>`).join('')}<b style="left:${place(AUJOURDHUI)}">Aujourd’hui</b></div>
      ${aPresenter.map((p) => `<div class="gantt__ligne neuf"><p><b>${txt(p.t)}</b><small>Cause : ${esc(causes[p.cause].toLowerCase())}</small></p><div><i class="attente" style="left:${place(AUJOURDHUI)};width:calc(${place(S1)} - ${place(AUJOURDHUI)})">À présenter vendredi</i></div></div>`).join('')}
      ${enCours.map((p, n) => `<div class="gantt__ligne"><p><b>${esc(p.nom)}</b><small>Cause : ${esc(causes[p.cause].toLowerCase())}</small><small>Par semaine : ${esc(qui(surProjet[n]))}</small></p><div>${phases.map((f, i) => `<i class="phase phase--${i}" tabindex="0" data-bulle="${esc(`${f}, de la semaine ${p.temps[i]} à la semaine ${p.temps[i + 1]}`)}" style="left:${place(p.temps[i])};width:calc(${place(p.temps[i + 1])} - ${place(p.temps[i])} - 2px);--d:${n * 120 + i * 140}ms"></i>`).join('')}</div></div>`).join('')}
      <span class="gantt__jour" aria-hidden="true"><i style="left:${place(AUJOURDHUI)}"></i></span></div>
      <p class="cle">${phases.map((f, i) => `<span><i class="phase--${i}"></i>${f}</span>`).join('')}</p></section>
    <section class="bloc bloc--carte journal" id="journal"><h2>Un seul journal pour les huit sites</h2><p class="chapo">Trois pays, les mêmes problèmes. Chaque site ouvre ses actions ici, les autres répondent. Ce qui marche quelque part s’essaie ailleurs.</p>
      <div class="choix" role="group" aria-label="Le pays"><button data-pays="tous">Tous</button>${Object.entries(pays).map(([id, t]) => `<button data-pays="${id}">${esc(t)}</button>`).join('')}</div><div class="journal__corps"><ul></ul><div class="journal__vue" aria-live="polite"></div></div></section>
    <section class="bloc bloc--carte"><h2>Ce que les actions ont changé</h2><p class="chapo">Quatre semaines avant, quatre semaines après. C’est un effet estimé : autre chose a pu jouer en même temps.</p>
      <div class="bilan"><ul role="tablist" aria-label="Les actions terminées">${actions.map((a, i) => { const e = effet(a); return `<li role="presentation"><button role="tab" aria-selected="${i === 0}" data-action="${a.id}"><b>${txt(a.nom)}</b><span>${e.ecart < 0 ? `−${-e.ecart}&nbsp;%` : 'Aucun effet'}</span></button></li>`; }).join('')}</ul><div class="bilan__vue" role="tabpanel">${graphique(actions[0])}</div></div></section>`,
    apres(el) {
      const bloc = el.querySelector('.journal'), petit = matchMedia('(max-width:760px)');
      let choisi = 'limite', ou = 'tous';
      function lire() {
        const l = toutLeJournal(etat).filter((a) => surPays(a, ou)), a = l.find((x) => x.id === choisi) ?? l[0], reprise = etat.reprises.includes(a.id), c = causeDe(a);
        for (const b of bloc.querySelectorAll('[data-pays]')) b.setAttribute('aria-pressed', b.dataset.pays === ou);
        bloc.querySelector('ul').innerHTML = l.map((x) => `<li><button data-lire="${x.id}" aria-pressed="${x === a}" class="${x.vous ? 'vous' : ''}"><b>${txt(x.t)}</b><span>${sitesDe(x).map((y) => esc(siteDe[y])).join(', ')}</span><em class="etat-${x.etat}">${etats[x.etat]}</em></button></li>`).join('');
        bloc.querySelector('.journal__vue').innerHTML = `<h3>${txt(a.t)}</h3><dl><div><dt>Ouverte par</dt><dd>${esc(siteDe[a.de])}</dd></div><div><dt>Avec</dt><dd>${a.avec.map((y) => esc(siteDe[y])).join(', ')}</dd></div><div><dt>Menée par</dt><dd>${esc(a.qui)}</dd></div><div><dt>${a.etat === 'fait' ? 'Depuis' : 'Pour'}</dt><dd>${txt(a.pour)}</dd></div></dl>
          ${c ? `<p class="journal__cause">Cause : ${esc(c.toLowerCase())}</p>` : ''}
          <ul class="mots">${a.mots.map(([y, t]) => `<li><b>${esc(siteDe[y])}</b><p>${txt(t)}</p></li>`).join('')}</ul>
          ${a.resultat ? `<p class="journal__mesure">${txt(a.resultat)}</p>` : ''}
          ${a.essayer ? (reprise ? `<p class="journal__repris">${coche}Proposée à ${esc(siteDe[a.essayer])}. Elle est en haut du journal.</p>` : `<button class="btn" data-essayer="${a.id}">Proposer à ${esc(siteDe[a.essayer])}</button>`) : ''}`;
      }
      bloc.onclick = (ev) => {
        const b = ev.target.closest('[data-pays],[data-lire],[data-essayer]');
        if (!b) return;
        if (b.dataset.pays) ou = b.dataset.pays; else if (b.dataset.lire) choisi = b.dataset.lire; else etat.reprises.push(b.dataset.essayer);
        lire();
        if (b.dataset.lire) { bloc.querySelector(`[data-lire="${choisi}"]`).focus({ preventScroll: true }); if (petit.matches) bloc.querySelector('.journal__vue').scrollIntoView({ behavior: 'smooth' }); }
      };
      lire();
      const vue = el.querySelector('.bilan__vue');
      for (const b of el.querySelectorAll('[data-action]')) b.onclick = () => {
        for (const x of el.querySelectorAll('[data-action]')) x.setAttribute('aria-selected', x === b);
        vue.innerHTML = graphique(actions.find((a) => a.id === b.dataset.action));
        if (matchMedia('(max-width:760px)').matches) vue.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      };
    },
  };
}

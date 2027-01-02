// La base de données, derrière tous les écrans : d'où viennent les lignes, ce qu'on peut leur demander, et ce que l'équipe garde.
import { controles, csv, familles, questions, sources, tables } from '../base.js';
import { entrepots } from '../journee.js';
import { coche, esc, fleche, immobile, nb, txt } from '../dessin.js';

const PAGE = 8;
const valeur = (v) => (v === null || v === undefined ? '<span class="vide">vide</span>' : typeof v === 'number' ? nb(v, Number.isInteger(v) ? 0 : 1) : esc(v));
const grille = (lignes, { titre, liens = {}, neuves = () => false }) => {
  const cols = Object.keys(lignes[0]), droite = new Set(cols.filter((c) => lignes.every((l) => typeof l[c] === 'number' || l[c] === null) && lignes.some((l) => typeof l[c] === 'number')));
  return `<div class="lignes" tabindex="0" role="region" aria-label="${esc(titre)}"><table><thead><tr>${cols.map((c) => `<th scope="col" class="${droite.has(c) ? 'n' : ''}">${esc(c)}${liens[c] ? `<button data-table="${liens[c]}" title="Mène à la table ${liens[c]}">${fleche}${liens[c]}</button>` : ''}</th>`).join('')}</tr></thead>
    <tbody>${lignes.map((l) => `<tr class="${neuves(l) ? 'neuve' : ''}">${cols.map((c) => `<td class="${droite.has(c) ? 'n' : ''}">${valeur(l[c])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};
const colorer = (sql) => esc(sql).replace(/\b(SELECT|FROM|JOIN|ON|WHERE|AND|GROUP BY|ORDER BY|LIMIT|AS|DESC|SUM|COUNT|DISTINCT|ROUND|ABS|IS NOT NULL|IS NULL|NOT IN|HAVING)\b/g, '<b>$1</b>');
const copier = async (bouton, texte) => {
  const avant = bouton.innerHTML;
  try { await navigator.clipboard.writeText(texte); bouton.innerHTML = `${coche}Copié`; } catch { bouton.textContent = 'Copie refusée par le navigateur'; }
  setTimeout(() => { bouton.innerHTML = avant; }, 2200);
};
const libre = () => { try { return self === top; } catch { return false; } }; // dans un cadre, le navigateur bloque les téléchargements

export function donnees({ etat }, demandee) {
  const toutes = tables(etat), trouver = (id) => toutes.find((t) => t.id === id), total = toutes.reduce((n, t) => n + t.lignes.length, 0);
  const etatVue = { table: trouver(demandee)?.id ?? 'stocks', page: 0, entrepot: 'tous', controle: null, question: 'bas' };
  const parSource = (id) => toutes.filter((t) => t.source === id);
  return {
    suite: ['Et chez vous, ça donnerait quoi ?', 'vous'],
    html: `
    <header class="tete"><h1>Derrière les écrans, une seule base. Et elle est à vous.</h1><p>Chaque logiciel garde son rôle. L’outil vient lire ce qu’ils savent, et le range au même endroit. Tout ce que vous avez vu dans cette démo sort de ces ${toutes.length} tables.</p></header>
    <section class="arrivee"><ul>${Object.entries(sources).map(([id, s]) => `<li class="${s.main ? 'main' : ''}"><b>${esc(s.nom)}</b><span>${txt(s.quand)}</span><small>${esc(s.comment)}</small></li>`).join('')}</ul>
      <div class="arrivee__base"><p><b>La base de Houblonval</b></p><p><strong>${toutes.length}</strong> tables</p><p><strong>${nb(total)}</strong> lignes</p></div></section>
    <section class="bloc bloc--carte question"><h2>Posez une question</h2><p class="chapo">L’IA écrit la requête, la base donne le chiffre. On peut toujours relire les deux.</p>
      <div class="question__corps"><div class="question__liste" role="group" aria-label="Les questions">${questions.map((q) => `<button data-question="${q.id}">${txt(q.t)}</button>`).join('')}</div><div class="question__reponse" aria-live="polite"></div></div></section>
    <section class="bloc bloc--carte"><h2>Avant de calculer, l’outil vérifie</h2><p class="chapo">Une donnée fausse donne une décision fausse. Ces contrôles tournent chaque matin, avant tout le monde.</p>
      <ul class="controles">${controles.map((c) => { const n = c.trouve().length; return `<li class="${n ? 'vu' : ''}"><span>${n ? n : coche}</span><div><b>${esc(c.t)}</b><small>${n ? txt(c.dit) : 'Aucun ce matin'}</small></div>${n ? `<button class="lien" data-controle="${c.id}">Voir</button>` : ''}</li>`; }).join('')}</ul></section>
    <section class="bloc bloc--carte tables" id="tables"><h2>Les tables</h2><p class="chapo">Ouvrez-en une. Les lignes sont celles que l’outil utilise, et vos choix dans cette démo s’y ajoutent.</p>
      <div class="tables__corps"><nav aria-label="Les tables">${Object.entries(familles).map(([f, n]) => `<div><h3>${esc(n)}</h3>${toutes.filter((t) => t.famille === f).map((t) => `<button data-table="${t.id}"><span>${t.id}</span><small>${nb(t.lignes.length)}</small></button>`).join('')}</div>`).join('')}</nav><div class="tables__vue"></div></div></section>
    <section class="bloc trois"><div><h3>Un format que tout le monde connaît</h3><p>Une base SQL. N’importe quel informaticien sait l’ouvrir, et Excel sait la lire.</p></div><div><h3>Vous changez d’outil, vous gardez tout</h3><p>Les données, les règles et l’historique des décisions restent chez vous. L’écran, lui, se remplace.</p></div><div><h3>L’IA sert enfin à quelque chose</h3><p>Elle ne fouille plus dans huit fichiers. Elle lit une base propre, et vous donne des pistes.</p></div></section>`,
    apres(el) {
      const q = (s) => el.querySelector(s);
      function question() {
        const x = questions.find((y) => y.id === etatVue.question), l = x.faire();
        for (const b of el.querySelectorAll('[data-question]')) b.setAttribute('aria-pressed', b.dataset.question === x.id);
        q('.question__reponse').innerHTML = `<p class="constat">${txt(x.dit(l))}</p>${grille(l, { titre: x.t })}<div class="sql"><div><span>La requête</span><button data-copier-sql>Copier</button></div><pre><code>${colorer(x.sql)}</code></pre></div><button class="lien" data-aller="${x.voir[1]}">${esc(x.voir[0])}</button>`;
      }
      function table() {
        const t = trouver(etatVue.table), c = controles.find((x) => x.id === etatVue.controle && x.table === t.id && x.id !== 'quai');
        const parEntrepot = !c && t.lignes.length && 'entrepot' in t.lignes[0], l = c ? c.trouve() : parEntrepot && etatVue.entrepot !== 'tous' ? t.lignes.filter((x) => x.entrepot === etatVue.entrepot) : t.lignes;
        const pages = Math.max(1, Math.ceil(l.length / PAGE)), p = Math.min(etatVue.page, pages - 1), vue = l.slice(p * PAGE, (p + 1) * PAGE), s = sources[t.source];
        const voisines = new Set([...Object.values(t.liens), ...toutes.filter((x) => Object.values(x.liens).includes(t.id)).map((x) => x.id)]);
        for (const b of el.querySelectorAll('.tables nav [data-table]')) { b.toggleAttribute('aria-current', b.dataset.table === t.id); b.classList.toggle('liee', voisines.has(b.dataset.table)); }
        q('.tables__vue').innerHTML = `<div class="tables__tete"><div><h3>${t.id}</h3><p>${txt(t.dit)}</p><small>${esc(s.nom)}. ${txt(s.quand)}.</small></div></div>
          ${voisines.size ? `<p class="tables__liens">Reliée à ${[...voisines].map((v) => `<button class="lien" data-table="${v}">${v}</button>`).join('')}</p>` : ''}
          ${parEntrepot ? `<div class="choix" role="group" aria-label="L’entrepôt"><button data-entrepot="tous" aria-pressed="${etatVue.entrepot === 'tous'}">Tous</button>${entrepots.map((e) => `<button data-entrepot="${e.id}" aria-pressed="${etatVue.entrepot === e.id}">${esc(e.nom)}</button>`).join('')}</div>` : ''}
          ${c ? `<p class="tables__filtre">Seulement : ${esc(c.t.toLowerCase())}.<button class="lien" data-table="${t.id}">Tout montrer</button></p>` : ''}
          ${vue.length ? grille(vue, { titre: `La table ${t.id}`, liens: t.liens, neuves: (x) => x.qui === 'Vous' }) : '<p class="chapo">Aucune ligne.</p>'}
          <div class="tables__bas"><div><button class="btn btn--clair" data-page="-1" ${p ? '' : 'disabled'} aria-label="Lignes précédentes">←</button><span>${nb(p * PAGE + 1)} à ${nb(p * PAGE + vue.length)}, sur ${nb(l.length)}</span><button class="btn btn--clair" data-page="1" ${p < pages - 1 ? '' : 'disabled'} aria-label="Lignes suivantes">→</button></div>
            <div><button class="btn btn--clair" data-copier>Copier pour Excel</button>${libre() ? '<button class="btn btn--clair" data-fichier>Télécharger en CSV</button>' : ''}</div></div>`;
        etatVue.page = p;
      }
      const petit = matchMedia('(max-width:760px)'), montrer = (doux = true) => q(petit.matches ? '.tables__vue' : '#tables').scrollIntoView({ behavior: doux && !immobile() ? 'smooth' : 'auto' });
      el.onclick = (ev) => {
        const b = ev.target.closest('[data-question],[data-table],[data-entrepot],[data-page],[data-copier],[data-fichier],[data-copier-sql],[data-controle]');
        if (!b) return;
        const d = b.dataset;
        if (d.question) { etatVue.question = d.question; question(); } else if (d.controle) { const c = controles.find((x) => x.id === d.controle); Object.assign(etatVue, { table: c.table, controle: c.id, page: 0, entrepot: c.id === 'quai' ? 'bordeaux' : 'tous' }); table(); montrer(); } else if (d.table) { Object.assign(etatVue, { table: d.table, page: 0, controle: null }); table(); if (!b.closest('nav')) el.querySelector(`.tables nav [data-table="${d.table}"]`).focus({ preventScroll: true }); else if (petit.matches) montrer(); } else if (d.entrepot) { Object.assign(etatVue, { entrepot: d.entrepot, page: 0 }); table(); q(`[data-entrepot="${d.entrepot}"]`).focus({ preventScroll: true }); } else if (d.page) { etatVue.page += Number(d.page); table(); (q(`[data-page="${d.page}"]:not(:disabled)`) ?? q('[data-page]:not(:disabled)'))?.focus({ preventScroll: true }); } else if ('copierSql' in d) copier(b, questions.find((x) => x.id === etatVue.question).sql);
        else if ('copier' in d) copier(b, csv(trouver(etatVue.table).lignes).replaceAll(';', '\t'));
        else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([`\uFEFF${csv(trouver(etatVue.table).lignes)}`], { type: 'text/csv' })); a.download = `houblonval-${etatVue.table}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
      };
      question(); table();
      if (demandee && trouver(demandee)) requestAnimationFrame(() => montrer(false));
    },
  };
}

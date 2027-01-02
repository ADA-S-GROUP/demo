// L'opération football : passer d'une bière à son édition limitée, puis en revenir sans rien garder sur les bras.
import { brasserie } from '../brasserie.js';
import { arrets, commandes, conseil, emballages, finale, LIMITE, operation, semaines, taches, temps } from '../operation.js';
import { jourCourt, jourLong, jourSimple, lundi, ouvre } from '../suivi.js';
import { graphique } from '../graphique.js';
import { coche, compter, esc, nb, txt } from '../dessin.js';

const maj = (t) => t[0].toUpperCase() + t.slice(1);
const veille = (j) => { let k = j - 1; while (!ouvre(k)) k--; return k; };
const avantFinale = (j) => `${finale - j}&nbsp;jours avant la finale`;

// Ce que le choix donne, en deux phrases.
function verdict(o) {
  const reprise = `La ligne repasse sur la classique le ${jourSimple(o.retour.jour)}.`;
  if (o.fin !== null && o.canettes) return `<b>Le ${jourSimple(o.fin)}, il n’y a plus de palettes football. Mais il reste des canettes vides pour en remplir ${nb(o.canettes)}.</b> Un stock à zéro ne dit rien des emballages.`;
  if (o.fin !== null) return `<b>Rien à jeter. Mais l’édition manque dès le ${jourSimple(o.fin)}, ${avantFinale(o.fin)}.</b> La classique prend la place : même code-barres, mais plus de promotion. ${reprise}`;
  if (o.canettes) return `<b>L’édition tient jusqu’à la finale. Mais il reste ${nb(o.solder)} palettes à solder, et des canettes pour en remplir ${nb(o.canettes)}.</b> ${reprise}`;
  return `<b>L’édition tient jusqu’à la finale, et toutes les canettes servent.</b> Il reste ${nb(o.solder)} palettes à solder, soit une demi-journée de ventes. ${reprise}`;
}

const ruban = (o) => `<div class="ruban-ligne" role="img" aria-label="${esc(`Ce que sort la ligne : la classique jusqu’à la semaine 14, le football de la semaine 15 au ${jourSimple(o.retour.jour)}, puis la classique.`)}"><div>${o.pts.map((p) => {
  const t = p.sortiF + p.sortiC, f = t ? Math.round((p.sortiF / t) * 100) : 0;
  return `<i class="${t ? '' : 'rien'}${p.s >= 23 ? ' prevu' : ''}" style="--f:${f}%" data-bulle="${esc(`Semaine ${p.s} : ${[p.sortiF && `${nb(p.sortiF)} palettes de football`, p.sortiC && `${nb(p.sortiC)} de classique`].filter(Boolean).join(', ') || 'rien pour cette bière'}`)}"></i>`;
}).join('')}</div></div>`;

const spec = (o) => ({
  points: o.pts.map((p) => ({ court: `S${p.s}`, long: p.s === 23 ? 'Ce matin, semaine 23' : `Semaine ${p.s}, lundi ${jourSimple(lundi(p.s))}` })), ici: semaines.indexOf(23), unite: 'palettes', haut: 320,
  resume: 'Blonde classique, édition football et canettes football, semaine par semaine.',
  series: [
    { id: 'canettes', nom: 'Canettes football vides, en palettes à remplir', type: 'ligne', aire: true, projete: true, rang: 3, couleur: 'var(--brique)', v: o.pts.map((p) => (p.s < 15 ? null : p.canettes)) },
    { id: 'classique', nom: 'Blonde classique', type: 'ligne', projete: true, rang: 1, couleur: 'var(--vert-vif)', v: o.pts.map((p) => p.classique) },
    { id: 'football', nom: 'Édition football', type: 'ligne', projete: true, rang: 2, couleur: 'var(--ambre)', v: o.pts.map((p) => (p.s < 16 ? null : p.football)) }],
  marques: [{ i: semaines.indexOf(29), v: Math.max(o.canettes, o.solder, o.pts.at(-2).classique), t: 'Finale passée' }],
});

function restes(o) {
  const l = [{ nom: 'Palettes de bière', dispo: o.solder + o.produit, reste: o.solder }, ...emballages(o)], max = Math.max(...l.map((x) => x.dispo));
  return l.map((x) => `<div class="reste${x.reste > 1000 ? ' reste--gros' : ''}"><span>${esc(x.nom)}</span><div><i style="--v:${(x.dispo - x.reste) / max}"></i><i class="trop" style="--v:${x.reste / max}"></i></div><b>${x.reste ? nb(x.reste) : `${coche}0`}</b></div>`).join('');
}

const combis = (choix) => `<table><caption class="cache">Ce qui reste sur les bras pour chacun des douze choix</caption><thead><tr><th scope="col"><span class="cache">La dernière commande</span></th>${arrets.map((a) => `<th scope="col">S${a}</th>`).join('')}</tr></thead>
  <tbody>${commandes.map((c) => `<tr><th scope="row">${esc(c.nom)}</th>${arrets.map((a) => {
    const o = operation({ arret: a, commande: c.id }), bon = a === conseil.arret && c.id === conseil.commande, ici = choix.arret === a && choix.commande === c.id;
    return `<td><button data-combi="${a}|${c.id}" aria-pressed="${ici}" class="${bon ? 'bon' : o.perdu > 2500 ? 'lourd' : ''}" aria-label="${esc(`Arrêt en semaine ${a}, ${c.nom.toLowerCase()} : ${nb(o.perdu)} sur les bras, édition en rayon jusqu’${o.fin === null ? 'à la finale' : `au ${jourSimple(o.fin)}`}`)}"><b>${nb(o.perdu)}</b><small>${o.fin === null ? 'finale' : jourCourt(o.fin)}</small></button></td>`;
  }).join('')}</tr>`).join('')}</tbody></table>`;

export function vueOperation({ etat }) {
  const c = etat.operation;
  return {
    suite: ['Ouvrir la base de données', 'donnees'],
    html: `
    <header class="tete"><h1>L’édition football, du lancement à la dernière canette</h1><p>Une édition limitée n’est pas une bière comme une autre : elle commence, puis elle s’arrête. On la suit donc comme une opération, pas comme un stock de tous les jours.</p></header>
    <ol class="temps">${temps.map(([t, q, d, e], i) => `<li class="${e}"><span>${e === 'fait' ? coche : i + 1}</span><div><h2>${esc(t)}</h2><small${e ? '' : ' data-retour'}>${e === 'fait' ? 'Fait. ' : e === 'ici' ? 'En cours. ' : ''}${esc(q)}</small><p>${txt(d)}</p></div></li>`).join('')}</ol>
    <section class="bloc bloc--carte finir"><div class="finir__tete"><div><h2>Comment finir ?</h2><p class="chapo">À décider avant ${jourLong(LIMITE)} : après, le fournisseur lance la dernière commande de canettes.</p></div><button class="btn btn--clair" data-conseil>Voir ce que l’outil conseille</button></div>
      <div class="finir__choix"><div><h3>La dernière semaine de football sur la ligne</h3><div class="choix" role="group" aria-label="La dernière semaine de football">${arrets.map((a) => `<button data-arret="${a}">S${a}</button>`).join('')}</div></div>
        <div><h3>La dernière commande de canettes, pour le 21 juin</h3><div class="choix" role="group" aria-label="La dernière commande de canettes">${commandes.map((x) => `<button data-commande="${x.id}">${esc(x.nom)}</button>`).join('')}</div></div></div>
      <dl class="issue"><div><dt>L’édition est en rayon</dt><dd data-fin></dd></div><div><dt>Palettes à solder après</dt><dd data-solder>0</dd></div><div><dt>Canettes à jeter, en palettes</dt><dd data-canettes>0</dd></div></dl>
      <p class="constat" aria-live="polite"></p>
      <h3>Ce que sort la ligne, à Strasbourg</h3><div class="finir__ruban"></div>
      <p class="cle"><span><i class="k-classique"></i>Classique</span><span><i class="k-football"></i>Football</span><span><i class="k-deux"></i>Les deux dans la semaine</span></p>
      <h3>Ce qui reste en stock, en France</h3><div class="verif__graphe"></div></section>
    <div class="deux-cartes"><section class="bloc--carte"><h2>Plus de palettes ne veut pas dire plus d’emballages</h2><p class="chapo">Ce qui reste le soir de la finale, compté en palettes.</p><div class="restes"></div><p class="chapo">Les cartons et les présentoirs sont déjà livrés. Pour la prochaine édition, tout se commande pour la même date de fin.</p></section>
      <section class="bloc--carte"><h2>Les douze choix, d’un coup d’œil</h2><p class="chapo">En gros, ce qui reste sur les bras : palettes et canettes. En petit, le jour où l’édition manque.</p><div class="combis"></div></section></div>
    <section class="bloc bloc--carte prevenir"><h2>Une fin, quatre personnes à prévenir</h2><p class="chapo">C’est souvent là que ça casse : chacun finit de son côté.</p><ol></ol><div class="prevenir__bas"></div></section>`,
    apres(el) {
      const q = (s) => el.querySelector(s);
      let dessin = null, avant = { solder: 0, canettes: 0 };
      const tout = () => {
        const o = operation(c);
        for (const b of el.querySelectorAll('[data-arret]')) b.setAttribute('aria-pressed', Number(b.dataset.arret) === c.arret);
        for (const b of el.querySelectorAll('[data-commande]')) b.setAttribute('aria-pressed', Number(b.dataset.commande) === c.commande);
        const memes = c.arret === conseil.arret && c.commande === conseil.commande;
        q('[data-conseil]').disabled = memes; q('[data-conseil]').innerHTML = memes ? `${coche}C’est ce que l’outil conseille` : 'Voir ce que l’outil conseille';
        q('[data-fin]').innerHTML = o.fin === null ? 'jusqu’à la finale' : `jusqu’au ${jourSimple(veille(o.fin))}`;
        q('[data-fin]').parentElement.className = o.fin === null ? 'bien' : 'mal';
        compter(q('[data-solder]'), o.solder, { de: avant.solder, ms: 500 }); compter(q('[data-canettes]'), o.canettes, { de: avant.canettes, ms: 500 });
        q('[data-solder]').parentElement.className = o.solder > 500 ? 'mal' : 'bien'; q('[data-canettes]').parentElement.className = o.canettes > 500 ? 'mal' : 'bien';
        avant = o;
        q('[data-retour]').textContent = c.decidee ? `${maj(jourLong(o.retour.jour))}, décidé` : 'À décider';
        q('.constat').innerHTML = verdict(o);
        q('.finir__ruban').innerHTML = ruban(o); q('.restes').innerHTML = restes(o); q('.combis').innerHTML = combis(c);
        if (dessin) dessin(spec(o)); else dessin = graphique(q('.verif__graphe'), spec(o));
        q('.prevenir ol').innerHTML = taches(o).map((t) => `<li class="${c.decidee ? 'ok' : ''}"><b>${maj(jourLong(t.quand))}</b><span>${txt(t.t)}<small>${esc(brasserie.etapes[t.etape].metier)}</small></span><em>${c.decidee ? `${coche}Message prêt` : ''}</em></li>`).join('');
        q('.prevenir__bas').innerHTML = c.decidee ? `<p><b>Décidé.</b> Les quatre messages sont prêts. Vous les relisez avant l’envoi, et la décision est notée dans la base.</p><button class="btn btn--clair" data-aller="donnees/decisions">La voir dans la base</button>` : '<button class="btn" data-decider>Décider, et préparer les messages</button>';
      };
      const changer = (x) => { Object.assign(c, x, { decidee: false }); tout(); };
      el.onclick = (ev) => {
        const b = ev.target.closest('[data-arret],[data-commande],[data-combi],[data-conseil],[data-decider]');
        if (!b) return;
        if (b.dataset.arret) changer({ arret: Number(b.dataset.arret) });
        else if (b.dataset.commande) changer({ commande: Number(b.dataset.commande) });
        else if (b.dataset.combi) { const [arret, commande] = b.dataset.combi.split('|').map(Number); changer({ arret, commande }); q(`[data-combi="${b.dataset.combi}"]`).focus({ preventScroll: true }); }
        else if ('conseil' in b.dataset) changer(conseil);
        else { c.decidee = true; tout(); }
      };
      tout();
    },
  };
}

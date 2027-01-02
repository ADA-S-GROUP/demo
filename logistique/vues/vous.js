// « Et chez vous ? » : ce que le visiteur a reconnu dans la démo, ce que ça coûte avec ses chiffres, et comment on travaille.
import { calcul, compte, demarche, garde, HEURES, JOURS, pour, resume, retenus, SEMAINES, sujets } from '../vente.js';
import { LIENS } from '../../moteur/liens.js';
import { coche, compter, esc, fleche, nb, txt } from '../dessin.js';

export const choixDe = (s, rep) => `<div class="choix" role="group" aria-label="${esc(s.question)}">${s.reponses.map(([t], i) => `<button data-repondre="${s.id}|${i}" aria-pressed="${rep === i}">${esc(t)}</button>`).join('')}</div>`;

// Le bandeau au bas des autres vues : une question, et ce qu'on en ferait.
export function bandeau(s, etat) {
  const rep = etat.vous[s.id], p = s.reponses[rep]?.[1], n = retenus(etat.vous).length;
  return `<section class="chezvous${p ? ' retenu' : ''}"><div><small>Et chez vous ?</small><h2>${txt(s.question)}</h2></div>${choixDe(s, rep)}
    ${rep === undefined ? '' : `<p aria-live="polite">${p ? `<b>${p === 2 ? 'C’est un sujet.' : 'À vérifier.'}</b> ${txt(`On mesurerait d’abord : ${s.mesure[0].toLowerCase()}${s.mesure.slice(1)}`)}` : '<b>Tant mieux.</b> Ce n’est pas par là qu’il faut commencer.'}<button class="lien" data-aller="vous">${n ? `Voir ${n > 1 ? `vos ${n} sujets` : 'votre sujet'}` : 'Voir les autres questions'}</button></p>`}</section>`;
}

const EN_LETTRES = { 7: 'sept', 8: 'huit', 9: 'neuf', 10: 'dix' }, maj = (t) => t[0].toUpperCase() + t.slice(1);
const montant = (id, v) => (calcul[id].unite === '€' ? `${nb(v)}&nbsp;€` : calcul[id].unite ? `${v}&nbsp;${calcul[id].unite}` : v);

export function vous({ etat }) {
  return {
    html: `
    <header class="tete"><h1>Et chez vous ?</h1><p>Houblonval est inventée, ses problèmes non. ${maj(EN_LETTRES[sujets.length] ?? String(sujets.length))} questions : on voit tout de suite par où commencer. Vos réponses restent dans cette page, rien n’est envoyé.</p></header>
    <section class="sujets"><ol>${sujets.map((s) => `<li data-sujet="${s.id}"><h2>${txt(s.question)}</h2>${choixDe(s, etat.vous[s.id])}</li>`).join('')}</ol><aside aria-live="polite"></aside></section>
    <section class="bloc cout"><div class="cout__choix"><h2>Ce que ça vous coûte, avec vos chiffres</h2><p class="chapo">Des valeurs d’exemple sont cochées. Mettez les vôtres.</p>${Object.entries(calcul).map(([id, c]) => `<div><h3>${txt(c.t)}</h3><div class="choix" role="group" aria-label="${esc(c.t)}">${c.choix.map((v) => `<button data-calcul="${id}|${v}">${montant(id, v)}</button>`).join('')}</div></div>`).join('')}</div>
      <div class="cout__total"><p class="grand"><span data-euros></span>&nbsp;€</p><p data-formule-euros></p><p class="grand"><span data-jours></span>&nbsp;jours</p><p data-formule-jours></p><p class="cout__note">Tout ne disparaîtra pas : une partie des transferts est normale. Ce chiffre dit seulement si ça vaut la peine de mesurer.</p></div></section>
    <section class="bloc demarche"><h2>Comment on travaille</h2><p class="chapo">Le bon problème d’abord, l’outil ensuite. C’est la méthode des usines, appliquée à l’information.</p>
      <ol>${demarche.map((d) => `<li><h3>${esc(d.t)}</h3><p>${txt(d.d)}</p><p class="avez"><small>Vous repartez avec</small>${txt(d.avez)}</p></li>`).join('')}</ol></section>
    <section class="bloc bloc--carte"><h2>Ce qui reste chez vous à la fin</h2><dl class="garde">${garde.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${txt(d)}</dd></div>`).join('')}</dl></section>
    <section class="bloc pourqui"><div><h2>C’est pour vous si</h2><ul>${pour.oui.map((t) => `<li>${coche}<span>${txt(t)}</span></li>`).join('')}</ul></div><div><h2>Ce n’est pas pour vous si</h2><ul>${pour.non.map((t) => `<li><span>${txt(t)}</span></li>`).join('')}</ul></div></section>
    <section class="fin"><h2>On regarde votre flux ensemble&nbsp;?</h2><p>Trente minutes, avec vos écrans. On vous dit s’il y a un sujet, et par où commencer.</p>
      <div><a class="btn" href="${LIENS.rdv}" target="_blank" rel="noopener">Réserver 30 minutes</a><button class="btn btn--clair" data-resume>Copier mon résumé</button><button class="btn btn--clair" data-aller="contexte">Revoir la démo</button></div>
      <p class="fin__qui">Derrière cette démo : Amaury Amal, ADA’s Group. Des stocks et de la logistique pilotés dans un grand groupe industriel, puis la même méthode, appliquée aux flux d’information. Une démo n’est pas un outil prêt à l’emploi : chez vous, il faut vos données, vos règles et des essais.</p></section>`,
    apres(el) {
      const q = (s) => el.querySelector(s);
      let avant = { euros: 0, jours: 0 };
      function cote() {
        const l = retenus(etat.vous), faites = sujets.filter((s) => s.id in etat.vous).length;
        q('.sujets aside').innerHTML = `<h2>${!faites ? 'Vos sujets' : l.length ? `${l.length} ${l.length > 1 ? 'sujets' : 'sujet'} à regarder` : 'Rien à signaler'}</h2>
          ${!faites ? '<p>Répondez à une question : ce qu’on mesurerait d’abord s’affiche ici.</p>' : l.length ? `<ol>${l.slice(0, 3).map((s) => `<li class="${s.poids === 2 ? 'net' : ''}"><b>${esc(s.titre)}</b><p>${txt(s.mesure)}</p><button class="lien" data-aller="${s.voir[1]}">${esc(s.voir[0])}</button></li>`).join('')}</ol>${l.length > 3 ? `<p class="reste-sujets">Et aussi : ${l.slice(3).map((s) => esc(s.titre.toLowerCase())).join(', ')}.</p>` : ''}` : `<p>Sur ${faites > 1 ? `ces ${faites} points` : 'ce point'}, vous êtes au clair.${faites < sujets.length ? ' Il reste des questions.' : ' Votre flux tient. Gardez quand même la démo pour le jour où ça change.'}</p>`}
          ${faites ? `<p class="avancee"><i style="width:${(faites / sujets.length) * 100}%"></i></p><small>${faites} sur ${sujets.length} questions</small>` : ''}${l.length ? `<a class="btn" href="${LIENS.rdv}" target="_blank" rel="noopener">En parler, 30 minutes${fleche}</a>` : ''}`;
      }
      function argent() {
        const c = compte(etat.chiffres);
        for (const b of el.querySelectorAll('[data-calcul]')) { const [id, v] = b.dataset.calcul.split('|'); b.setAttribute('aria-pressed', etat.chiffres[id] === Number(v)); }
        compter(q('[data-euros]'), c.euros, { de: avant.euros, ms: 500 }); compter(q('[data-jours]'), c.jours, { de: avant.jours, ms: 500 });
        q('[data-formule-euros]').innerHTML = txt(`de transferts d’urgence par an. ${etat.chiffres.transferts} par semaine, ${nb(etat.chiffres.camion)} € l’un, sur ${SEMAINES} semaines.`);
        q('[data-formule-jours]').innerHTML = txt(`de travail par an à refaire les plans. ${etat.chiffres.heures} h par jour, ${JOURS} jours, divisées par des journées de ${HEURES} h.`);
        avant = c;
      }
      el.onclick = async (ev) => {
        const b = ev.target.closest('[data-calcul],[data-resume]');
        if (b?.dataset.calcul) { const [id, v] = b.dataset.calcul.split('|'); etat.chiffres[id] = Number(v); argent(); } else if (b) {
          const t = resume(etat.vous, etat.chiffres, LIENS.rdv);
          try { await navigator.clipboard.writeText(t); b.innerHTML = `${coche}Copié : collez-le dans un mail`; } catch {
            if (!q('.fin textarea')) { b.closest('div').insertAdjacentHTML('afterend', '<textarea class="fin__texte" readonly rows="9" aria-label="Votre résumé, à copier"></textarea>'); q('.fin textarea').value = t; }
            q('.fin textarea').select();
          }
        }
      };
      cote(); argent();
      el.quandRepondu = cote;
    },
  };
}

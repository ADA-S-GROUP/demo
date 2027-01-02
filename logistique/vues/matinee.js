// La journée de l'équipe : qui attend le plan de qui, à quelle heure chacun publie, et ce qui arrive quand l'un prend du retard.
import { brasserie } from '../brasserie.js';
import { annonce, DU_MATIN, dernier, etatA, FERMETURE, heure, horaires, LIMITE, OUVERTURE } from '../equipe.js';
import { camionsDe, ordrePostes, postes, site } from '../postes.js';
import { trajets } from '../journee.js';
import { cas } from '../pilotage.js';
import { coche, esc, txt } from '../dessin.js';

const nom = (id) => brasserie.etapes[id].metier, minuscule = (t) => t[0].toLowerCase() + t.slice(1);
const place = (m) => ((m - OUVERTURE) / (FERMETURE - OUVERTURE)) * 100;
// Ce qui arrive sans personne, avant l'équipe.
const arrivees = [[310, 'SAP'], [360, 'La production'], [450, 'Le transport'], [465, 'Les entrepôts']];
const RETARD = 60;

export function matinee({ etat }) {
  const vue = { heure: 9 * 60 + 20, retard: false }, parBrasserie = {};
  for (const { de, vers } of trajets) parBrasserie[de] = (parBrasserie[de] ?? 0) + camionsDe(etat, de, vers).length;
  return {
    suite: cas.some((c) => !(c.id in etat.decisions)) ? ['Trouver une solution pour les commandes sans stock', 'flux/allocation'] : ['Le plan d’envois, écran de travail', 'flux/deploiement'],
    html: `
    <header class="tete"><h1>Chacun attend le plan d’un autre</h1><p>Ce que l’un publie, le suivant le prend comme point de départ. Un retard le matin se paie donc en fin de journée.</p></header>
    <section class="bloc bloc--carte matinee">
      <div class="matinee__reglages"><div class="choix" role="group" aria-label="Avant, ou avec l’outil"><button data-mode="avant">Avant, dans Excel</button><button data-mode="maintenant">Avec l’outil</button></div>
        <button role="switch" data-retard class="bascule-seule"><span class="inter"><i></i></span>La production publie avec une heure de retard</button></div>
      <p class="constat" aria-live="polite"></p>
      <div class="journee"><div class="journee__axe" aria-hidden="true">${[6, 8, 10, 12, 14, 16].map((h) => `<span style="left:${place(h * 60)}%">${h} h</span>`).join('')}</div>
        <div class="journee__nuit"><p><b>Les données de la nuit</b><small>Elles arrivent seules</small></p><div>${arrivees.map(([m, t]) => `<i tabindex="0" style="left:${place(m)}%" data-bulle="${esc(`${t}, ${heure(m)}`)}"></i>`).join('')}</div></div>
        ${DU_MATIN.map((id) => `<button class="journee__ligne" data-aller="flux/${id}" data-ligne="${id}"><p><b>${esc(nom(id))}</b><small></small></p><div><i></i></div></button>`).join('')}
        <div class="journee__plan" aria-hidden="true"><i class="journee__limite" style="left:${place(LIMITE)}%"><em>15 h</em></i><i class="journee__heure"></i><svg preserveAspectRatio="none" viewBox="0 0 100 100"></svg></div></div>
      <label class="horloge"><span>Il est <output></output></span><input type="range" min="${7 * 60}" max="${17 * 60}" step="10" aria-label="L’heure"></label>
      <p class="cle"><span><i style="background:var(--vert-vif)"></i>Publié</span><span><i style="background:var(--ambre)"></i>En cours</span><span><i style="background:var(--acier4)"></i>Pas commencé</span></p>
      <p class="chapo">Après 15 h, les transporteurs sous contrat ne prennent plus rien pour le lendemain. Il ne reste que le prix du jour.</p></section>
    <section class="bloc bloc--carte"><h2>Le point camions, entre le déploiement et le transport</h2><p class="chapo">Le lundi, on annonce au transport combien de camions il faudra. Chaque matin, le nombre bouge. Ces deux métiers se parlent dix minutes, avec le même chiffre sous les yeux.</p>
      <div class="point-camions">${Object.entries(parBrasserie).map(([b, n]) => { const e = annonce[b]; return `<div class="${e ? 'bouge-camions' : ''}"><h3>${esc(site[b])}</h3><dl><div><dt>Annoncés lundi</dt><dd>${n - e}</dd></div><div><dt>Ce matin</dt><dd>${n}</dd></div></dl><p>${e < 0 ? `<b>${-e} de trop.</b> À rendre tout de suite : un camion réservé se paie, même vide.` : e > 0 ? `<b>${e} de plus.</b> À demander maintenant, tant que les contrats répondent.` : `${coche}<b>Rien à changer.</b>`}</p></div>`; }).join('')}</div></section>
    <section class="bloc bloc--carte"><h2>Qui donne quoi à qui</h2><p class="chapo">La sortie de l’un est l’entrée de l’autre. Vos métiers n’ont pas forcément ces noms, mais le tableau se remplit chez tout le monde.</p>
      <div class="tableau tableau--large donne" tabindex="0" role="region" aria-label="Ce que chaque métier reçoit et publie"><table><thead><tr><th scope="col">Métier</th><th scope="col">Il prend</th><th scope="col">Il publie</th><th scope="col">À</th><th scope="col">Dans SAP, ça devient</th><th scope="col">Repris par</th></tr></thead><tbody></tbody></table></div></section>`,
    apres(el) {
      const q = (s) => el.querySelector(s), plan = q('.journee__plan');
      function tout() {
        const h = horaires(etat.mode, vue.retard ? RETARD : 0), normal = horaires(etat.mode), avant = etat.mode === 'avant', fin = dernier(h), t = h.transport.fin;
        for (const b of el.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === etat.mode);
        const r = q('[data-retard]'); r.setAttribute('aria-checked', vue.retard); r.classList.toggle('on', vue.retard);
        q('.constat').innerHTML = txt(vue.retard
          ? t > LIMITE ? `Une heure perdue à la production, et le transport finit à ${heure(t)}. Trop tard pour les contrats.` : `Une heure perdue à la production : le transport finit à ${heure(t)}. Il reste ${heure(LIMITE - t)} de marge, et la journée tient.`
          : `Le dernier plan de production sort à ${heure(h.production.fin)}. À partir de là, le calcul du déploiement est le bon. Le dernier plan du jour sort à ${heure(fin)}.`).replace(/^(.*?\.)/, '<b>$1</b>');
        for (const id of DU_MATIN) {
          const l = q(`[data-ligne="${id}"]`), x = h[id], e = etatA(h, id, vue.heure), barre = l.querySelector('div i');
          l.dataset.etat = e.etat;
          l.querySelector('small').textContent = e.t ?? `Attend ${e.de.length > 1 ? e.de.map((a) => minuscule(postes[a].plan)).join(' et ') : minuscule(postes[e.de[0]].plan)}`;
          barre.style.left = `${place(x.debut)}%`; barre.style.width = `${place(x.fin) - place(x.debut)}%`;
          barre.classList.toggle('decale', vue.retard && x.fin > normal[id].fin); barre.classList.toggle('tard', id === 'transport' && x.fin > LIMITE);
          l.setAttribute('aria-label', `${nom(id)}, de ${heure(x.debut)} à ${heure(x.fin)}. ${l.querySelector('small').textContent}. Ouvrir son écran`);
        }
        q('.journee__heure').style.left = `${place(vue.heure)}%`;
        q('output').textContent = heure(vue.heure); q('[type=range]').value = vue.heure;
        // Un trait part de la fin d'un plan et descend jusqu'au début de celui qui l'attendait.
        const rang = (id) => DU_MATIN.indexOf(id), n = DU_MATIN.length;
        q('.journee__plan svg').innerHTML = DU_MATIN.flatMap((id) => h[id].attend.map((a) => {
          const x1 = place(h[a].fin), x2 = place(h[id].debut), y1 = ((rang(a) + 0.5) / n) * 100, y2 = ((rang(id) + 0.5) / n) * 100;
          return `<path class="${h[a].fin === h[id].debut ? 'bloque' : ''}" d="M${x1},${y1}V${(y1 + y2) / 2}H${x2}V${y2}"/>`;
        })).join('');
        q('.donne tbody').innerHTML = ordrePostes.map((id) => { const p = postes[id]; return `<tr><th scope="row"><button class="lien" data-aller="flux/${id}">${esc(nom(id))}</button></th><td>${p.entrees.map((e) => esc(e.t)).join('<br>')}</td><td><b>${esc(p.plan)}</b><small>${avant ? esc(p.ancien.nom) : esc(p.sortie.fichier)}</small></td><td>${h[id].lundi ? 'Lundi, ' : ''}${heure(h[id].fin)}</td><td>${esc(p.sortie.dans ? 'Le planning de quai' : p.sortie.devient.replace(/^des |^les /, '').replace(/^./, (x) => x.toUpperCase()))}</td><td>${p.sortie.repris.map(([x]) => esc(nom(x))).join('<br>')}</td></tr>`; }).join('');
      }
      el.onclick = (ev) => {
        const b = ev.target.closest('[data-mode],[data-retard],[data-aller^="flux/"]');
        if (!b) return;
        if (b.dataset.aller) { etat.auPoste = true; return; }
        if (b.dataset.mode) etat.mode = b.dataset.mode; else vue.retard = !vue.retard;
        tout();
      };
      q('[type=range]').oninput = (ev) => { vue.heure = Number(ev.target.value); tout(); };
      tout();
    },
  };
}

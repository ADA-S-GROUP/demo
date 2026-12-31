// Monte une démo à partir de son scénario : les trois colonnes, le guide et la fin.
import { creerDeroule, Annule } from './deroule.js';
import { creerSchema } from './schema.js';
import { esc, htmlFichier, htmlMail, blocsReponse, origines } from './rendu.js';
import { LIENS } from './liens.js';

export function monter(hote, sc) {
  const etat = { ...sc.depart };
  const noeuds = [...sc.briques, ...sc.outils];
  const deroule = creerDeroule();
  let demande = null;     // la demande affichée
  let rep = null;         // sa réponse
  let ouvert = null;      // le fichier affiché dans le lecteur
  let enCours = false;
  let guide = { actif: true, etape: 0, acte: 0, fait: false };

  hote.innerHTML = `
  <div class="page">
    <header class="entete">
      <a class="mono" href="/">ADA’s Group</a><span>${esc(sc.titre)}</span>
      <span class="avis">Démonstration, réponses préparées, données fictives</span>
    </header>
    <section class="guide" aria-label="Le guide"></section>
    <main class="ecran">
      <section class="col col--cerveau"><h2>Le cerveau</h2><div class="reglages"></div></section>
      <section class="col col--schema"><h2>Ce que Claude lit</h2><div class="hote-schema"></div><div class="lecteur"></div></section>
      <section class="col col--claude claude"><h2>Claude</h2>
        <div class="piste" aria-hidden="true"></div>
        <div class="demandes" hidden></div>
        <div class="fil-claude"></div>
      </section>
    </main>
  </div>
  <section class="fin" hidden></section>
  <dialog class="feuille" aria-label="Fichier"><div class="lecteur"></div><button class="btn fermer">Fermer</button></dialog>`;

  const $ = (q) => hote.querySelector(q);
  const page = $('.page'), fin = $('.fin'), zoneGuide = $('.guide'), fil = $('.fil-claude'), feuille = $('dialog');
  const lecteur = $('.col--schema .lecteur');
  const etroit = () => matchMedia('(max-width: 760px)').matches;
  const schema = creerSchema($('.hote-schema'), { gauche: sc.briques, droite: sc.outils, sortie: 'La réponse' });
  $('.piste').innerHTML = noeuds.map((b) => `<i data-id="${b.id}" style="--teinte:var(--${b.teinte})"></i>`).join('') + '<span></span>';

  // ---------- Les réglages ----------
  const htmlBrique = (b) => `<div class="brique" data-id="${b.id}" style="--teinte:var(--${b.teinte})">
    <button class="inter" role="switch" aria-label="${esc(b.nom)}"><i></i></button>
    <button class="brique__lire" title="Lire le fichier"><b>${esc(b.nom)}</b><span>${esc(b.phrase)}</span></button></div>`;
  $('.reglages').innerHTML = `
    <div class="groupe"><h3>Les fichiers</h3>${sc.briques.map(htmlBrique).join('')}</div>
    <div class="groupe"><h3>Les outils</h3>${sc.outils.map(htmlBrique).join('')}</div>
    <div class="groupe"><h3>Qui demande</h3><div class="roles">${sc.roles.map((r) => `<button data-role="${r.id}">${esc(r.nom)}</button>`).join('')}</div><p class="role-qui"></p></div>`;
  $('.demandes').innerHTML = Object.entries(sc.demandes).map(([id, d]) => `<button data-demande="${id}">${esc(d.texte)}</button>`).join('');

  function marquer(id, e) {
    schema.etat(id, e);
    const p = $(`.piste [data-id="${id}"]`);
    if (p) p.className = e;
  }
  function peindreReglages(neufs = []) {
    for (const b of noeuds) {
      const d = $(`.brique[data-id="${b.id}"]`);
      d.classList.toggle('on', etat[b.id]);
      d.classList.toggle('neuve', neufs.includes(b.id));
      d.querySelector('.inter').setAttribute('aria-checked', etat[b.id]);
    }
    for (const r of hote.querySelectorAll('[data-role]')) r.setAttribute('aria-pressed', r.dataset.role === etat.role);
    $('.role-qui').textContent = sc.roles.find((r) => r.id === etat.role).phrase;
  }
  function peindreSchema(lus = []) {
    for (const b of noeuds) marquer(b.id, lus.includes(b.id) ? 'lu' : etat[b.id] ? 'on' : '');
    const n = noeuds.filter((b) => etat[b.id]).length;
    $('.piste span').textContent = n ? `${n} sur ${noeuds.length} branchés` : 'Rien n’est branché';
  }

  // ---------- Le lecteur ----------
  function lire(id, vise = null, auClic = false) {
    ouvert = id;
    const b = sc.sources[id];
    const lu = rep?.lecture.find((x) => x.id === id);
    const html = htmlFichier(b, { utiles: lu?.lignes ?? [], vise });
    lecteur.innerHTML = html;
    if (auClic && etroit()) {
      feuille.querySelector('.lecteur').innerHTML = html;
      feuille.showModal();
      feuille.querySelector('.vise')?.scrollIntoView({ block: 'center' });
    } else if (auClic) lecteur.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function lecteurVide() {
    ouvert = null;
    lecteur.innerHTML = '<p class="lecteur__vide">Aucun fichier ouvert. Claude n’a rien à lire sur l’entreprise.</p>';
  }

  // ---------- La réponse ----------
  const htmlDemande = (t, saisie) => {
    const r = sc.roles.find((x) => x.id === etat.role);
    return `<div class="demande"><small>${esc(r.personne)}</small><span class="${saisie ? 'curseur' : ''}">${esc(t)}</span></div>
      <div class="etat" role="status"></div><div class="reponse"></div>`;
  };
  function dire(texte, teinte) {
    fil.querySelector('.etat').innerHTML = texte
      ? `<i style="${teinte ? `--teinte:var(--${teinte})` : ''}"></i><span>${esc(texte)}</span><button class="lien" data-vite>Tout afficher</button>` : '';
    if (texte) $('.piste span').textContent = texte;
  }

  async function jouer(id) {
    const attendre = deroule.demarrer();
    demande = id; rep = null; enCours = true;
    const d = sc.demandes[id];
    peindreSchema(); schema.etat('sortie', ''); schema.sortie('La réponse');
    lecteurVide(); peindreGuide();
    fil.innerHTML = htmlDemande('', true);
    if (etroit()) $('.claude').scrollIntoView({ block: 'start' });
    try {
      const saisie = fil.querySelector('.demande span');
      for (let i = 1; i <= d.texte.length; i++) { saisie.textContent = d.texte.slice(0, i); await attendre(24); }
      saisie.className = '';
      const r = d.repondre(etat);
      rep = r;
      dire('Claude réfléchit'); await attendre(500);
      if (!r.lecture.length) { dire('Claude cherche ce qu’il sait de l’entreprise : rien'); await attendre(1200); }
      for (const x of r.lecture) {
        const b = sc.sources[x.id];
        marquer(x.id, 'lit'); lire(x.id);
        dire(`Claude lit : ${b.nom}`, b.teinte);
        await attendre(x.id === 'procedure' ? 1500 : 750);
        marquer(x.id, 'lu');
      }
      schema.sortie(r.sortie); schema.etat('sortie', 'lu');
      dire('Claude écrit');
      const zone = fil.querySelector('.reponse');
      for (const bloc of blocsReponse(r, sc)) { zone.insertAdjacentHTML('beforeend', bloc); await attendre(450); }
      // On laisse ouvert le fichier le plus parlant : la procédure si elle a servi, sinon le premier lu.
      const parlant = r.lecture.find((x) => x.id === 'procedure') ?? r.lecture[0];
      if (parlant) lire(parlant.id);
      terminer(r);
    } catch (e) { if (!(e instanceof Annule)) throw e; }
  }
  function terminer(r) {
    enCours = false;
    dire('');
    peindreSchema(r.lecture.map((x) => x.id));
    guide.fait = true;
    peindreGuide();
  }

  // Un réglage change : la réponse affichée se met à jour tout de suite, les passages modifiés se signalent.
  function recalculer() {
    peindreReglages();
    if (!demande) { peindreSchema(); return; }
    deroule.annuler();
    const phrases = () => new Set([...fil.querySelectorAll('.reponse > p, .questions li, .mail p, .mail__tete span, .mail__pj, .notes p')].map((e) => e.textContent));
    const avant = phrases();
    rep = sc.demandes[demande].repondre(etat);
    fil.innerHTML = htmlDemande(sc.demandes[demande].texte, false);
    fil.querySelector('.reponse').innerHTML = blocsReponse(rep, sc).join('');
    for (const e of fil.querySelectorAll('.reponse > p, .questions li, .mail p, .mail__pj, .notes p')) if (!avant.has(e.textContent)) e.classList.add('change');
    schema.sortie(rep.sortie); schema.etat('sortie', 'lu');
    if (ouvert) lire(ouvert);
    enCours = false;
    terminer(rep);
  }

  // ---------- Le guide ----------
  function peindreGuide() {
    $('.demandes').hidden = guide.actif;
    if (!guide.actif) {
      zoneGuide.innerHTML = `<div><h1>À vous d’essayer.</h1><p class="guide__texte">Coupez une brique, connectez un outil, changez de personne : la réponse suit. Touchez une phrase soulignée pour voir d’où elle vient.</p></div>
        <div class="guide__actions"><button class="btn" data-g="fin">Voir l’avant et l’après</button><button class="lien" data-g="debut">Reprendre le guide</button></div>`;
      return;
    }
    const et = sc.guide[guide.etape], acte = et.actes[guide.acte];
    const dernierActe = guide.acte === et.actes.length - 1, derniere = guide.etape === sc.guide.length - 1;
    // Quand un acte en appelle un autre, son bouton prend la place de « Continuer ».
    const suivant = guide.fait && !dernierActe ? et.actes[guide.acte + 1] : null;
    const texte = guide.fait ? acte.apres : acte.texte;
    const bouton = enCours ? 'Tout afficher' : suivant ? suivant.bouton : guide.fait ? (derniere ? 'Voir l’avant et l’après' : 'Continuer') : acte.bouton;
    zoneGuide.innerHTML = `<div><span class="mono">Étape ${guide.etape + 1} sur ${sc.guide.length}</span><span class="crans">${sc.guide.map((_, i) => `<i class="${i <= guide.etape ? 'fait' : ''}"></i>`).join('')}</span>
      <h1>${esc(et.titre)}</h1><p class="guide__texte" aria-live="polite">${esc(texte)}</p></div>
      <div class="guide__actions"><button class="btn" data-g="${enCours ? 'vite' : 'avance'}">${esc(bouton)}</button><button class="lien" data-g="passer">Passer</button></div>`;
  }
  function lancerActe() {
    guide.fait = false;
    const acte = sc.guide[guide.etape].actes[guide.acte];
    const neufs = Object.keys(acte.etat).filter((k) => acte.etat[k] === true && !etat[k]);
    // On repart de l'état prévu par le guide, même si le visiteur a touché aux réglages.
    Object.assign(etat, sc.depart);
    sc.guide.slice(0, guide.etape + 1).forEach((e, i) => e.actes.slice(0, i < guide.etape ? undefined : guide.acte + 1).forEach((a) => Object.assign(etat, a.etat)));
    peindreReglages(neufs);
    jouer(acte.demande);
  }
  function avancer() {
    if (!guide.fait) return lancerActe();
    const et = sc.guide[guide.etape];
    if (guide.acte < et.actes.length - 1) { guide.acte++; return lancerActe(); }
    if (guide.etape === sc.guide.length - 1) return montrerFin();
    guide = { actif: true, etape: guide.etape + 1, acte: 0, fait: false };
    peindreGuide();
  }
  function recommencer() {
    deroule.annuler();
    Object.assign(etat, sc.depart);
    demande = null; rep = null; enCours = false;
    guide = { actif: true, etape: 0, acte: 0, fait: false };
    fil.innerHTML = `<p style="color:var(--acier7)">${esc(sc.contexte)}</p>`;
    fin.hidden = true; page.hidden = false;
    schema.etat('sortie', ''); schema.sortie('La réponse');
    peindreReglages(); peindreSchema(); lecteurVide(); peindreGuide();
    scrollTo(0, 0);
  }
  function librement() {
    const enPleineDemande = enCours;
    if (!fin.hidden) demande = sc.fin.demande; // depuis la fin, on repart de la demande comparée
    deroule.annuler();
    guide.actif = false; enCours = false;
    fin.hidden = true; page.hidden = false;
    if (enPleineDemande || demande) recalculer();
    else jouer(sc.fin.demande);
    peindreGuide();
  }

  // ---------- La fin ----------
  function montrerFin() {
    deroule.annuler(); enCours = false;
    const f = sc.fin, cote = (titre, e) => {
      const r = sc.demandes[f.demande].repondre(e), o = origines(r), q = r.questions.length;
      const bilan = `${q ? `${q} questions` : 'Aucune question'}, ${o.trous ? `${o.trous} blancs à compléter` : 'aucun blanc à compléter'}.`;
      return `<div><h2>${titre}</h2><p class="bilan">${bilan}</p>${htmlMail(r.mail, sc, false)}</div>`;
    };
    fin.innerHTML = `<h1>${esc(f.titre)}</h1><p>${esc(f.texte)}</p>
      <div class="face">${cote('Sans cerveau d’entreprise', f.avant)}${cote('Avec le cerveau d’entreprise', f.apres)}</div>
      <div class="fin__actions"><a class="btn" href="${LIENS.kit}">Récupérer le kit gratuit</a><a class="btn btn--clair" href="${LIENS.rdv}">Réserver 30 minutes</a>
      <button class="lien" data-g="libre">Essayer librement</button><button class="lien" data-g="debut">Recommencer</button></div>
      <p style="margin:32px 0 0;font-size:14px">Démonstration, réponses préparées, données fictives. ${esc(sc.marque.nom)} n’existe pas.</p>`;
    page.hidden = true; fin.hidden = false;
    scrollTo(0, 0);
  }

  // ---------- Les clics ----------
  hote.addEventListener('click', (ev) => {
    const c = (q) => ev.target.closest(q);
    if (ev.target === feuille || c('.fermer')) return feuille.close();
    if (c('[data-vite]')) return deroule.accelerer();
    const g = c('[data-g]')?.dataset.g;
    if (g) return { vite: deroule.accelerer, avance: avancer, passer: librement, libre: librement, debut: recommencer, fin: montrerFin }[g]();
    if (c('[data-demande]')) return jouer(c('[data-demande]').dataset.demande);
    if (c('[data-role]')) { etat.role = c('[data-role]').dataset.role; return recalculer(); }
    if (c('.inter')) { const id = c('.brique').dataset.id; etat[id] = !etat[id]; return recalculer(); }
    if (c('.brique__lire')) return lire(c('.brique').dataset.id, null, true);
    if (c('[data-src]')) return lire(c('[data-src]').dataset.src, c('[data-src]').dataset.l || null, true);
  });
  hote.addEventListener('keydown', (ev) => {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('span[data-src]')) { ev.preventDefault(); ev.target.click(); }
  });

  recommencer();
}

// Du scénario au HTML : fichiers de contexte, mails, réponses. Aucune donnée ne vient du visiteur.
export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Un segment est un texte simple, ou { t, src, l } (vient d'un fichier), { t, trou }, { t, invente }.
export const texteDe = (segs) => segs.map((s) => (typeof s === 'string' ? s : s.t)).join('');

export function htmlSegments(segs, sources, cliquable = true) {
  return segs.map((s) => {
    if (typeof s === 'string') return esc(s);
    if (s.trou) return `<span class="trou">${esc(s.t)}</span>`;
    if (s.invente) return `<span class="invente">${esc(s.t)}</span>`;
    const b = sources[s.src];
    if (!cliquable) return `<span class="seg" style="--teinte:var(--${b.teinte})">${esc(s.t)}</span>`;
    return `<span role="button" tabindex="0" class="seg" data-src="${s.src}" data-l="${s.l ?? ''}" title="Vient de : ${esc(b.nom)}" style="--teinte:var(--${b.teinte})">${esc(s.t)}</span>`;
  }).join('');
}

export function htmlFichier(b, { utiles = [], vise = null } = {}) {
  const lignes = b.fichier.lignes.map((l) => {
    const cls = [l.titre && 't', utiles.includes(l.id) && 'utile', vise && vise === l.id && 'vise'].filter(Boolean).join(' ');
    return `<p class="${cls}">${l.cle ? `<span class="cle">${esc(l.cle)} : </span>` : ''}${esc(l.t)}</p>`;
  }).join('');
  return `<div class="lecteur__tete" style="--teinte:var(--${b.teinte})"><h3>${esc(b.fichier.titre)}</h3>
    <span class="chemin">${esc(b.fichier.chemin)}</span>${b.fichier.droits ? `<span class="droits">${esc(b.fichier.droits)}</span>` : ''}</div>
    <div class="lecteur__corps" style="--teinte:var(--${b.teinte})">${lignes}</div>`;
}

export function htmlMail(m, sc, cliquable = true) {
  const seg = (s) => htmlSegments(s, sc.sources, cliquable);
  return `<div class="mail ${m.charte ? 'charte' : ''}" style="--marque:${sc.marque.couleur}">
    <div class="mail__marque">${sc.marque.logo}<span>${esc(sc.marque.nom)}</span></div>
    <div class="mail__tete"><span>À : ${seg(m.a)}</span><span>Objet : <b>${seg(m.objet)}</b></span></div>
    <div class="mail__corps">${m.corps.map((p) => `<p>${seg(p)}</p>`).join('')}
      <p class="signature">${seg(m.signature)}</p>
      ${m.pj ? `<span class="mail__pj">${seg(m.pj)}</span>` : ''}</div></div>`;
}

export function origines(rep) {
  const tous = rep.mail ? [rep.mail.a, rep.mail.objet, ...rep.mail.corps, rep.mail.signature, rep.mail.pj ?? []].flat() : [];
  const src = {};
  let trous = 0, inventes = 0;
  for (const s of tous) {
    if (s.trou) trous++;
    else if (s.invente) inventes++;
    else if (s.src) src[s.src] = (src[s.src] ?? 0) + 1;
  }
  return { src, trous, inventes };
}

// Les blocs de la réponse, dans l'ordre d'apparition.
export function blocsReponse(rep, sc) {
  const blocs = [`<p>${htmlSegments(rep.intro, sc.sources)}</p>`];
  if (rep.questions?.length) blocs.push(`<ol class="questions">${rep.questions.map((q) => `<li>${esc(q)}</li>`).join('')}</ol>`);
  if (rep.avantMail) blocs.push(`<p>${esc(rep.avantMail)}</p>`);
  if (rep.mail) {
    blocs.push(htmlMail(rep.mail, sc));
    const o = origines(rep);
    const items = Object.keys(o.src).map((id) => `<button data-src="${id}" style="--teinte:var(--${sc.sources[id].teinte})"><i></i>${esc(sc.sources[id].nom)}</button>`);
    if (o.trous) items.push(`<span><span class="trou">à compléter</span> × ${o.trous}</span>`);
    if (o.inventes) items.push('<span class="invente">inventé par l’IA</span>');
    if (rep.mail.charte) items.unshift(`<button data-src="charte" style="--teinte:var(--${sc.sources.charte.teinte})"><i></i>${esc(sc.sources.charte.nom)}</button>`);
    if (items.length) blocs.push(`<div class="origine"><span>D’où ça vient :</span>${items.join('')}</div>`);
  }
  if (rep.ecart) blocs.push(`<div class="ecart"><p>${esc(rep.ecart[0])}</p><p>${esc(rep.ecart[1])}</p></div>`);
  if (rep.notes?.length) blocs.push(`<div class="notes">${rep.notes.map((n) => `<p>${esc(n)}</p>`).join('')}</div>`);
  return blocs;
}

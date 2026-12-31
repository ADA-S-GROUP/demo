// Le schéma : les briques à gauche, les outils à droite, Claude au centre, le résultat en bas.
const NS = 'http://www.w3.org/2000/svg';
const el = (nom, attrs, parent, texte) => {
  const e = document.createElementNS(NS, nom);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (texte) e.textContent = texte;
  parent?.append(e);
  return e;
};

export function creerSchema(hote, { gauche, droite, sortie }) {
  const L = 480, H = 336, cx = 256, cy = 128, r = 40;
  const svg = el('svg', { viewBox: `0 0 ${L} ${H}`, class: 'schema', role: 'img', 'aria-label': 'Ce que Claude lit pour répondre' });
  const noeuds = {};
  const poser = (liste, cote) => {
    const pas = cote < 0 ? 48 : 56;
    const haut = cy - ((liste.length - 1) * pas) / 2;
    const x = cote < 0 ? 136 : 368;
    liste.forEach((b, i) => {
      const y = haut + i * pas;
      const g = el('g', { class: 'noeud', style: `--teinte:var(--${b.teinte})` }, svg);
      const coude = cx + cote * 72;
      el('path', { class: 'fil', d: `M${x},${y} H${coude} V${cy} H${cx + cote * r}` }, g);
      el('circle', { cx: x, cy: y, r: 7 }, g);
      el('text', { x: x + cote * 16, y: y + 5, 'text-anchor': cote < 0 ? 'end' : 'start' }, g, b.court ?? b.nom);
      noeuds[b.id] = g;
    });
  };
  poser(gauche, -1);
  poser(droite, 1);

  const bas = el('g', { class: 'noeud sortie' }, svg);
  el('path', { class: 'fil', d: `M${cx},${cy + r} V272` }, bas);
  el('rect', { x: cx - 88, y: 272, width: 176, height: 48 }, bas);
  const texte = el('text', { x: cx, y: 301 }, bas, sortie);
  noeuds.sortie = bas;

  const coeur = el('g', { class: 'coeur' }, svg);
  el('circle', { cx, cy, r }, coeur);
  el('text', { x: cx, y: cy + 5 }, coeur, 'Claude');
  hote.append(svg);

  return {
    // etat : '' (coupé), 'on' (branché), 'lit' (en cours de lecture), 'lu' (utilisé)
    etat(id, etat) { noeuds[id].setAttribute('class', `noeud ${id === 'sortie' ? 'sortie' : ''} ${etat}`); },
    sortie(t) { texte.textContent = t; },
  };
}

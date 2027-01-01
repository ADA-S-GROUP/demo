// Le scénario de la démo « Pilotage des stocks ». Tout est fictif.
// Aucun code d'affichage ici : les fichiers de contexte, les stocks, les règles et ce qu'on en déduit.

const NOM = 'Grandocre';
const s = (t, src, l) => ({ t, src, l });
const pal = (n) => `${n} palette${n > 1 ? 's' : ''}`;

// ---------- Les fichiers de contexte ----------

const briques = [
  {
    id: 'procedure', nom: 'Procédure de réappro', teinte: 'orange',
    phrase: 'Quoi regarder le matin, et quoi faire dans quel ordre.',
    fichier: {
      titre: 'Réapprovisionner un dépôt', chemin: 'cerveau/procedures/reapprovisionner-un-depot.md', droits: 'Lue par tous. Modifiée par la direction.',
      lignes: [
        { titre: true, t: 'Chaque matin' },
        { id: 'horizon', t: '1. Comparer le stock disponible aux ventes prévues, sur 5 jours ouvrés.' },
        { id: 'tri', t: '2. Classer par jour de rupture, puis par quantité qui manque.' },
        { titre: true, t: 'Que faire, dans cet ordre' },
        { id: 'attendre', t: '3. Une livraison arrive au plus tard le lendemain de la rupture : attendre, et prévenir le client.' },
        { id: 'direct', t: '4. Le client attend sa commande aujourd’hui : le livrer depuis un autre dépôt, si ce dépôt peut le livrer.' },
        { id: 'deplacer', t: '5. Sinon, déplacer depuis le dépôt qui a le plus de marge. Il garde toujours 2 jours de ventes.' },
        { id: 'commander', t: '6. Sinon, commander au fournisseur. Il livre en 2 jours.' },
        { titre: true, t: 'Qui décide' },
        { id: 'decide', t: 'L’outil propose. Le responsable appro décide.' },
      ],
    },
  },
  {
    id: 'regles', nom: 'Règles des dépôts', teinte: 'bleu',
    phrase: 'Ce que tout le monde sait sur place, mais pas l’ordinateur.',
    fichier: {
      titre: 'Les règles des dépôts', chemin: 'cerveau/regles-des-depots.md', droits: 'Lues par tous. Modifiées par la direction.',
      lignes: [
        { titre: true, t: 'Livrer' },
        { id: 'transfert', t: 'Un transfert demandé avant 11 h arrive le lendemain matin.' },
        { id: 'hayon', t: 'Le dépôt Sud ne livre pas Chantiers Bergamote : ils n’ont pas de quai, et aucun camion de Sud n’a de hayon.' },
        { titre: true, t: 'Compter' },
        { id: 'qualite', t: 'Le stock bloqué en contrôle qualité ne compte pas comme disponible.' },
      ],
    },
  },
  {
    id: 'charte', nom: 'Charte graphique', teinte: 'rose',
    phrase: 'Les couleurs et le logo de l’écran.',
    fichier: {
      titre: 'Charte graphique', chemin: 'cerveau/charte-graphique.md', droits: 'Lue par tous. Modifiée par la direction.',
      lignes: [
        { id: 'couleur', cle: 'Couleur', t: 'ocre brun, #8A4F12, dans le bandeau' },
        { id: 'logo', cle: 'Logo', t: 'en haut à gauche, en blanc sur l’ocre' },
        { id: 'non', cle: 'À éviter', t: 'la couleur dans les listes : elle gêne la lecture' },
      ],
    },
  },
];

// Les règles que le visiteur peut couper. Chacune est une ligne du fichier « Règles des dépôts ».
const regles = [
  { id: 'hayon', nom: 'Sud ne livre pas Chantiers Bergamote', phrase: 'Pas de quai chez eux, pas de hayon à Sud.' },
  { id: 'qualite', nom: 'Le stock bloqué ne compte pas', phrase: 'Il attend le contrôle qualité, on ne peut pas le vendre.' },
];

// ---------- Les stocks, en palettes ----------

// Le jour 0 est le mardi 17 novembre. On regarde 5 jours ouvrés, jusqu'au lundi 23.
const JOURS = ['aujourd’hui', 'demain', 'jeudi', 'vendredi', 'lundi', 'mardi 24', 'mercredi 25'];
const HORIZON = 5;
const depots = { nord: 'Nord', ouest: 'Ouest', sud: 'Sud' };

// Par dépôt : [stock, ventes prévues par jour].
const references = [
  { id: 'mate', nom: 'Peinture mate blanche 10 L', de: 'atelier', nord: [14, 2], ouest: [2, 2], sud: [30, 2] },
  { id: 'satin', nom: 'Peinture satinée blanche 10 L', de: 'atelier', nord: [16, 2], ouest: [9, 1], sud: [12, 2] },
  { id: 'pierre', nom: 'Peinture façade ton pierre 15 L', de: 'atelier', nord: [8, 1], ouest: [11, 2], sud: [9, 1] },
  { id: 'souscouche', nom: 'Sous-couche universelle 10 L', de: 'atelier', nord: [15, 2], ouest: [16, 1], sud: [9, 2] },
  { id: 'lasure', nom: 'Lasure chêne 5 L', de: 'atelier', nord: [7, 1], ouest: [6, 1], sud: [8, 1] },
  { id: 'lissage', nom: 'Enduit de lissage 25 kg', de: 'atelier', nord: [1, 3], ouest: [19, 3], sud: [17, 3] },
  { id: 'rebouchage', nom: 'Enduit de rebouchage 25 kg', de: 'atelier', nord: [13, 2], ouest: [12, 2], sud: [8, 1] },
  { id: 'facade', nom: 'Enduit de façade 25 kg', de: 'atelier', nord: [18, 3], ouest: [11, 2], sud: [16, 3] },
  { id: 'colle', nom: 'Colle à carrelage 25 kg', de: 'atelier', nord: [24, 2], ouest: [12, 2], sud: [17, 4] },
  { id: 'joint', nom: 'Joint de carrelage gris 5 kg', de: 'fournisseur', nord: [7, 1], ouest: [8, 1], sud: [11, 2] },
  { id: 'rouleaux', nom: 'Rouleaux de peintre 250 mm', de: 'fournisseur', nord: [12, 1], ouest: [5, 2], sud: [9, 1] },
  { id: 'baches', nom: 'Bâches de protection', de: 'fournisseur', nord: [6, 1], ouest: [7, 1], sud: [6, 1] },
  { id: 'ruban', nom: 'Ruban de masquage 50 m', de: 'fournisseur', nord: [9, 1], ouest: [6, 1], sud: [8, 1] },
  { id: 'toile', nom: 'Toile de verre 50 m²', de: 'fournisseur', nord: [7, 2], ouest: [9, 1], sud: [8, 1] },
  { id: 'bandes', nom: 'Bandes à joint 150 m', de: 'fournisseur', nord: [6, 1], ouest: [7, 1], sud: [5, 1] },
];

// Ce qui sort de l'ordinaire : ventes jour par jour, prochaine livraison, commandes des clients, et la cause.
const particularites = {
  'mate.ouest': {
    ventes: [8, 2, 2, 2, 2], livraison: { j: 3, q: 12 },
    cause: ['Commande non prévue', '8 palettes d’un coup, pour 2 vendues par jour d’habitude.'],
    commandes: [{ client: 'Chantiers Bergamote', q: 8, j: 0 }],
  },
  'lissage.nord': {
    ventes: [5, 3, 3, 3, 3], livraison: { j: 1, q: 20 },
    cause: ['Production en retard', 'Les 20 palettes prévues hier sortent de l’atelier demain.'],
    commandes: [{ client: 'Façades Cachalot', q: 5, j: 0 }],
  },
  'colle.sud': {
    ventes: [3, 4, 4, 3, 3], bloque: { q: 12, j: 3 },
    cause: ['Stock bloqué', '12 palettes sont là, mais en contrôle qualité jusqu’à vendredi.'],
    commandes: [{ client: 'Habitat Tire-Ligne', q: 4, j: 1 }, { client: 'Pinceau et Mortier', q: 3, j: 2 }],
  },
  'rouleaux.ouest': {
    ventes: [2, 2, 3, 2, 2], livraison: { j: 4, q: 10 },
    cause: ['Fournisseur en retard', 'La livraison d’aujourd’hui n’arrivera que lundi.'],
    commandes: [{ client: 'Rénovation Pamplemousse', q: 3, j: 2 }],
  },
  'toile.nord': {
    cause: ['Ventes au-dessus du prévu', '10 palettes la semaine dernière, pour 6 prévues.'],
    commandes: [{ client: 'Magasins Tournevire', q: 2, j: 3 }],
  },
  'souscouche.sud': {
    ventes: [2, 2, 3, 2, 3, 3], livraison: { j: 6, q: 16 },
    cause: ['Erreur d’inventaire', '9 palettes comptées hier, 17 dans l’ordinateur.'],
    commandes: [],
  },
};

// Ce que la règle « hayon » dit du terrain, qu'elle soit branchée ou non.
const horsDePortee = (depot, client) => depot === 'sud' && client === 'Chantiers Bergamote';

// ---------- Ce qu'on en déduit ----------

function stockDe(ref, depot, etat) {
  const [physique, parJour] = ref[depot];
  const p = particularites[`${ref.id}.${depot}`] ?? {};
  const bloque = etat.qualite ? p.bloque : null;
  const livraison = p.livraison ?? bloque ?? null; // un stock débloqué arrive comme une livraison
  const ventes = (j) => p.ventes?.[j] ?? parJour;
  const disponible = physique - (bloque?.q ?? 0);
  // Le stock en fin de journée. Négatif : il manque des palettes.
  const fin = (j) => {
    let n = disponible;
    for (let i = 0; i <= j; i++) n += (livraison?.j === i ? livraison.q : 0) - ventes(i);
    return n;
  };
  // Ce qu'un dépôt peut céder sans se mettre en rupture, en gardant 2 jours de ventes.
  const marge = Math.min(...Array.from({ length: HORIZON }, (_, j) => fin(j))) - 2 * parJour;
  return { disponible, livraison, fin, marge, cause: p.cause, commandes: p.commandes ?? [] };
}

const livre = (c, j) => `${c.client} est livré ${j > c.j ? 'avec un jour de retard : à prévenir ce matin' : 'à l’heure'}.`;

function proposer(r, etat) {
  const { ref, depot, jour, livraison, clients } = r;
  const autres = Object.keys(depots).filter((d) => d !== depot)
    .map((d) => ({ depot: d, marge: stockDe(ref, d, etat).marge })).sort((a, b) => b.marge - a.marge);
  const premier = clients[0];

  if (livraison && livraison.j <= jour + 1) {
    return {
      type: 'attendre',
      titre: [s(ref.de === 'atelier' ? 'Attendre l’atelier' : 'Attendre le fournisseur', 'procedure', 'attendre')],
      texte: [`${pal(livraison.q)} arrivent ${JOURS[livraison.j]}. ${premier ? livre(premier, livraison.j) : ''}`],
    };
  }

  if (premier?.j === 0) {
    const d = autres.find((x) => x.marge >= premier.q && !(etat.hayon && horsDePortee(x.depot, premier.client)));
    if (d) {
      return {
        type: 'direct', depuis: d.depot,
        titre: [s(`Livrer ${premier.client} directement depuis ${depots[d.depot]}`, 'procedure', 'direct')],
        texte: [`${pal(premier.q)}, aujourd’hui.`],
        impossible: horsDePortee(d.depot, premier.client) ? {
          regle: 'hayon',
          titre: 'Impossible sur le terrain.',
          texte: 'Le client n’a pas de quai et aucun camion de Sud n’a de hayon : on ne peut pas décharger. La règle est coupée, l’outil ne le sait plus.',
        } : null,
      };
    }
  }

  const d = autres[0];
  if (d.marge >= r.besoin) {
    const exclu = premier?.j === 0 && horsDePortee(d.depot, premier.client);
    return {
      type: 'deplacer', depuis: d.depot, q: r.besoin,
      titre: [s(`Déplacer ${pal(r.besoin)} ${d.depot === 'ouest' ? 'd’' : 'de '}${depots[d.depot]} vers ${depots[depot]}`, 'procedure', 'deplacer')],
      texte: [
        s('Arrivée demain matin', 'regles', 'transfert'),
        `, de quoi tenir jusqu’à ${JOURS[livraison?.j ?? HORIZON - 1]}. `,
        ...(premier ? [clients.length > 1 ? 'Les deux clients sont livrés à l’heure.' : livre(premier, 1)] : []),
        ...(exclu ? [' ', s(`${depots[d.depot]} ne peut pas livrer ce client directement.`, 'regles', 'hayon')] : []),
      ],
    };
  }

  return {
    type: 'commander',
    titre: [s('Commander au fournisseur ce matin', 'procedure', 'commander')],
    texte: [`Livraison ${JOURS[2]}${jour >= 2 ? ', avant la rupture' : ''}. ${premier ? livre(premier, 2) : ''}`],
  };
}

function calculer(etat) {
  const liste = [];
  for (const ref of references) for (const depot of Object.keys(depots)) {
    const st = stockDe(ref, depot, etat);
    const jour = Array.from({ length: HORIZON }, (_, j) => j).find((j) => st.fin(j) < 0);
    if (jour === undefined) continue;
    const livraison = st.livraison?.j > jour ? st.livraison : null;
    const r = {
      id: `${ref.id}.${depot}`, ref, depot, jour, livraison,
      disponible: st.disponible,
      manque: -st.fin(jour),
      besoin: -st.fin((livraison?.j ?? HORIZON) - 1), // tout ce qui manque avant la prochaine livraison
      cause: st.cause,
      clients: st.commandes.filter((c) => c.j >= jour && c.j < (livraison?.j ?? HORIZON)),
    };
    liste.push({ ...r, proposition: proposer(r, etat) });
  }
  return liste;
}

const TOUT = { hayon: true, qualite: true };

// La liste du matin. Une rupture que l'outil ne voit plus, parce qu'une règle est coupée, reste affichée comme disparue.
function ruptures(etat) {
  const vues = calculer(etat);
  const disparues = calculer(TOUT).filter((r) => !vues.some((v) => v.id === r.id)).map((r) => ({
    ...r,
    disparue: {
      regle: 'qualite',
      titre: 'Disparue de la liste.',
      texte: `La règle est coupée, l’outil compte ${r.disponible + particularites[r.id].bloque.q} palettes disponibles au lieu de ${r.disponible}. Personne n’est prévenu, et ${r.clients[0].client} ne sera pas livré ${JOURS[r.jour]}.`,
    },
  }));
  return [...vues, ...disparues].sort((a, b) => a.jour - b.jour || b.manque - a.manque);
}

// Les lignes de chaque fichier qui ont servi, pour les surligner quand on l'ouvre.
function lecture(etat) {
  const lues = {
    procedure: new Set(['horizon', 'tri', 'decide']),
    regles: new Set(regles.map((r) => r.id).filter((id) => etat[id])),
    charte: new Set(['couleur', 'logo', 'non']),
  };
  for (const { proposition: p } of calculer(etat)) for (const x of [...p.titre, ...p.texte]) if (x.src) lues[x.src].add(x.l);
  return Object.fromEntries(Object.entries(lues).map(([id, l]) => [id, [...l]]));
}

export const scenario = {
  titre: 'Pilotage des stocks',
  date: 'Mardi 17 novembre, 8 h',
  marque: {
    nom: NOM, couleur: '#8A4F12',
    logo: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 4H28V12H4Z" fill="#fff"/><path d="M8 12V28M14 12V22M20 12V26" fill="none" stroke="#fff" stroke-width="4"/></svg>',
  },
  vues: ['Ruptures du jour', 'Plan d’appro', 'Transferts entre dépôts'],
  jours: JOURS, depots, references,
  briques, regles,
  sources: Object.fromEntries(briques.map((b) => [b.id, b])),
  depart: TOUT,
  ruptures, lecture,
  panneau: {
    titre: 'Comment c’est fait',
    intro: 'L’outil lit trois fichiers, écrits une fois. Ce sont ceux d’un cerveau d’entreprise.',
    couper: 'Coupez une règle',
    coupes: 'L’outil ne la connaît plus. Regardez la liste.',
    reste: 'Ce qui reste le vrai travail',
    resteIntro: 'Cet écran est la partie visible. Avant de s’en servir tous les jours, il reste à décider :',
    travail: [
      ['Qui se connecte', 'Un compte par personne, pas un lien qui circule.'],
      ['Qui voit quoi', 'Un dépôt voit son stock, l’appro voit les trois.'],
      ['À quels outils on est branché', 'Le logiciel de gestion, l’atelier, les fournisseurs. Ici, les chiffres sont inventés.'],
      ['Quelles sécurités', 'Les droits, les sauvegardes, la trace de qui a décidé quoi.'],
    ],
    conclusion: 'C’est là qu’on intervient, avec votre équipe informatique. L’outil est fait pour vous, il est à vous, sans abonnement.',
    bouton: 'Réserver 30 minutes',
  },
};

// Le contexte : une brasserie fictive, ses sites, ses produits, ses métiers.
// Aucun code d'affichage ici. Aucun site, chiffre, marque ou outil ne vient d'une entreprise réelle.

// x et y : la position sur la carte (voir carte.js). cote : de quel côté du point s'écrit le nom.
const brasseries = [
  { id: 'rotterdam', nom: 'Rotterdam', x: 248, y: 71, cote: -1 },
  { id: 'bruges', nom: 'Bruges', x: 216, y: 98, cote: -1 },
  { id: 'strasbourg', nom: 'Strasbourg', x: 332, y: 199, cote: -1 },
];
const entrepots = [
  { id: 'amsterdam', nom: 'Amsterdam', x: 259, y: 54, cote: 1 },
  { id: 'bruxelles', nom: 'Bruxelles', x: 245, y: 112, cote: 1 },
  { id: 'paris', nom: 'Paris', x: 194, y: 188, cote: -1 },
  { id: 'lyon', nom: 'Lyon', x: 258, y: 306, cote: 1 },
  { id: 'bordeaux', nom: 'Bordeaux', x: 119, y: 341, cote: 1 },
];

const formats = [
  { id: 'p6', nom: 'Pack de 6' }, { id: 'p12', nom: 'Pack de 12' }, { id: 'ppd', nom: 'Présentoir' },
  { id: 'fut', nom: 'Fût' }, { id: 'caisse', nom: 'Caisse consignée' },
];
const bieres = [
  { nom: 'Blonde', robe: '#E9B949', en: ['p6', 'p12', 'ppd', 'fut', 'caisse'] },
  { nom: 'Brune', robe: '#5B3423', en: ['p6', 'fut', 'caisse'] },
  { nom: 'Ambrée', robe: '#B8642B', en: ['p6', 'p12', 'fut', 'caisse'] },
  { nom: 'Triple', robe: '#D99A3A', en: ['p6', 'fut', 'caisse'] },
  { nom: 'Zéro', robe: '#F2DC9B', en: ['p6', 'p12', 'ppd', 'fut', 'caisse'] },
  { nom: 'Édition football', robe: '#E9B949', en: ['p12', 'ppd'], limitee: true },
  { nom: 'Édition été', robe: '#E9B949', en: ['p12', 'ppd'], limitee: true },
];

// Les étapes du flux. « aussi » : le nom anglais, celui des offres d'emploi. « outil » et « vous » : qui fait quoi.
const etapes = {
  prevision: {
    nom: 'Prévision', metier: 'Prévisionniste', aussi: 'demand planning', question: 'Combien va-t-on vendre ?',
    fait: 'Partir des commandes passées, puis ajouter les promotions.',
    casse: 'Une promotion annoncée trop tard.',
    outil: 'Il calcule la base avec les commandes passées, et ajoute les promotions saisies par les commerciaux.',
    vous: 'Vous corrigez quand vous savez une chose que l’historique ignore.',
  },
  matieres: {
    nom: 'Matières', metier: 'Approvisionneur', aussi: 'material planning', question: 'A-t-on de quoi brasser et emballer ?',
    fait: 'Faire venir le malt, le houblon, la levure, les canettes et les cartons au bon moment. Les prix, eux, sont négociés par les achats.',
    casse: 'Il manque une seule chose, et la ligne s’arrête.',
    outil: 'Il compare chaque stock au plan de production, et prévient sous cinq jours d’avance.',
    vous: 'Vous relancez le fournisseur, ou vous changez l’ordre des bières avec la production.',
  },
  production: {
    nom: 'Production', metier: 'Ordonnanceur', aussi: 'scheduling', question: 'Quelle bière, sur quelle ligne, quel jour ?',
    fait: 'Remplir les lignes, avec le moins de changements de format possible.',
    casse: 'Une ligne sort moins que prévu, et la suite du flux ne le sait pas.',
    outil: 'Il compare chaque soir le plan et ce qui est sorti, et prévient la suite du flux.',
    vous: 'Vous décidez quelle bière passe avant les autres.',
  },
  deploiement: {
    nom: 'Déploiement', metier: 'Planificateur des stocks', aussi: 'inventory deployment', question: 'Quel stock envoyer, dans quel camion ?',
    fait: 'Répartir la bière entre les entrepôts, et construire les camions.',
    casse: 'Le stock existe, mais dans le mauvais entrepôt.',
    outil: 'Il construit les camions avec les règles du manuel.',
    vous: 'Vous regardez ceux qui sortent de l’ordinaire.',
  },
  transport: {
    nom: 'Transport', metier: 'Planificateur transport', aussi: 'transport planning', question: 'Qui roule, et avec quoi au retour ?',
    fait: 'Trouver un transporteur, des brasseries aux entrepôts puis des entrepôts aux clients. Remplir le retour : il est payé dans tous les cas.',
    casse: 'Un camion acheté au prix du jour, dans l’urgence.',
    outil: 'Il propose chaque trajet aux transporteurs sous contrat, dans l’ordre.',
    vous: 'Vous acceptez ou non un prix du jour.',
  },
  commande: {
    nom: 'Commande', metier: 'Service client', aussi: 'customer service', question: 'Que veut le client, et pour quand ?',
    fait: 'Recevoir les commandes des centrales d’achat, et les tenir au courant.',
    casse: 'La commande tombe avant que le stock soit arrivé.',
  },
  allocation: {
    nom: 'Allocation', metier: 'Responsable des stocks', aussi: 'ATP, available to promise', question: 'Ai-je le stock pour cette commande ?',
    fait: 'Réserver le stock. S’il manque, trouver une solution et donner une date au client.',
    casse: 'C’est ici que la rupture se voit. C’est rarement ici qu’elle commence.',
    outil: 'Il réserve le stock pour chaque commande, avec les règles du manuel.',
    vous: 'Vous tranchez quand le stock manque.',
  },
  chargement: {
    nom: 'Entrepôt', metier: 'Chef de quai', aussi: 'warehouse', question: 'Tout tient-il à quai aujourd’hui ?',
    fait: 'Préparer les palettes et charger les camions.',
    casse: 'Le camion est là, pas les palettes. Ou trop de camions arrivent le même jour.',
    outil: 'Il compte les camions de tout le monde au même endroit, et s’arrête à 30.',
    vous: 'Vous choisissez ceux qui passent au lendemain.',
  },
};

export const brasserie = {
  nom: 'Houblonval',
  logo: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 10H22V28H6Z" fill="#E9B949"/><path d="M22 14H28V24H22" fill="none" stroke="#fff" stroke-width="3"/><path d="M4 10V6H9V3H16V5H23V10Z" fill="#fff"/></svg>',
  pour: 'Pour ceux qui stockent à plusieurs endroits, et décident eux-mêmes de leurs envois.',
  titre: 'Chaque matin, il manque des palettes quelque part.',
  texte: 'L’équipe trouve toujours une solution, et le camion part. Mais ses outils ne se parlent pas, et il ne reste plus de temps pour chercher pourquoi. Alors, le lendemain, ça recommence.',
  chiffres: [
    { n: 600000, t: 'hectolitres vendus par mois' },
    { n: 5, t: 'entrepôts, qui livrent les centrales d’achat' },
    { n: 30, t: 'camions chargés par jour, dans chaque entrepôt' },
  ],
  // Ce que la démo montre, et ce qu'elle ne change pas.
  montre: {
    titre: 'Une équipe logistique, une fois qu’on a travaillé ensemble',
    texte: 'Houblonval faisait ses plans dans des fichiers Excel à macros, à côté de SAP. SAP est resté. Les fichiers ont été remplacés, un métier à la fois.',
    points: [
      ['Ce qui n’a pas bougé', 'SAP, le logiciel des entrepôts, celui du transport. Les mêmes métiers, les mêmes colonnes, le même fichier qui part dans SAP.'],
      ['Ce qui a été remplacé', 'Les fichiers Excel que personne n’osait toucher, et les copier-coller du matin.'],
      ['Ce que l’équipe y a gagné', 'Du temps pour chercher d’où viennent les problèmes, et pour mener les projets qui les règlent.'],
    ],
  },
  brasseries, entrepots, formats, bieres, etapes,
  risques: [
    { nom: 'La rupture', image: '#####ooo', t: 'Le client commande, le stock n’est pas là.' },
    { nom: 'L’obsolète', image: '#####xxx', t: 'Le stock est là, plus personne ne le commande. Après la finale, l’édition football se solde.' },
  ],
};

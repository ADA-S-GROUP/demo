// Le contexte de la démo logistique : une brasserie fictive, ses sites, ses produits, ses métiers.
// Aucun code d'affichage ici. Aucun site, chiffre, marque ou outil ne vient d'une entreprise réelle.

// ---------- Où ----------
// x et y : la position sur la carte (voir carte.js). cote : de quel côté du point s'écrit le nom.

const brasseries = [
  { id: 'amiens', nom: 'Amiens', pays: 'France', x: 193, y: 149, cote: -1, fait: 'Les canettes : packs et présentoirs' },
  { id: 'namur', nom: 'Namur', pays: 'Belgique', x: 259, y: 127, cote: 1, fait: 'La brune, l’ambrée et la triple, en caisses et en fûts' },
  { id: 'zwolle', nom: 'Zwolle', pays: 'Pays-Bas', x: 290, y: 49, cote: 1, fait: 'La blonde et la zéro, en caisses et en fûts' },
];

// camions : ce que l'entrepôt peut charger au maximum par jour.
const entrepots = [
  { id: 'utrecht', nom: 'Utrecht', pays: 'Pays-Bas', x: 265, y: 65, cote: -1, camions: 32 },
  { id: 'bruges', nom: 'Bruges', pays: 'Belgique', x: 216, y: 98, cote: -1, camions: 26 },
  { id: 'reims', nom: 'Reims', pays: 'France', x: 237, y: 173, cote: 1, camions: 30 },
  { id: 'rennes', nom: 'Rennes', pays: 'France', x: 90, y: 216, cote: 1, camions: 18 },
  { id: 'lyon', nom: 'Lyon', pays: 'France', x: 258, y: 306, cote: 1, camions: 24 },
];

// ---------- Quoi ----------

const formats = [
  { id: 'p6', nom: 'Pack de 6' },
  { id: 'p12', nom: 'Pack de 12' },
  { id: 'ppd', nom: 'Présentoir' },
  { id: 'fut', nom: 'Fût' },
  { id: 'caisse', nom: 'Caisse consignée' },
];
const bieres = [
  { nom: 'Blonde', en: ['p6', 'p12', 'ppd', 'fut', 'caisse'] },
  { nom: 'Brune', en: ['p6', 'fut', 'caisse'] },
  { nom: 'Ambrée', en: ['p6', 'p12', 'fut', 'caisse'] },
  { nom: 'Triple', en: ['p6', 'fut', 'caisse'] },
  { nom: 'Zéro', en: ['p6', 'p12', 'ppd', 'fut', 'caisse'] },
  { nom: 'Blonde, édition football', en: ['p12', 'ppd'], limitee: true },
  { nom: 'Blonde, édition été', en: ['p12', 'ppd'], limitee: true },
];

// ---------- Qui fait quoi ----------
// Les étapes du flux. « aussi » : le nom anglais, celui des grands groupes et des offres d'emploi.

const etapes = {
  prevision: {
    nom: 'Prévision', metier: 'Prévisionniste', aussi: 'demand planning',
    question: 'Combien va-t-on vendre ?',
    fait: 'Il part de l’historique des commandes, puis ajoute les promotions.',
    casse: 'Une promotion annoncée trop tard : tout le reste court derrière.',
  },
  matieres: {
    nom: 'Matières', metier: 'Approvisionneur', aussi: 'material planning',
    question: 'A-t-on de quoi brasser et emballer ?',
    fait: 'Il commande le malt, le houblon, les canettes, les bouteilles et les cartons. Il compte aussi sur les caisses vides que rendent les clients.',
    casse: 'Il manque une seule chose, et la ligne s’arrête.',
  },
  production: {
    nom: 'Production', metier: 'Ordonnanceur', aussi: 'scheduling',
    question: 'Quelle bière, sur quelle ligne, quel jour ?',
    fait: 'Il remplit les lignes, avec le moins de changements de format possible.',
    casse: 'Une ligne sort moins que prévu, et personne en aval ne le sait.',
  },
  deploiement: {
    nom: 'Déploiement', metier: 'Planificateur des stocks', aussi: 'inventory deployment',
    question: 'Quel stock envoyer dans quel entrepôt ?',
    fait: 'Il prévoit les camions des brasseries vers les entrepôts, deux jours à l’avance, sans dépasser ce que chaque entrepôt peut charger ou recevoir par jour.',
    casse: 'Le stock existe, mais dans le mauvais entrepôt. Ou il y reste trop longtemps, et il faut le solder.',
  },
  transport: {
    nom: 'Transport', metier: 'Planificateur transport et affréteur', aussi: 'transport planning',
    question: 'Qui roule, à quel prix, et avec quoi au retour ?',
    fait: 'Il intervient deux fois : des brasseries aux entrepôts, puis des entrepôts aux clients. Le retour est payé dans tous les cas, alors il le remplit.',
    casse: 'Un camion hors contrat, acheté aux enchères le jour même, plus cher que le tarif négocié.',
  },
  commande: {
    nom: 'Commande', metier: 'Service client', aussi: 'customer service',
    question: 'Que veut le client, et pour quand ?',
    fait: 'La centrale d’achat commande. Selon son adresse, sa commande va à un entrepôt précis.',
    casse: 'La commande tombe avant que le stock soit arrivé.',
  },
  allocation: {
    nom: 'Allocation', metier: 'Responsable des stocks', aussi: 'ATP, available to promise',
    question: 'Ai-je le stock pour cette commande ?',
    fait: 'Si oui, il le réserve. Si non, il cherche une solution et dit au client quand le produit revient.',
    casse: 'C’est ici que la rupture se voit. C’est rarement ici qu’elle commence.',
  },
  chargement: {
    nom: 'Chargement', metier: 'Entrepôt', aussi: 'warehouse, souvent un prestataire',
    question: 'Tout est-il sur le quai ?',
    fait: 'Il prépare les palettes et charge le camion du client.',
    casse: 'La rupture au chargement : le camion est là, pas les palettes.',
  },
};

// ---------- La rupture que l'on remonte ----------

const outils = {
  gestion: { nom: 'Le logiciel de gestion', teinte: 'bleu' },
  excel: { nom: 'Le fichier Excel du planificateur', teinte: 'vert' },
  transport: { nom: 'Le logiciel de transport', teinte: 'violet' },
  atelier: { nom: 'La base de la production', teinte: 'turquoise' },
  mail: { nom: 'Un mail du fournisseur', teinte: 'orange' },
};

const rupture = {
  bouton: 'Suivre une rupture',
  depart: 'Mardi 8 juin, 8 h. Il manque des palettes à Lyon.',
  pas: [
    { etape: 'allocation', outil: 'gestion', t: 'La Centrale Girouette attend 12 palettes de blonde, édition football. Lyon en a 3.' },
    { etape: 'deploiement', outil: 'excel', t: 'C’était prévu : 24 palettes devaient partir d’Amiens vers Lyon vendredi.' },
    { etape: 'transport', outil: 'transport', t: 'Le camion est parti avec une autre bière. Motif saisi : « stock indisponible ».' },
    { etape: 'production', outil: 'atelier', t: 'Jeudi, la ligne canettes d’Amiens a sorti 40 palettes, pour 90 prévues.' },
    { etape: 'matieres', outil: 'mail', t: 'La moitié des canettes « football » n’est pas arrivée. Le fournisseur avait prévenu le mercredi 2 juin.' },
  ],
  conclusion: 'L’information existait depuis six jours, dans une boîte mail.',
  avant: {
    titre: 'Aujourd’hui',
    t: 'Cinq endroits à ouvrir, quatre personnes à appeler. Faute de temps, on note « production en retard » et on passe à la rupture suivante. La cause reste.',
  },
  apres: {
    titre: 'Avec les outils reliés',
    t: 'Le mercredi 2 juin, l’alerte arrive au responsable des stocks. Il a six jours pour envoyer du stock à Lyon, décaler la promotion ou prévenir Girouette. Il décide.',
  },
  question: 'Et chez vous, d’où venait la dernière rupture ?',
};

export const brasserie = {
  nom: 'Houblonval', couleur: '#1F4D3A',
  logo: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 4H22V28H8Z" fill="#fff"/><path d="M22 10H28V22H22" fill="none" stroke="#fff" stroke-width="3"/></svg>',
  titre: 'Deux planificateurs, et toujours des ruptures.',
  texte: 'Houblonval brasse dans trois pays et livre les centrales d’achat depuis cinq entrepôts. Ses outils ne se parlent pas : l’équipe passe plus de temps à recopier des chiffres qu’à chercher pourquoi il manque des palettes.',
  brasseries, entrepots, formats, bieres, etapes, outils, rupture,
  risques: [
    { nom: 'La rupture', t: 'Le client commande, le stock n’est pas là.' },
    { nom: 'L’obsolète', t: 'Le stock est là, plus personne ne le commande. Après la finale, l’édition football se solde.' },
  ],
};

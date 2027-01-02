// Ce que voit le responsable supply chain de Houblonval : la semaine, les causes, les cas du jour, les projets.
// Données inventées. Aucun code d'affichage.

// ---------- Le taux de service ----------
// Commandes incomplètes ou en retard, sur 750 par semaine. Semaines 11 à 22.
export const PAR_SEMAINE = 750;
export const OBJECTIF = 98.5;
export const incompletes = [36, 35, 37, 36, 33, 31, 29, 28, 27, 26, 24, 22].map((n, i) => ({ semaine: 11 + i, n, taux: Math.round((1 - n / PAR_SEMAINE) * 1000) / 10 }));

// ---------- Ce qu'on note, et ce qu'on trouve ----------
// Les 99 commandes incomplètes des semaines 19 à 22. Une ligne par motif noté, une colonne par cause trouvée.
export const motifs = ['Production en retard', 'Stock au mauvais endroit', 'Prévision trop basse', 'Transport en retard'];
export const causes = ['Matière livrée en retard', 'Quais pleins', 'Promotion annoncée trop tard', 'Ligne ralentie ou en panne', 'Camion trouvé trop tard'];
export const passage = [[31, 0, 0, 15, 0], [0, 15, 6, 0, 0], [0, 0, 17, 0, 0], [0, 9, 0, 0, 6]];

// ---------- L'état du flux ce matin ----------
export const etatDuFlux = {
  prevision: { t: '1 promotion oubliée', alerte: true },
  matieres: { t: '1 livraison en retard', alerte: true },
  production: { t: '1 ligne sous le plan', alerte: true },
  deploiement: { t: 'Camions prêts' },
  transport: { t: '3 au prix du jour' },
  commande: { t: '150 aujourd’hui' },
  allocation: { t: '3 à décider', alerte: true },
  chargement: { t: 'Bordeaux plein', alerte: true },
};

// ---------- Les outils où se trouve l'information ----------
export const outils = {
  gestion: { nom: 'Le logiciel de gestion', teinte: 'bleu' },
  excel: { nom: 'Le fichier Excel du planificateur', teinte: 'vert' },
  transport: { nom: 'Le logiciel de transport', teinte: 'violet' },
  atelier: { nom: 'La base de la production', teinte: 'turquoise' },
  fournisseur: { nom: 'Un mail du fournisseur', teinte: 'orange' },
  prevision: { nom: 'Le fichier de prévision', teinte: 'turquoise' },
  commercial: { nom: 'Le compte rendu du commercial', teinte: 'rose' },
  quai: { nom: 'Le planning de l’entrepôt', teinte: 'orange' },
};

// ---------- Les trois cas du jour ----------
// options : la première est celle que l'outil conseille. Le responsable choisit.
export const cas = [
  {
    id: 'girouette', client: 'Centrale Girouette', entrepot: 'Lyon', produit: 'présentoirs, édition football', demande: 12, dispo: 3, manque: 9, pour: 'demain, 14 h',
    options: [
      { t: 'Les prendre à Paris', d: 'Paris en a 13 de trop. Un camion part ce soir pour Lyon, avec 10 places libres.', quand: 'Livrée demain, 14 h', prix: 'Aucun camion en plus' },
      { t: 'Envoyer le présentoir classique', d: 'Lyon en a 30. Mais la promotion du client annonce l’édition football.', quand: 'Livrée demain, 14 h', prix: 'Il faut l’accord du client' },
      { t: 'Attendre la production', d: 'Strasbourg en refait vendredi.', quand: 'Livrée mardi 15 juin', prix: 'La promotion aura commencé' },
    ],
    message: 'Bonjour, vos 12 palettes de présentoirs arrivent demain à 14 h, comme prévu. 3 partent de Lyon, 9 viennent de Paris cette nuit.',
    pas: [
      { etape: 'allocation', outil: 'gestion', t: 'Girouette attend 12 palettes de présentoirs football. Lyon en a 3.' },
      { etape: 'deploiement', outil: 'excel', t: 'C’était prévu : 24 palettes devaient partir de Strasbourg vers Lyon vendredi.' },
      { etape: 'transport', outil: 'transport', t: 'Le camion est parti avec une autre bière. Motif saisi : « stock indisponible ».' },
      { etape: 'production', outil: 'atelier', t: 'Jeudi, la ligne canettes de Strasbourg a sorti 400 palettes, pour 900 prévues.' },
      { etape: 'matieres', outil: 'fournisseur', t: 'La moitié des canettes « football » n’est pas arrivée. Le fournisseur avait prévenu le mercredi 2 juin.' },
    ],
    note: 'Production en retard', cause: 0, ou: 'L’information existait depuis six jours, dans une boîte mail.',
    constat: '31 commandes incomplètes sur 99 viennent d’une matière livrée en retard. Dans 24 cas, le fournisseur avait prévenu par mail.',
    pistes: [
      { id: 'alerte', t: 'Une alerte dès qu’un fournisseur annonce un retard', pour: 'Jusqu’à 24 commandes sauvées sur 99', contre: 'Les fournisseurs doivent écrire à une adresse commune' },
      { id: 'avance', t: 'Une semaine de canettes d’avance', pour: 'Couvre les retards courts', contre: 'Sur une édition limitée, ce qui reste se jette' },
      { id: 'second', t: 'Un deuxième fournisseur de canettes', pour: 'Règle le fond du problème', contre: 'Plusieurs mois, et c’est aux achats de négocier' },
    ],
  },
  {
    id: 'tirelire', client: 'Marchés Tirelire', entrepot: 'Paris', produit: 'zéro, pack de 12', demande: 20, dispo: 14, manque: 6, pour: 'ce soir, 18 h',
    options: [
      { t: 'Livrer 14 ce soir, 6 demain', d: 'Un camion de Strasbourg arrive cette nuit. Tirelire accepte d’être livré en deux fois.', quand: 'Complète demain matin', prix: 'Aucun camion en plus' },
      { t: 'Les prendre à Bruxelles', d: 'Bruxelles en a 9 de trop, mais aucun camion ne fait ce trajet aujourd’hui.', quand: 'Complète demain', prix: 'Un camion au prix du jour, pour 6 palettes' },
      { t: 'Compléter en packs de 6', d: 'Paris en a 24. Ce n’est pas le même code-barres.', quand: 'Livrée ce soir', prix: 'Le client doit refaire sa commande' },
    ],
    message: 'Bonjour, 14 de vos 20 palettes arrivent ce soir à 18 h. Les 6 autres arrivent demain matin, sans frais pour vous.',
    pas: [
      { etape: 'allocation', outil: 'gestion', t: 'Tirelire commande 20 palettes, deux fois plus que d’habitude. Paris en a 14.' },
      { etape: 'deploiement', outil: 'excel', t: 'Le stock envoyé à Paris suivait la prévision : 14 palettes pour ce client.' },
      { etape: 'prevision', outil: 'prevision', t: 'La prévision ne contenait aucune promotion pour Tirelire.' },
      { etape: 'commande', outil: 'commercial', t: 'Tirelire l’avait annoncée le lundi 24 mai, en rendez-vous.' },
    ],
    note: 'Prévision trop basse', cause: 2, ou: 'L’information existait depuis quinze jours, chez le commercial.',
    constat: '23 commandes incomplètes sur 99 viennent d’une promotion annoncée trop tard. Le commercial la connaissait, la prévision non.',
    pistes: [
      { id: 'promo', t: 'Le commercial saisit la promotion, la prévision se met à jour', pour: 'Jusqu’à 23 commandes sauvées sur 99', contre: 'Il faut que les commerciaux jouent le jeu' },
      { id: 'delai', t: 'Une date limite : quatre semaines avant', pour: 'Simple à écrire dans le manuel', contre: 'Certains clients préviendront toujours tard' },
      { id: 'marge', t: 'Plus de stock sur les bières en promotion', pour: 'Absorbe les surprises', contre: 'Ce qui ne part pas finit soldé' },
    ],
  },
  {
    id: 'pamplune', client: 'Centrale Pamplune', entrepot: 'Bordeaux', produit: 'triple, en fût', demande: 8, dispo: 0, manque: 8, pour: 'jeudi, 9 h',
    options: [
      { t: 'Avancer le camion de Bruges à demain', d: 'Il a 12 palettes de triple à bord. Une place à quai se libère à 16 h.', quand: 'Livrée jeudi, 9 h', prix: 'Un camion de blonde passe à vendredi' },
      { t: 'Les prendre à Paris', d: 'Paris en a 11, et en a besoin de 10 cette semaine.', quand: 'Livrée jeudi, 9 h', prix: 'Crée une rupture à Paris' },
      { t: 'Livrer le reste, les fûts plus tard', d: 'Le camion de Bruges est attendu jeudi après-midi.', quand: 'Fûts livrés vendredi', prix: 'Une deuxième livraison à payer' },
    ],
    message: 'Bonjour, vos 8 palettes de triple en fût arrivent jeudi à 9 h, avec le reste de votre commande.',
    pas: [
      { etape: 'allocation', outil: 'gestion', t: 'Pamplune attend 8 palettes de fûts de triple. Bordeaux n’en a aucune.' },
      { etape: 'deploiement', outil: 'excel', t: 'Elles existent : 12 palettes devaient arriver de Bruges lundi.' },
      { etape: 'transport', outil: 'transport', t: 'Le camion a été repoussé à jeudi. Motif saisi : « transport en retard ».' },
      { etape: 'chargement', outil: 'quai', t: 'Lundi, 34 camions étaient prévus à Bordeaux, pour 30 possibles.' },
    ],
    note: 'Transport en retard', cause: 1, ou: 'La limite de 30 était connue. Le total de 34, personne ne le voyait.',
    constat: '24 commandes incomplètes sur 99 viennent d’un quai plein. Un transporteur est noté en retard alors que son camion attendait une place.',
    pistes: [
      { id: 'quais', t: 'Un seul planning de quai, pour les brasseries et les entrepôts', pour: 'Jusqu’à 24 commandes sauvées sur 99', contre: 'Chaque entrepôt doit le tenir à jour' },
      { id: 'veille', t: 'Vérifier la limite de 30 deux jours avant', pour: 'La règle existe déjà dans le manuel', contre: 'Il faut connaître le total deux jours avant' },
      { id: 'samedi', t: 'Ouvrir le samedi en juin', pour: 'Plus de place en haute saison', contre: 'Un coût fixe, même les semaines calmes' },
    ],
  },
];

// ---------- Le manuel ----------
export const regles = [
  { id: 'region', etape: 'allocation', nom: 'Quel entrepôt livre', quand: 'Une centrale est à mi-chemin de deux entrepôts.', alors: 'La commande va au plus proche par la route.', pourquoi: 'Le trajet le plus court coûte moins cher, et laisse de la marge.', avant: 'Dans la tête du service client' },
  { id: 'edition', etape: 'allocation', nom: 'L’édition limitée d’abord', quand: 'Le client commande une blonde, et il reste de l’édition football.', alors: 'On envoie l’édition football, puis on revient à la blonde.', pourquoi: 'Le code-barres est le même pour le client. Après la finale, l’édition ne se vend plus.', avant: 'Dans un mail, connu de deux personnes' },
  { id: 'date', etape: 'allocation', nom: 'La date la plus courte d’abord', quand: 'L’entrepôt a deux dates différentes pour la même bière.', alors: 'On envoie la plus courte, si elle laisse 60 jours au client.', pourquoi: 'Une centrale refuse une date trop courte. Ce qui reste devient invendable.', avant: 'Vérifié à la main, commande par commande' },
  { id: 'arrivage', etape: 'allocation', nom: 'Compter le camion qui arrive', quand: 'Le stock manque, mais un camion arrive avant le départ.', alors: 'On compte ce camion comme du stock.', pourquoi: 'Sinon, on annonce une rupture qui n’existe pas.', avant: 'Un coup de fil à l’entrepôt' },
  { id: 'poids', etape: 'deploiement', nom: '24 tonnes, pas plus', quand: 'On remplit un camion de canettes.', alors: 'On s’arrête à 24 tonnes, même s’il reste de la place.', pourquoi: 'La loi limite le poids d’un camion. Trop lourd, il ne part pas.', avant: 'Dans une macro Excel que plus personne n’ose toucher' },
  { id: 'melange', etape: 'deploiement', nom: 'Mélanger pour remplir', quand: 'Il reste de la place dans un camion.', alors: 'On complète avec un produit plus léger, pour la même ville.', pourquoi: 'Un camion à moitié vide coûte autant qu’un camion plein.', avant: 'À l’œil, sur un tableur' },
  { id: 'quai', etape: 'chargement', nom: '30 camions par jour et par entrepôt', quand: 'Plus de 30 camions sont prévus le même jour.', alors: 'Les moins urgents passent au lendemain, et on prévient.', pourquoi: 'Un camion qui attend se paie, et retarde les suivants.', avant: 'Découvert le matin même' },
  { id: 'refus', etape: 'transport', nom: 'Le contrat avant le prix du jour', quand: 'Un transporteur refuse un trajet.', alors: 'On propose au suivant sous contrat. Le prix du jour, en dernier.', pourquoi: 'Le prix du jour se négocie dans l’urgence. Il coûte souvent plus cher.', avant: 'Un fichier par planificateur' },
];
export const regleProposee = { id: 'alerte', etape: 'matieres', nom: 'Un retard fournisseur prévient tout le monde', quand: 'Un fournisseur annonce un retard.', alors: 'L’ordonnanceur et le responsable des stocks sont prévenus le jour même.', pourquoi: '24 commandes sur 99 auraient pu être sauvées en quatre semaines.', avant: 'Dans une boîte mail' };

// ---------- Les projets ----------
// Trois temps par projet, en semaines : cadrer, mettre en place, mesurer. Aujourd'hui : semaine 23.
export const AUJOURDHUI = 23;
export const projets = [
  { nom: 'Les promotions saisies par les commerciaux', cause: 2, qui: 'Prévision', temps: [20, 22, 26, 30] },
  { nom: 'Un seul planning de quai pour Bordeaux', cause: 1, qui: 'Entrepôt', temps: [21, 23, 27, 31] },
  { nom: 'Changer de format plus vite à Strasbourg', cause: 3, qui: 'Production', temps: [24, 27, 31, 34] },
];
export const phases = ['Cadrer', 'Mettre en place', 'Mesurer'];

// Les actions finies : quatre semaines de mesure avant, quatre après. L'effet se calcule, il ne s'écrit pas.
export const actions = [
  { id: 'point', nom: 'Un point de 15 minutes chaque matin avec les entrepôts', depuis: 15, mesure: 'Commandes incomplètes par semaine', valeurs: [36, 35, 37, 36, 33, 31, 29, 28], suite: 'Gardé. Le point est dans le manuel.' },
  { id: 'retour', nom: 'Remplir les camions au retour avec les caisses vides', depuis: 13, mesure: 'Retours à vide, sur 100 camions', valeurs: [35, 36, 33, 36, 27, 23, 22, 20], suite: 'Gardé. Le retour est payé dans tous les cas.' },
  { id: 'edition', nom: 'Écrire la règle « l’édition limitée d’abord »', depuis: 17, mesure: 'Commandes reprises à la main par jour', valeurs: [21, 19, 22, 18, 7, 3, 2, 0], suite: 'Gardé. L’outil applique la règle.' },
  { id: 'futs', nom: 'Doubler le stock de sécurité des fûts', depuis: 14, mesure: 'Ruptures de fûts par semaine', valeurs: [5, 4, 5, 6, 5, 6, 4, 5], suite: 'Arrêté. Le stock montait, les ruptures restaient. La cause était ailleurs.' },
];
const moyenne = (l) => l.reduce((a, b) => a + b, 0) / l.length;
export function effet(a) {
  const avant = moyenne(a.valeurs.slice(0, 4)), apres = moyenne(a.valeurs.slice(4));
  return { avant, apres, ecart: Math.round(((apres - avant) / avant) * 100) };
}

// ---------- Les autres étapes, une image chacune ----------
export const vues = {
  prevision: {
    titre: 'Six semaines de ventes prévues, en milliers d’hectolitres', lecture: 'Semaine 24, la promotion de Tirelire vient d’être ajoutée.',
    semaines: [{ s: 23, base: 138, promo: 6 }, { s: 24, base: 140, promo: 24, neuf: true }, { s: 25, base: 144, promo: 18 }, { s: 26, base: 148, promo: 10 }, { s: 27, base: 150, promo: 22 }, { s: 28, base: 152, promo: 8 }],
  },
  matieres: {
    titre: 'Combien de jours on tient avec ce qu’on a', seuil: 5, lecture: 'Sous 5 jours, l’approvisionneur est prévenu.',
    stocks: [['Malt', 18], ['Houblon', 41], ['Levure', 9], ['Canettes blonde', 8], ['Canettes football', 2], ['Cartons', 12], ['Caisses vides rendues', 7]],
  },
  production: {
    titre: 'La semaine de la ligne canettes, à Strasbourg, en palettes', lecture: 'Le football passe de mercredi à vendredi : les canettes arrivent jeudi.',
    jours: [['Lun 7', 'Blonde', 900, 880], ['Mar 8', 'Zéro', 900, null], ['Mer 9', 'Ambrée', 900, null, 'avancée'], ['Jeu 10', 'Blonde', 900, null], ['Ven 11', 'Édition football', 900, null, 'décalée']],
  },
  chargement: { titre: 'Camions à charger aujourd’hui, pour 30 possibles', lecture: 'À Bordeaux, 3 camions passent à demain. Les clients sont prévenus.' },
  transport: { titre: '150 camions vers les clients aujourd’hui', lecture: '12 transporteurs ont refusé. 9 trajets ont trouvé un autre contrat, 3 sont payés au prix du jour.' },
};

// « Et chez vous ? » : les questions posées au fil de la démo, ce qu'on mesurerait d'abord, et le calcul avec les chiffres du visiteur.
// Rien n'est envoyé, rien n'est gardé : tout disparaît quand la page se ferme. Aucun prix, aucune promesse de gain. Aucun code d'affichage.

// poids : 2, un sujet à regarder ; 1, à vérifier ; 0, rien à faire. vue : là où la question apparaît dans la démo.
export const sujets = [
  {
    id: 'temps', vue: 'pilotage', question: 'Dans la semaine de votre équipe, combien de temps pour améliorer ?', reponses: [['Presque rien', 2], ['Quelques heures', 1], ['Un jour ou plus', 0]],
    titre: 'L’équipe fait tourner, elle n’améliore plus', mesure: 'Une semaine de travail de l’équipe, tâche par tâche : ce qui fait tourner la journée, ce qui l’améliore.', voir: ['Le temps de l’équipe', 'pilotage'],
  },
  {
    id: 'macro', vue: 'flux/deploiement', question: 'Un fichier Excel à macros tient vos envois. Qui sait encore le corriger ?', reponses: [['Plus personne', 2], ['Une seule personne', 1], ['L’équipe', 0]],
    titre: 'Un fichier Excel que personne n’ose toucher', mesure: 'Ce que le fichier prend, ce qu’il calcule, ce qu’il sort. Et ce qu’on refait à la main après lui.', voir: ['L’écran qui le remplace', 'flux/deploiement'],
  },
  {
    id: 'refait', vue: 'flux/allocation', question: 'Vos équipes refont à la main ce que le logiciel propose ?', reponses: [['Presque toujours', 2], ['Parfois', 1], ['Non', 0]],
    titre: 'Le logiciel ne connaît pas le terrain', mesure: 'Pendant deux semaines, la part des propositions gardées telles quelles. Et pour les autres, pourquoi.', voir: ['Les camions construits avec vos règles', 'flux/deploiement'],
  },
  {
    id: 'cause', vue: 'enquete', question: 'Votre dernière rupture : vous sauriez dire d’où elle venait ?', reponses: [['Non', 2], ['À peu près', 1], ['Oui, preuves à l’appui', 0]],
    titre: 'La cause des ruptures reste floue', mesure: 'Les ruptures du dernier mois, remontées une par une jusqu’à la cause.', voir: ['Remonter une rupture', 'enquete/girouette'],
  },
  {
    id: 'fournisseur', vue: 'flux/matieres', question: 'Un fournisseur livre en retard : vous l’apprenez comment ?', reponses: [['Quand le camion n’arrive pas', 2], ['Par un mail ou un appel', 1], ['L’outil prévient', 0]],
    titre: 'Les retards s’apprennent trop tard', mesure: 'Le temps entre le mail du fournisseur et le moment où la personne concernée le sait.', voir: ['Les matières', 'flux/matieres'],
  },
  {
    id: 'debord', vue: 'flux/chargement', question: 'En haute saison, vous louez de la place ailleurs ?', reponses: [['Tous les ans', 2], ['C’est arrivé', 1], ['Jamais', 0]],
    titre: 'L’entrepôt déborde en saison', mesure: 'Ce qui entre, ce qui sort et ce qui dort, entrepôt par entrepôt, sur la dernière saison.', voir: ['Qui en a trop, qui n’en a pas assez', 'flux/deploiement'],
  },
  {
    id: 'fin', vue: 'operation', question: 'Quand une référence en remplace une autre, il vous en reste sur les bras ?', reponses: [['À chaque fois', 2], ['Parfois', 1], ['Non', 0]],
    titre: 'Les fins de série laissent des restes', mesure: 'Les trois dernières fins de série : ce qui a été soldé, ce qui a été jeté, emballages compris.', voir: ['La bascule du football', 'operation'],
  },
  {
    id: 'tete', vue: 'manuel', question: 'La personne qui décide des envois part trois semaines. Quelqu’un peut la remplacer ?', reponses: [['Non', 2], ['Difficilement', 1], ['Oui', 0]],
    titre: 'Les règles sont dans une seule tête', mesure: 'Une matinée à côté de cette personne, pour écrire chaque règle qu’elle applique sans y penser.', voir: ['Le manuel', 'manuel'],
  },
  {
    id: 'outils', vue: 'donnees', question: 'Pour suivre une palette du début à la fin, vous ouvrez combien d’outils ?', reponses: [['Plus de trois', 2], ['Deux ou trois', 1], ['Un seul', 0]],
    titre: 'Les outils ne se parlent pas', mesure: 'La liste des outils, et ce que chacun est seul à savoir.', voir: ['La base de données', 'donnees'],
  },
];
// Les sujets retenus, les plus nets d'abord, dans l'ordre des questions.
export const retenus = (reponses) => sujets.map((s) => ({ ...s, poids: s.reponses[reponses[s.id]]?.[1] ?? 0 })).filter((s) => s.poids).sort((a, b) => b.poids - a.poids);

// Le calcul : uniquement les chiffres choisis par le visiteur, et une formule qu'on peut refaire de tête.
export const SEMAINES = 48, JOURS = 220, HEURES = 7;
export const calcul = {
  transferts: { t: 'Transferts d’urgence entre vos sites, par semaine', choix: [0, 2, 5, 10, 20], depart: 5 },
  camion: { t: 'Ce que coûte un transfert, chez vous', choix: [200, 400, 600, 800], depart: 400, unite: '€' },
  heures: { t: 'Temps passé chaque jour à refaire les plans, toute l’équipe', choix: [1, 2, 4, 8], depart: 2, unite: 'h' },
};
export const compte = ({ transferts, camion, heures }) => ({ euros: transferts * camion * SEMAINES, jours: Math.round((heures * JOURS) / HEURES) });

// Comment on travaille. Pas de durée ni de prix : ça se décide ensemble.
export const demarche = [
  { t: 'On se parle', d: 'Trente minutes. Vous nous montrez comment vous décidez d’un envoi, avec vos écrans.', avez: 'Un avis franc : il y a un sujet, ou il n’y en a pas.' },
  { t: 'On mesure', d: 'On s’assoit à côté de chaque métier. On note ce qu’il prend, ce qu’il sort, et pour qui.', avez: 'Ce que le problème coûte, d’où il vient, et ce que ça rapporte de le régler.' },
  { t: 'On choisit', d: 'Une règle d’organisation, un logiciel du marché ou un outil sur mesure. On ne vend pas de licence.', avez: 'Une décision, avec ses raisons. Vous pouvez vous arrêter là.' },
  { t: 'On met en place, et on tient', d: 'Un fichier remplacé à la fois, avec les gens qui s’en servent. Vos logiciels ne bougent pas.', avez: 'Une équipe qui a retrouvé du temps, et un point chaque semaine pour bien l’utiliser.' },
];
export const garde = [
  ['Vos logiciels', 'SAP reste en place, ou le vôtre. L’outil y lit ses données et y renvoie vos plans.'],
  ['Vos données', 'Une base SQL, chez vous. N’importe quel informaticien sait l’ouvrir.'],
  ['Vos règles', 'Un manuel écrit en français. L’outil le suit, un nouveau le lit.'],
  ['Votre outil', 'Le code est à vous, sans licence par utilisateur. L’IA se remplace, nous aussi.'],
];
export const pour = {
  oui: ['Vous stockez à plusieurs endroits, et vous décidez vous-même des envois.', 'Un fichier Excel à macros fait tenir la journée, avec une ou deux personnes derrière.', 'Vous voulez que votre équipe passe du temps à améliorer, pas seulement à faire tourner.'],
  non: ['Vous cherchez un logiciel à installer demain matin, sans rien changer au reste.', 'Personne chez vous n’a le temps d’expliquer comment le travail se fait vraiment.'],
};

// Ce que le visiteur emporte : un texte à coller dans un mail ou une invitation.
export function resume(reponses, chiffres, lien) {
  const l = retenus(reponses), c = compte(chiffres), n = (x) => x.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ');
  return [
    'Nos stocks : ce qu’on veut regarder', '',
    ...(l.length ? l.map((s, i) => `${i + 1}. ${s.titre}\n   À mesurer d’abord : ${s.mesure[0].toLowerCase()}${s.mesure.slice(1)}`) : ['Aucun sujet retenu pour l’instant.']), '',
    `Notre ordre de grandeur, avec nos chiffres : ${n(c.euros)} € de transferts d’urgence par an (${chiffres.transferts} par semaine, ${n(chiffres.camion)} € l’un, ${SEMAINES} semaines), et ${n(c.jours)} jours de travail passés à refaire les plans.`, '',
    `Pour en parler avec ADA’s Group : ${lien}`,
  ].join('\n');
}

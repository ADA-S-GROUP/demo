// Le temps de l'équipe : ce que chacun fait le matin, avant et maintenant, qui attend le plan de qui, et ce qu'il reste pour améliorer.
// Les durées sont inventées. Les heures et les parts en sortent : rien n'est écrit deux fois. Aucun code d'affichage.
const somme = (l) => l.reduce((a, b) => a + b, 0);

// attend : les plans dont ce métier a besoin pour commencer. reste : ce qui ne change pas dans sa journée (réunions, appels, terrain), en minutes.
// depuis : la semaine où son nouvel écran a remplacé son fichier. La prévision se fait le lundi, les autres plans chaque matin.
export const rythmes = {
  prevision: {
    debut: 480, lundi: true, attend: { avant: [], maintenant: [] }, reste: 270, depuis: 20,
    avant: [['Copier les ventes, entrepôt par entrepôt', 90], ['Réclamer les promotions aux commerciaux, par mail', 120], ['Corriger référence par référence', 210], ['Envoyer le fichier à tout le monde', 60]],
    maintenant: [['Regarder ce qui a bougé depuis lundi dernier', 50], ['Corriger ce que l’historique ignore', 30], ['Relire et publier', 10]],
  },
  matieres: {
    debut: 450, attend: { avant: [], maintenant: [] }, reste: 250, depuis: 19,
    avant: [['Copier les stocks de matières', 20], ['Lire les mails des fournisseurs', 45], ['Mettre le fichier à jour', 30], ['Relancer, matière par matière', 30]],
    maintenant: [['Lire les alertes', 10], ['Relancer les fournisseurs en retard', 30], ['Relire et publier', 10]],
  },
  production: {
    debut: 480, attend: { avant: [], maintenant: ['matieres'] }, reste: 310, depuis: 21,
    avant: [['Recopier ce qui est sorti cette nuit', 20], ['Refaire l’ordre des bières dans le fichier', 25], ['Envoyer le plan par mail', 15]],
    maintenant: [['Comparer le plan et ce qui est sorti', 10], ['Changer l’ordre, avec les matières connues', 20], ['Relire et publier', 10]],
  },
  allocation: {
    debut: 480, attend: { avant: [], maintenant: [] }, reste: 190, depuis: 17,
    avant: [['Sortir les commandes du logiciel de gestion', 15], ['Comparer au stock, commande par commande', 120], ['Appeler les entrepôts', 45], ['Écrire aux clients', 30]],
    maintenant: [['Trancher les commandes sans stock', 30], ['Relire les messages aux clients', 15], ['Relire et publier', 5]],
  },
  deploiement: {
    debut: 480, attend: { avant: ['production'], maintenant: ['production', 'allocation'] }, reste: 200, depuis: 13,
    avant: [['Copier le stock dans le fichier', 20], ['Actualiser les sept onglets', 15], ['Recoller le plan de production reçu par mail', 15], ['Corriger les lignes une à une', 90], ['Lancer la macro des camions', 10], ['Recompter les camions à l’œil', 20], ['Enregistrer en CSV, puis l’importer', 15]],
    maintenant: [['L’outil refait le calcul', 5], ['Regarder les envois qui sortent de l’ordinaire', 25], ['Corriger', 15], ['Relire et publier', 5]],
  },
  transport: {
    debut: 480, attend: { avant: ['deploiement'], maintenant: ['deploiement'] }, reste: 240, depuis: 15,
    avant: [['Recopier les envois dans le fichier des trajets', 30], ['Écrire aux transporteurs, un par un', 60], ['Relancer après chaque refus', 45], ['Noter les réponses', 15]],
    maintenant: [['L’outil propose les trajets sous contrat', 5], ['Traiter les refus', 30], ['Relire et publier', 5]],
  },
  chargement: {
    debut: 480, attend: { avant: ['transport'], maintenant: ['transport'] }, reste: 300, depuis: 18,
    avant: [['Recopier l’heure de chaque camion', 40], ['Appeler pour décaler ceux qui se gênent', 50]],
    maintenant: [['Répartir les heures de quai', 15], ['Relire et publier', 10]],
  },
};
export const MODES = ['avant', 'maintenant'];
export const duree = (id, mode) => somme(rythmes[id][mode].map(([, m]) => m));

// ---------- La journée ----------
export const DU_MATIN = ['matieres', 'production', 'allocation', 'deploiement', 'transport', 'chargement']; // dans l'ordre où les plans se font
export const LIMITE = 15 * 60; // après 15 h, les transporteurs sous contrat ne prennent plus rien pour le lendemain
export const OUVERTURE = 5 * 60, FERMETURE = 18 * 60;
// retard : de combien de minutes la production publie en retard. Chaque plan part quand ceux qu'il attend sont là.
export function horaires(mode, retard = 0) {
  const t = { prevision: { debut: rythmes.prevision.debut, fin: rythmes.prevision.debut + duree('prevision', mode), attend: [], lundi: true } };
  for (const id of DU_MATIN) {
    const r = rythmes[id], attend = r.attend[mode];
    const debut = Math.max(r.debut, ...attend.map((a) => t[a].fin));
    t[id] = { debut, fin: debut + duree(id, mode) + (id === 'production' ? retard : 0), attend };
  }
  return t;
}
export const dernier = (h) => Math.max(...DU_MATIN.map((id) => h[id].fin));
export const heure = (m) => `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`;

// Où en est un métier à une heure donnée : il attend un plan, il y travaille, ou c'est publié.
export function etatA(h, id, minute) {
  const x = h[id];
  if (x.lundi) return { etat: 'publie', t: `Publié lundi à ${heure(x.fin)}` };
  if (minute >= x.fin) return { etat: 'publie', t: `Publié à ${heure(x.fin)}` };
  if (minute >= x.debut) return { etat: 'travaille', t: `Publie à ${heure(x.fin)}` };
  const manque = x.attend.filter((a) => h[a].fin > minute);
  return manque.length ? { etat: 'attend', de: manque } : { etat: 'attend', de: [], t: `Commence à ${heure(x.debut)}` };
}

// ---------- Tenir la journée, ou l'améliorer ----------
export const JOURNEE = 420; // sept heures
// Ce qu'il reste à un métier pour améliorer, par jour, une fois le plan fait et le reste de la journée tenu.
export const pourAmeliorer = (id, mode) => JOURNEE - rythmes[id].reste - duree(id, mode) / (rythmes[id].lundi ? 5 : 1);
export const metiers = Object.keys(rythmes);
export const part = (mode, ids = metiers) => somme(ids.map((id) => pourAmeliorer(id, mode))) / (ids.length * JOURNEE);
// Semaine par semaine : chaque métier gagne du temps le jour où son fichier est remplacé, un métier à la fois.
export const semaines = Array.from({ length: 12 }, (_, k) => 11 + k).map((s) => {
  const ameliorer = somme(metiers.map((id) => pourAmeliorer(id, s >= rythmes[id].depuis ? 'maintenant' : 'avant'))) / (metiers.length * JOURNEE);
  return { s, ameliorer, tenir: 1 - ameliorer, nouveaux: metiers.filter((id) => rythmes[id].depuis === s) };
});
export const heuresParSemaine = (id, mode) => (pourAmeliorer(id, mode) * 5) / 60;

// Qui, dans l'équipe, travaille sur quel projet, en heures par semaine. Dans le même ordre que les projets de pilotage.js.
export const surProjet = [[['prevision', 6], ['allocation', 4]], [['chargement', 6], ['transport', 7]], [['production', 4], ['matieres', 3]]];

// Ce que les camions annoncés lundi sont devenus ce matin : l'écart entre les deux, par brasserie. Le nombre du jour vient du plan d'envois.
export const annonce = { strasbourg: 0, bruges: -4, rotterdam: 2 };

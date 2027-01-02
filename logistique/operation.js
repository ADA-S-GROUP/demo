// L'édition football : une opération, avec un début et une fin. Une bière de base, son édition limitée, et deux bascules.
// 1. vider la classique, 2. passer au football à date fixe, 3. vider le football, palettes et emballages, 4. revenir à la classique.
// Tout se compte en palettes, pour la France : la blonde en pack de 12 et en présentoir. Les canettes vides aussi : « de quoi remplir N palettes ».
// Données inventées, calculées ici, semaine par semaine. Aucun code d'affichage.
import { demande, entrepots, speciales, stockDuMatin } from './journee.js';
import { FINALE, lundi, saison, suivi, HORIZON } from './suivi.js';

const france = entrepots.filter((e) => !e.consigne).map((e) => e.id), matin = stockDuMatin();
const somme = (l) => l.reduce((a, b) => a + b, 0);
const parJour = somme(france.map((e) => demande(e, 'blonde12', speciales.map((s) => s.cas)) + suivi(e, 'footppd').base));
// Ce matin, dans les trois entrepôts français.
export const cematin = {
  football: somme(france.map((e) => matin[e].foot12 + suivi(e, 'footppd').jours[HORIZON].stock)),
  classique: somme(france.map((e) => matin[e].blonde12)),
};

export const semaines = Array.from({ length: 18 }, (_, k) => 13 + k); // de la semaine 13 à la semaine 30
export const AUJOURDHUI = 23, LANCEMENT = 17, LIGNE = 900, CADENCE = 2250; // 900 palettes par jour, deux jours et demi par semaine pour cette bière
const CIBLE = 2400; // ce qu'on garde de classique en temps normal, une bonne semaine de ventes
export const LIMITE = 3; // vendredi 11 juin : après, le fournisseur de canettes ne change plus sa dernière commande
export const DERNIERE_LIVRAISON = 13; // lundi 21 juin
export const finale = lundi(FINALE + 1) - 1; // dimanche 18 juillet
// Ce qui se vend par semaine, édition ou classique : le client commande le même code-barres.
const ventes = (s) => Math.round((parJour * 5 * saison(s)) / saison(23));

// ---------- Ce qui est fait ----------
const fait = { // palettes sorties de la ligne
  football: { 15: 1350, 16: 1350, 17: 1800, 18: 1800, 19: 1800, 20: 900, 21: 900, 22: 400 }, // 400 sur 900 le jeudi 3 juin : les canettes manquaient
  classique: { 13: 1530, 14: 1500, 15: 900, 16: 850 },
};
const canettesRecues = { 14: 5400, 18: 4500, 22: 400 };
export const retard = { attendue: -5, recue: 2, palettes: 6300 }; // promise le jeudi 3 juin, elle arrive le jeudi 10
// Le lundi du lancement, ce qui restait de classique, entrepôt par entrepôt.
const partage = { paris: 0.04, lyon: 0.84, bordeaux: 0.12 };

// ---------- Ce qui reste à décider ----------
export const COMMANDE = 4500; // la dernière commande de canettes, pour le 21 juin
export const arrets = [24, 25, 26, 27];
export const commandes = [{ id: 1, nom: 'La garder entière', part: 1 }, { id: 2, nom: 'La réduire de moitié', part: 0.5 }, { id: 3, nom: 'L’annuler', part: 0 }];
export const conseil = { arret: 27, commande: 2 };
export const depart = { arret: 25, commande: 1 }; // ce que l'équipe avait prévu : arrêter quand le stock suffit, sans regarder les emballages

// arret : la dernière semaine où la ligne fait du football. La ligne repasse à la classique plus tôt si la dernière canette est utilisée.
export function operation({ arret, commande } = conseil) {
  const prise = COMMANDE * commandes.find((c) => c.id === commande).part, pts = [];
  let football = 0, classique = 2400, canettes = 0, retour = null;
  for (const s of semaines) {
    if (s === AUJOURDHUI) ({ football, classique } = cematin);
    const jours = s === 22 ? 6 : s === 23 ? 4 : 5; // le point de la semaine 23 est pris ce mardi matin
    const d = Math.round((ventes(s) * jours) / 5), recu = s < 23 ? canettesRecues[s] ?? 0 : s === 23 ? retard.palettes : s === 25 ? prise : 0;
    const voulu = s < 23 ? fait.football[s] ?? 0 : s === 23 ? LIGNE : s <= arret ? CADENCE : 0;
    const sortiF = Math.min(voulu, canettes + recu), ouvert = s >= LANCEMENT && s <= FINALE;
    // Le football part d'abord. La classique complète, jamais l'inverse.
    const venduF = ouvert ? Math.min(d, s === 22 ? football + sortiF - cematin.football : football) : 0, venduC = d - venduF;
    let sortiC;
    if (s < 22) sortiC = fait.classique[s] ?? 0;
    else if (s === 22) sortiC = cematin.classique - classique + venduC; // l'urgence : la classique prend la place des canettes absentes
    else if (s === 23) sortiC = LIGNE; // jeudi 10 juin
    else if (sortiF < CADENCE) { retour ??= { s, part: sortiF / CADENCE }; sortiC = Math.max(0, Math.min(CADENCE - sortiF, CIBLE - classique + venduC)); } else sortiC = 0;
    pts.push({ s, football, classique, canettes, sortiF, sortiC, venduF, venduC, recu, demande: d, manque: Math.max(0, venduC - classique) });
    canettes += recu - sortiF; football += sortiF - venduF; classique = Math.max(0, classique - venduC) + sortiC;
  }
  const apres = pts.find((p) => p.s === FINALE + 1), vide = pts.find((p) => p.s > AUJOURDHUI + 1 && p.s <= FINALE && p.venduF < p.demande * 0.9);
  // Le premier jour sans assez de football en rayon : la part de la semaine couverte, en jours ouvrés.
  const fin = vide ? lundi(vide.s) + Math.floor((vide.venduF / vide.demande) * 5) : null;
  const produit = somme(pts.filter((p) => p.s >= AUJOURDHUI).map((p) => p.sortiF));
  return {
    arret, commande, prise, pts, retour: { ...retour, jour: lundi(retour.s) + Math.round(retour.part * 2.5) },
    solder: apres.football, canettes: apres.canettes, perdu: apres.football + apres.canettes, fin, jusquaLaFinale: !vide, produit,
  };
}

// Les emballages n'ont pas tous la même fin. Cartons et présentoirs sont déjà tous livrés.
const PRESENTOIRS = somme(france.map((e) => suivi(e, 'footppd').base)) / parJour;
export function emballages(o) {
  const presentoirs = Math.round(o.produit * PRESENTOIRS), packs = o.produit - presentoirs;
  return [['Canettes', retard.palettes + o.prise, o.produit], ['Cartons des packs', 9600, packs], ['Présentoirs', 480, presentoirs]]
    .map(([nom, dispo, utile]) => ({ nom, dispo, utile, reste: dispo - utile }));
}

// La première bascule, le lundi 26 avril : ce qui restait, et combien de jours il aurait fallu attendre.
const lancement = operation().pts.find((p) => p.s === LANCEMENT);
export const bascule = {
  reste: lancement.classique,
  parEntrepot: entrepots.filter((e) => !e.consigne).map((e) => { const n = Math.round(lancement.classique * partage[e.id]); return { nom: e.nom, palettes: n, jours: n / ((demande(e.id, 'blonde12') * saison(LANCEMENT)) / saison(23)) }; }),
};

// Les quatre temps de l'opération : le nom, quand, quoi faire, et où on en est.
export const temps = [
  ['Vider la classique', 'Semaines 14 à 16', 'On en produit moins, et on envoie d’abord ce qu’il y a en trop.', 'fait'],
  ['Passer au football', 'Lundi 26 avril', `À date fixe, même s’il reste du stock. Lyon en avait encore pour ${Math.round(bascule.parEntrepot.find((e) => e.nom === 'Lyon').jours)} jours : attendre, c’était priver Paris de l’édition.`, 'fait'],
  ['Vider le football', 'Jusqu’à la finale', 'Les palettes et les emballages, ensemble. C’est là que ça se joue.', 'ici'],
  ['Revenir à la classique', 'À décider', 'Le jour où la dernière canette est utilisée. Ni avant, ni après.', ''],
];

// Ce que la fin demande à chacun, avec les dates du choix en cours. Jours comptés à partir du mardi 8 juin.
export function taches(o) {
  const c = commandes.find((x) => x.id === o.commande);
  return [
    { etape: 'matieres', quand: LIMITE, t: c.part === 1 ? 'Confirmer la dernière commande de canettes' : c.part ? 'Réduire la dernière commande de canettes de moitié' : 'Annuler la dernière commande de canettes' },
    { etape: 'production', quand: o.retour.jour, t: 'Remettre la ligne sur la classique, le jour où la dernière canette est utilisée' },
    { etape: 'deploiement', quand: o.fin ?? lundi(FINALE), t: 'Envoyer les dernières palettes là où l’édition se vend encore' },
    { etape: 'commande', quand: lundi(25), t: 'Donner la date de fin aux centrales d’achat' },
  ].sort((a, b) => a.quand - b.quand);
}

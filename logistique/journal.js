// Le journal d'actions, commun aux huit sites : une cause trouvée quelque part, ce qu'on essaie, et ce que les autres en disent.
// Inventé, et cohérent avec les causes, les projets et les effets mesurés de pilotage.js. Aucun code d'affichage.
import { actions, causes, effet } from './pilotage.js';
import { brasserie } from './brasserie.js';

export const pays = { france: 'France', belgique: 'Belgique', paysbas: 'Pays-Bas' };
export const paysDe = { rotterdam: 'paysbas', amsterdam: 'paysbas', bruges: 'belgique', bruxelles: 'belgique', strasbourg: 'france', paris: 'france', lyon: 'france', bordeaux: 'france' };
export const siteDe = Object.fromEntries([...brasserie.brasseries, ...brasserie.entrepots].map((s) => [s.id, s.nom]));
export const etats = { cours: 'En cours', faire: 'À faire', fait: 'Terminé' };
const mesure = (id) => { const a = actions.find((x) => x.id === id), e = effet(a); return `${a.mesure} : ${e.ecart < 0 ? `−${-e.ecart} %` : 'aucun effet'}. ${a.suite}`; };

// de : le site qui a ouvert l'action. avec : ceux qui y travaillent. cause : sa place dans la liste des causes. essayer : un site où elle servirait aussi.
export const journal = [
  {
    id: 'matin', t: 'Un point de 15 minutes chaque matin avec les entrepôts', de: 'bruxelles', avec: ['paris', 'lyon'], cause: 4, qui: 'Responsable des stocks', etat: 'fait', pour: 'Semaine 15', resultat: mesure('point'), essayer: 'bordeaux',
    mots: [['bruxelles', 'On a commencé à trois. On se dit ce qui part, ce qui ne partira pas.'], ['lyon', 'Repris en semaine 16. Dix minutes suffisent.']],
  },
  {
    id: 'limite', t: 'Envoyer le total des camions de lundi dès le vendredi', de: 'bordeaux', avec: ['bruges', 'strasbourg'], cause: 1, qui: 'Chef de quai', etat: 'cours', pour: 'Vendredi 11 juin',
    mots: [['bordeaux', 'Lundi, 34 camions pour 30 places. Chaque brasserie connaissait son nombre, personne le total.'], ['bruges', 'Notre plan est prêt le vendredi à 16 h. On peut vous l’envoyer.'], ['strasbourg', 'Nous aussi, mais après 17 h. Ça va ?']],
  },
  {
    id: 'format', t: 'Préparer les pièces du format suivant avant d’arrêter la ligne', de: 'bruges', avec: ['strasbourg'], cause: 3, qui: 'Ordonnanceur', etat: 'cours', pour: 'Semaine 27', essayer: 'rotterdam',
    mots: [['bruges', 'Chez nous, les pièces attendent au pied de la ligne. C’est ce qui fait gagner le plus.'], ['strasbourg', 'On vient filmer un changement jeudi. Gardez-nous une place.']],
  },
  {
    id: 'promo', t: 'Saisir la promotion le jour où elle est vendue', de: 'paris', avec: ['amsterdam'], cause: 2, qui: 'Prévisionniste', etat: 'cours', pour: 'Semaine 26', essayer: 'bruxelles',
    mots: [['paris', 'Tirelire a été ajoutée hier, pour la semaine prochaine. C’est trop court pour la production.'], ['amsterdam', 'Ici, le commercial remplit trois cases avec le client au téléphone. On vous montre ?']],
  },
  {
    id: 'vides', t: 'Une tournée commune pour les caisses vides', de: 'rotterdam', avec: ['amsterdam', 'bruxelles'], cause: null, qui: 'Planificateur transport', etat: 'fait', pour: 'Semaine 13', resultat: mesure('retour'), essayer: 'bruges',
    mots: [['rotterdam', 'Le camion repasse devant Bruxelles de toute façon.'], ['bruxelles', 'Nos caisses partent le mardi et le jeudi. La cour est vide, on respire.']],
  },
  {
    id: 'alerte', t: 'Prévenir la suite quand un fournisseur annonce un retard', de: 'strasbourg', avec: ['lyon', 'paris', 'bordeaux'], cause: 0, qui: 'Approvisionneur', etat: 'faire', pour: 'Vendredi 11 juin, au comité',
    mots: [['lyon', 'On a appris le retard des canettes le jour où il manquait des palettes.'], ['strasbourg', 'Le mail était arrivé. Il n’y avait pas de règle pour le transmettre. Elle est écrite, il faut la valider.']],
  },
  {
    id: 'futs', t: 'Doubler le stock de sécurité des fûts', de: 'bordeaux', avec: ['bruges'], cause: null, qui: 'Responsable des stocks', etat: 'fait', pour: 'Semaine 14', resultat: mesure('futs'),
    mots: [['bordeaux', 'Ça n’a rien changé. On le note, pour que personne ne recommence.']],
  },
];
export const causeDe = (a) => (a.cause === null ? null : causes[a.cause]);
// Les actions reprises ailleurs par le visiteur : une ligne de plus, à faire.
export const reprises = (etat = {}) => (etat.reprises ?? []).map((id) => { const a = journal.find((x) => x.id === id); return { ...a, id: `${id}-ici`, de: a.essayer, avec: [a.de], etat: 'faire', pour: 'À fixer avec le site', resultat: null, essayer: null, vous: true, mots: [[a.de, 'On vous raconte comment on a fait, quand vous voulez.']] }; });
export const toutLeJournal = (etat) => [...reprises(etat), ...journal];
export const sitesDe = (a) => [a.de, ...a.avec];
export const surPays = (a, p) => p === 'tous' || sitesDe(a).some((s) => paysDe[s] === p);

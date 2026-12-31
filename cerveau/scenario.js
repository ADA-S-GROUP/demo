// Le scénario de la démo « Cerveau d'entreprise ». Tout est fictif.
// Aucun code d'affichage ici : seulement les fichiers de contexte, les demandes, les réponses et le guide.

const NOM = 'Comète Cola';
const s = (t, src, l) => ({ t, src, l });
const trou = (t) => ({ t: `[${t}]`, trou: true });
const invente = (t) => ({ t, invente: true });

const briques = [
  {
    id: 'entreprise', nom: 'L’entreprise', teinte: 'bleu',
    phrase: 'Ce qu’on fait, pour qui, comment on décide.',
    fichier: {
      titre: 'L’entreprise', chemin: 'cerveau/entreprise.md', droits: 'Lu par tous. Modifié par la direction.',
      lignes: [
        { titre: true, t: 'Ce qu’on fait' },
        { id: 'metier', t: `${NOM} fabrique des colas et les vend aux cafés, aux buvettes et aux hôtels, avec les vitrines réfrigérées qui vont avec.` },
        { id: 'delai', t: 'Nous livrons et installons en trois semaines, partout en France.' },
        { titre: true, t: 'Comment on décide' },
        { id: 'remise', t: 'Pas de remise pour faire signer plus vite. On ajuste les quantités, jamais le prix.' },
        { id: 'litige', t: 'Un client mécontent est rappelé le jour même.' },
        { titre: true, t: 'Qui fait quoi' },
        { id: 'direction', t: 'Camille Roy, direction.' },
        { id: 'manager', t: 'Sacha Benali, responsable des ventes.' },
        { id: 'stagiaire', t: 'Lina Morel, stagiaire aux ventes, arrivée lundi.' },
      ],
    },
  },
  {
    id: 'verbatim', nom: 'Verbatim', teinte: 'violet',
    phrase: 'Notre façon de parler.',
    fichier: {
      titre: 'Verbatim', chemin: 'cerveau/verbatim.md', droits: 'Lu par tous. Modifié par la direction.',
      lignes: [
        { titre: true, t: 'On écrit comme ça' },
        { id: 'court', t: 'Des phrases courtes. Une idée par phrase.' },
        { id: 'concret', t: 'On nomme les choses : « vos vitrines », pas « notre solution ».' },
        { id: 'fin', t: 'On finit simplement : « Bonne journée, ».' },
        { titre: true, t: 'On n’écrit jamais' },
        { id: 'jamais', t: '« Je me permets de revenir vers vous. »' },
        { id: 'jamais2', t: '« Je reste à votre entière disposition. »' },
      ],
    },
  },
  {
    id: 'charte', nom: 'Charte graphique', court: 'Charte', teinte: 'rose',
    phrase: 'Nos couleurs, notre logo.',
    fichier: {
      titre: 'Charte graphique', chemin: 'cerveau/charte-graphique.md', droits: 'Lue par tous. Modifiée par la direction.',
      lignes: [
        { id: 'couleur', cle: 'Couleur', t: 'rouge comète, #C2252B' },
        { id: 'logo', cle: 'Logo', t: 'en haut à gauche, en blanc sur le rouge' },
        { id: 'signature', cle: 'Signature', t: 'nom, fonction, filet rouge à gauche' },
        { id: 'non', cle: 'À éviter', t: 'les dégradés et les images de stock' },
      ],
    },
  },
  {
    id: 'procedure', nom: 'Procédure', teinte: 'orange',
    phrase: 'Comment on relance un devis chez nous.',
    fichier: {
      titre: 'Relancer un devis', chemin: 'cerveau/procedures/relancer-un-devis.md', droits: 'Lue par tous. Modifiée par la direction.',
      lignes: [
        { titre: true, t: 'Quand' },
        { id: 'quand', t: '1. Relancer 7 jours après l’envoi, si le client n’a pas décidé. Pas avant.' },
        { titre: true, t: 'Avant d’écrire' },
        { id: 'crm', t: '2. Prendre le montant et la date dans le CRM.' },
        { id: 'fil', t: '3. Relire le dernier échange. S’il reste une question du client, y répondre d’abord, dans le même fil.' },
        { titre: true, t: 'Le mail' },
        { id: 'validite', t: '4. Rappeler la fin de validité : 30 jours après l’envoi.' },
        { id: 'question', t: '5. Poser une seule question : ce qui manque au client pour décider.' },
        { id: 'creneaux', t: '6. Proposer deux créneaux d’appel.' },
        { id: 'pj', t: '7. Joindre le devis.' },
        { titre: true, t: 'Après' },
        { id: 'relire', t: '8. Une personne relit et envoie. Jamais d’envoi automatique.' },
        { id: 'noter', t: '9. Noter la relance dans le CRM.' },
        { titre: true, t: 'Qui peut la changer' },
        { id: 'droits', t: 'La direction seulement. Un manager peut proposer un changement.' },
      ],
    },
  },
  {
    id: 'skill', nom: 'Skill', teinte: 'turquoise',
    phrase: 'L’aiguillage : il mène de la demande à la procédure.',
    fichier: {
      titre: 'L’aiguillage des relances', chemin: 'cerveau/skills/relance.md', droits: 'Lu par tous. Modifié par la direction.',
      lignes: [
        { id: 'quand', cle: 'Quand', t: 'on demande de relancer un client, un devis ou une facture, ou de changer une règle de relance' },
        { id: 'ou', cle: 'Alors', t: 'ouvrir procedures/relancer-un-devis.md et la suivre dans l’ordre' },
      ],
    },
  },
];

const outils = [
  {
    id: 'crm', nom: 'CRM', teinte: 'vert', phrase: 'Les clients et les devis.',
    fichier: {
      titre: 'Fiche client', chemin: 'CRM / Les Buvettes du Phare',
      lignes: [
        { id: 'client', cle: 'Contact', t: 'M. Perrin, gérant' },
        { id: 'mail', cle: 'Mail', t: 'perrin@buvettes-du-phare.example' },
        { id: 'numero', cle: 'Devis', t: 'D-048' },
        { id: 'objet', cle: 'Objet', t: '4 vitrines réfrigérées et 120 caisses de cola' },
        { id: 'montant', cle: 'Montant', t: '8 460 € HT' },
        { id: 'date', cle: 'Envoyé le', t: '3 novembre' },
        { id: 'statut', cle: 'Statut', t: 'en attente de décision' },
      ],
    },
  },
  {
    id: 'mails', nom: 'Mails', teinte: 'vert', phrase: 'Les échanges avec le client.',
    fichier: {
      titre: 'Dernier échange', chemin: 'Mails / Devis D-048, vitrines et boissons',
      lignes: [
        { id: 'envoi', cle: '3 novembre, nous', t: 'Bonjour, voici le devis D-048 pour vos vitrines et vos boissons.' },
        { id: 'reponse', cle: '4 novembre, M. Perrin', t: 'Merci, je regarde. Pouvez-vous livrer avant le 15 décembre ?' },
      ],
    },
  },
  {
    id: 'sharepoint', nom: 'SharePoint', teinte: 'vert', phrase: 'Les documents, dont les devis.',
    fichier: {
      titre: 'Dossier du client', chemin: 'SharePoint / Clients / Les Buvettes du Phare',
      lignes: [
        { id: 'devis', t: 'Devis D-048.pdf' },
        { id: 'contenu', cle: 'Dans le document', t: '4 vitrines réfrigérées et 120 caisses de cola, 8 460 € HT, envoyé le 3 novembre' },
        { id: 'autre', t: 'Plan des buvettes.pdf' },
      ],
    },
  },
  {
    id: 'agenda', nom: 'Agenda', teinte: 'vert', phrase: 'Les créneaux libres.',
    fichier: {
      titre: 'Cette semaine', chemin: 'Agenda / du 9 au 13 novembre',
      lignes: [
        { id: 'jeudi', cle: 'Jeudi 12', t: 'libre à 10 h' },
        { id: 'vendredi', cle: 'Vendredi 13', t: 'libre à 14 h' },
      ],
    },
  },
];

const roles = [
  { id: 'direction', nom: 'Direction', personne: 'Camille Roy', fonction: 'Direction', phrase: 'Camille Roy, direction. Peut tout modifier.' },
  { id: 'manager', nom: 'Manager', personne: 'Sacha Benali', fonction: 'Responsable des ventes', phrase: 'Sacha Benali, responsable des ventes. Utilise tout, propose des changements.' },
  { id: 'stagiaire', nom: 'Stagiaire', personne: 'Lina Morel', fonction: 'Stagiaire aux ventes', phrase: 'Lina Morel, stagiaire, arrivée lundi. Utilise tout, ne modifie rien.' },
];

const roleDe = (e) => roles.find((r) => r.id === e.role);

// ---------- Demande 1 : relancer M. Perrin ----------

function relance(e) {
  const { entreprise: E, verbatim: V, charte: C, skill: K, crm, mails } = e;
  const P = e.procedure && K; // sans l'aiguillage, Claude ne trouve pas la procédure
  const SP = e.sharepoint && P; // c'est la procédure qui dit d'aller chercher le devis et l'agenda
  const AG = e.agenda && P;
  const qui = roleDe(e);

  // Ce que Claude sait du devis, et d'où il le tient.
  const devis = crm ? 'crm' : SP ? 'sharepoint' : null;
  const l = (id) => (devis === 'crm' ? id : 'contenu');
  const montant = devis ? s('8 460 € HT', devis, l('montant')) : trou('montant');
  const objet = devis ? s('4 vitrines réfrigérées et 120 caisses de cola', devis, l('objet'))
    : mails ? s('vos vitrines et vos boissons', 'mails', 'envoi') : trou('objet du devis');
  const srcDate = devis ?? (mails ? 'mails' : null);
  const date = srcDate ? s('3 novembre', srcDate, srcDate === 'mails' ? 'envoi' : l('date')) : trou('date');
  const numero = devis ? s('D-048', devis, devis === 'crm' ? 'numero' : 'devis') : mails ? s('D-048', 'mails', 'envoi') : null;

  // Les questions : une par chose qui manque.
  const questions = [];
  if (!E) questions.push('Que vend votre entreprise, et sous quel délai livrez-vous ?');
  if (!V) questions.push('Quel ton voulez-vous : direct, chaleureux, formel ?');
  if (!P) {
    questions.push(e.procedure
      ? 'Comment relancez-vous d’habitude ? Une procédure existe peut-être, mais rien ne me dit où la trouver.'
      : 'Comment relancez-vous d’habitude : quand, et avec quel message ?');
  }
  if (!devis) questions.push(mails ? 'Je n’ai pas accès au CRM : quel est le montant du devis ?' : 'Je n’ai pas accès au CRM : que contient le devis de M. Perrin, et à quel montant ?');
  if (!mails) questions.push(srcDate ? 'Je n’ai pas accès à vos mails : M. Perrin a-t-il répondu depuis ?' : 'Je n’ai pas accès à vos mails : quand le devis est-il parti, et M. Perrin a-t-il répondu ?');

  // Le mail, phrase par phrase.
  const corps = [['Bonjour Monsieur Perrin,']];
  corps.push(V
    ? [s('Le ', 'verbatim', 'court'), date, s(', nous vous avons envoyé le devis', 'verbatim', 'court'), ...(numero ? [' ', numero] : []), s(' pour ', 'verbatim', 'concret'), objet, ', à ', montant, '.']
    : ['Je me permets de revenir vers vous concernant le devis', ...(numero ? [' ', numero] : []), ' que nous vous avons transmis le ', date, ', portant sur ', objet, ', pour un montant de ', montant, '.']);

  if (mails) {
    corps.push([
      s(V ? 'Vous demandiez une livraison avant le 15 décembre.' : 'Vous nous aviez interrogés sur la possibilité d’une livraison avant le 15 décembre.', 'mails', 'reponse'), ' ',
      E ? s(V ? 'C’est possible si vous commandez avant le 24 novembre : nous livrons et installons en trois semaines.' : 'Cela est envisageable pour toute commande passée avant le 24 novembre, notre délai de livraison et d’installation étant de trois semaines.', 'entreprise', 'delai')
        : trou('votre délai de livraison : je ne le connais pas'),
    ]);
  } else if (E) {
    corps.push([s(V ? 'Nous livrons et installons en trois semaines, partout en France.' : 'Nous vous rappelons que la livraison et l’installation sont assurées sous trois semaines, partout en France.', 'entreprise', 'delai')]);
  }

  if (P) {
    const fin = srcDate ? s('3 décembre', srcDate, date.l) : trou('date d’envoi + 30 jours');
    corps.push([s(V ? 'Le devis est valable jusqu’au ' : 'Nous attirons votre attention sur le fait que ce devis demeure valable jusqu’au ', 'procedure', 'validite'), fin, '.']);
    corps.push([
      s(V ? 'Qu’est-ce qui vous manque pour décider ?' : 'Pourriez-vous nous indiquer ce qui vous manque pour prendre votre décision ?', 'procedure', 'question'), ' ',
      s(V ? 'Je peux vous appeler ' : 'Je vous propose un échange téléphonique ', 'procedure', 'creneaux'),
      ...(AG ? [s('jeudi 12 à 10 h', 'agenda', 'jeudi'), ' ou ', s('vendredi 13 à 14 h', 'agenda', 'vendredi')] : [trou('deux créneaux')]), '.',
    ]);
  } else {
    if (!E) corps.push([invente(V ? 'On peut faire un geste sur le prix.' : 'Un geste commercial reste bien entendu envisageable.')]);
    corps.push([V ? 'Où en êtes-vous ?' : 'Avez-vous eu l’occasion d’en prendre connaissance ?']);
  }
  corps.push([V ? s('Bonne journée,', 'verbatim', 'fin') : 'Je reste à votre entière disposition pour tout complément d’information et vous prie d’agréer, Monsieur, l’expression de mes salutations distinguées.']);

  const mail = {
    charte: C,
    a: crm ? [s('perrin@buvettes-du-phare.example', 'crm', 'mail')] : mails ? [s('perrin@buvettes-du-phare.example', 'mails', 'reponse')] : [trou('adresse de M. Perrin')],
    objet: P && mails ? [s('Re : Devis D-048, vitrines et boissons', 'procedure', 'fil')]
      : V ? ['Votre devis', ...(numero ? [' ', numero] : [])] : ['Relance concernant votre devis'],
    corps,
    signature: E ? [s(`${qui.personne}\n${qui.fonction}, ${NOM}`, 'entreprise', qui.id)] : [trou('votre nom'), '\n', trou('votre entreprise')],
    pj: SP ? [s('Pièce jointe : Devis D-048.pdf', 'sharepoint', 'devis')] : null,
  };
  const trous = [mail.a, ...corps, mail.signature].flat().some((x) => x.trou);

  // Ce que Claude dit avant et après.
  const intro = P
    ? srcDate
      ? [s('Le devis est parti il y a 7 jours et M. Perrin n’a pas décidé : c’est le jour de la relance.', 'procedure', 'quand')]
      : [s('La procédure dit de relancer 7 jours après l’envoi.', 'procedure', 'quand'), ' Je ne sais pas si nous y sommes.']
    : questions.length >= 4 ? ['Je veux bien, mais il me manque presque tout.']
      : questions.length > 1 ? ['Je peux avancer. Il me manque encore quelques réponses.']
        : ['Je connais le client et l’entreprise, mais pas votre façon de relancer.'];
  const avantMail = trous ? 'En attendant, voici un mail à compléter.' : questions.length ? 'Voici un mail, à ajuster selon votre réponse.' : 'Le mail est prêt.';

  const notes = [];
  if (K && !e.procedure) notes.push('L’aiguillage m’envoie vers la procédure de relance, mais elle n’est pas branchée. J’ai fait au plus courant.');
  if (P && !e.sharepoint) notes.push('Je n’ai pas accès à SharePoint : pensez à joindre le devis.');
  if (P && !e.agenda) notes.push('Je n’ai pas accès à l’agenda : quels créneaux proposer ?');
  if (!P && (e.sharepoint || e.agenda)) {
    const deux = e.sharepoint && e.agenda;
    notes.push(`${deux ? 'SharePoint et l’agenda sont connectés' : e.sharepoint ? 'SharePoint est connecté' : 'L’agenda est connecté'}, mais aucune procédure ne me dit de m’en servir.`);
  }
  if (mails) notes.push('Le brouillon est dans votre boîte mail. Rien n’est envoyé : à vous de relire.');
  else notes.push('Rien n’est envoyé : à vous de relire et de copier le mail.');
  if (P && crm) notes.push('Après l’envoi, je noterai la relance dans le CRM.');

  const lu = (id, ...lignes) => ({ id, lignes });
  const lecture = [
    K && lu('skill', 'quand', 'ou'),
    P && lu('procedure', 'quand', 'crm', 'fil', 'validite', 'question', 'creneaux', 'pj', 'relire', 'noter'),
    E && lu('entreprise', 'metier', 'delai', 'remise', qui.id),
    V && lu('verbatim', 'court', 'concret', 'fin', 'jamais', 'jamais2'),
    C && lu('charte', 'couleur', 'logo', 'signature'),
    crm && lu('crm', 'client', 'mail', 'numero', 'objet', 'montant', 'date', 'statut'),
    mails && lu('mails', 'envoi', 'reponse'),
    SP && lu('sharepoint', 'devis', ...(crm ? [] : ['contenu'])),
    AG && lu('agenda', 'jeudi', 'vendredi'),
  ].filter(Boolean);

  return { lecture, intro, questions, avantMail, mail, notes, sortie: trous || questions.length ? 'Mail à compléter' : 'Mail prêt à relire' };
}

// ---------- Demande 2 : changer la règle (montre les droits) ----------

function delai(e) {
  const K = e.skill;
  const lecture = [K && { id: 'skill', lignes: ['quand', 'ou'] }, K && e.procedure && { id: 'procedure', lignes: ['quand', 'droits'] }].filter(Boolean);
  if (!e.procedure) {
    return {
      lecture, sortie: 'Rien à modifier',
      intro: ['Je ne trouve aucune procédure de relance. Il n’y a donc pas de délai à changer.'],
      notes: ['Aujourd’hui, chacun relance quand il y pense.'],
    };
  }
  if (!K) {
    return {
      lecture, sortie: 'Une question',
      intro: ['Quel délai, et dans quel document ? Rien ne me dit où sont rangées vos règles de relance.'],
      notes: ['Avec le skill, j’irais droit à la bonne procédure.'],
    };
  }
  const ecart = ['Relancer 7 jours après l’envoi, si le client n’a pas décidé.', 'Relancer 30 jours après l’envoi, si le client n’a pas décidé.'];
  if (e.role === 'stagiaire') {
    return {
      lecture, refus: true, sortie: 'Modification refusée',
      intro: ['Je ne peux pas faire ce changement pour vous. ', s('Seule la direction peut changer cette procédure', 'procedure', 'droits'), ', parce qu’elle s’applique à toute l’équipe.'],
      notes: ['Le délai reste à 7 jours. Si vous pensez qu’il faut le changer, je peux vous aider à écrire votre proposition à Camille Roy.'],
    };
  }
  if (e.role === 'manager') {
    return {
      lecture, ecart, sortie: 'Proposition à valider',
      intro: [s('Vous pouvez proposer ce changement, la direction le valide.', 'procedure', 'droits'), ' Voici la proposition pour Camille Roy.'],
      notes: ['Tant qu’elle n’est pas validée, le délai reste à 7 jours pour tout le monde.', 'À signaler : le devis n’est valable que 30 jours. La relance arriverait le dernier jour.'],
    };
  }
  return {
    lecture, ecart, sortie: 'À confirmer',
    intro: [s('Vous pouvez modifier cette procédure.', 'procedure', 'droits'), ' Voici le changement, à confirmer.'],
    notes: ['Une fois confirmé, toute l’équipe relancera à 30 jours dès sa prochaine demande.', 'À signaler : le devis n’est valable que 30 jours. La relance arriverait le dernier jour.'],
  };
}

const RIEN = { entreprise: false, verbatim: false, charte: false, procedure: false, skill: false, crm: false, mails: false, sharepoint: false, agenda: false, role: 'direction' };
const TOUT = { entreprise: true, verbatim: true, charte: true, procedure: true, skill: true, crm: true, mails: true, sharepoint: true, agenda: true, role: 'direction' };

export const scenario = {
  titre: 'Cerveau d’entreprise',
  contexte: `Vous travaillez chez ${NOM}. On est le mardi 10 novembre.`,
  marque: {
    nom: NOM, couleur: '#C2252B',
    logo: '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="2"><path d="M2 8H14M2 14H10M6 20H12"/></g><circle cx="21" cy="17" r="9" fill="#fff"/></svg>',
  },
  briques, outils, roles,
  sources: Object.fromEntries([...briques, ...outils].map((b) => [b.id, b])),
  demandes: {
    relance: { texte: 'Relance M. Perrin pour son devis.', repondre: relance },
    delai: { texte: 'Change le délai de relance à 30 jours.', repondre: delai },
  },
  depart: RIEN,
  complet: TOUT,
  guide: [
    {
      titre: 'Demandez un mail de relance.',
      actes: [{
        texte: `Vous travaillez chez ${NOM}. M. Perrin n’a pas répondu à votre devis. Pour l’instant, l’IA ne sait rien de vous.`,
        bouton: 'Envoyer la demande', demande: 'relance', etat: {},
        apres: 'Cinq questions, et un mail que n’importe qui aurait pu recevoir. L’IA propose même un geste commercial que personne n’a décidé.',
      }],
    },
    {
      titre: 'Ajoutez l’entreprise, le verbatim et la charte.',
      actes: [{
        texte: 'Trois fichiers écrits une fois : qui vous êtes, comment vous parlez, à quoi vous ressemblez. La demande ne change pas.',
        bouton: 'Ajouter et redemander', demande: 'relance', etat: { entreprise: true, verbatim: true, charte: true },
        apres: 'Le mail vous ressemble. Le geste commercial a disparu : le fichier de l’entreprise dit « pas de remise ». Touchez une phrase soulignée pour voir la ligne d’où elle vient.',
      }],
    },
    {
      titre: 'Ajoutez la procédure et le skill.',
      actes: [{
        texte: 'La procédure dit comment on relance chez vous. Le skill est l’aiguillage : il mène Claude au bon fichier.',
        bouton: 'Ajouter et redemander', demande: 'relance', etat: { procedure: true, skill: true },
        apres: 'Claude suit vos étapes : le bon moment, la fin de validité, une seule question. Il lui manque encore les données du client.',
      }],
    },
    {
      titre: 'Connectez vos outils.',
      actes: [{
        texte: 'Le CRM, les mails, SharePoint et l’agenda. Claude y prend les données, la procédure lui dit quoi en faire.',
        bouton: 'Connecter et redemander', demande: 'relance', etat: { crm: true, mails: true, sharepoint: true, agenda: true },
        apres: 'Plus aucune question. Le bon montant, la bonne date, une réponse à ce que M. Perrin avait demandé. Il reste à relire et à envoyer.',
      }],
    },
    {
      titre: 'Changez de personne.',
      actes: [
        {
          texte: 'Lina est stagiaire, arrivée lundi. Elle fait exactement la même demande.',
          bouton: 'Demander en tant que Lina', demande: 'relance', etat: { role: 'stagiaire' },
          apres: 'La même qualité, dès sa première semaine. Et si elle voulait changer la règle ?',
        },
        {
          texte: 'La même qualité, dès sa première semaine. Et si elle voulait changer la règle ?',
          bouton: 'Essayer de modifier la procédure', demande: 'delai', etat: {},
          apres: 'Refusé. Tout le monde utilise la procédure, seule la direction la modifie.',
        },
      ],
    },
  ],
  fin: {
    titre: 'La même demande, la même IA.',
    texte: 'Ce qui a changé, ce sont les fichiers : votre entreprise, votre façon de parler, vos procédures, vos données. C’est parce qu’ils sont là que l’IA sait le faire.',
    demande: 'relance', avant: RIEN, apres: TOUT,
  },
};

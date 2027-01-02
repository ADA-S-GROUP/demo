# demo.ada-s.com : les règles communes

Un dépôt, un projet Netlify, **un dossier = une démo**. Travailler dans le dossier demandé, ne toucher à `moteur/` que si toutes les démos en profitent.

| Dossier | Adresse | État |
|---|---|---|
| `cerveau/` | `/cerveau/` | Le cerveau d'entreprise, première version |
| `onboarding/` | `/onboarding/` | L'accueil d'un nouveau client en cabinet comptable. Copie de `portfolio-demo-onboarding-accountant`, seule démo avec un build (Vite) |
| `logistique/` | `/logistique/` | L'outil interne d'une brasserie fictive, Houblonval : contexte, pilotage, la journée, les sept étapes du flux et l'écran de travail de chaque métier, l'enquête sur une rupture, le manuel, les projets, l'opération football, la base de données, et « Et chez vous ? » |
| `comptables/` | | À venir |

## La logistique

`logistique/` ne se sert du moteur que pour le style et quelques fonctions. Les données et le calcul d'un côté, l'écran (`outil.js`, `vues/`) de l'autre.

- `brasserie.js`, `journee.js`, `pilotage.js`, `suivi.js` (le stock jour par jour), `metiers.js` : la brasserie et sa journée. `graphique.js` : le graphique commun.
- **Ce que la démo montre** : la vie d'un responsable supply chain et de son équipe, une fois le travail fait ensemble. SAP et les logiciels restent, les fichiers Excel à macros sont remplacés un par un. Jamais une application qui fait tout.
- Chaque étape a deux parties : en haut l'histoire (`vues/flux.js`), en dessous l'écran de travail (`vues/poste.js`) : ce qui entre, le plan à relire, le fichier qui sort, et la même chose avant, dans Excel.
- `postes.js` : ce que chaque métier prend, corrige et publie. Codes, colonnes et noms de fichiers sont inventés : ne jamais y recopier ceux d'une vraie entreprise. La sortie d'un métier est l'entrée d'un autre, le test le vérifie.
- `equipe.js` : les heures, les durées avant et avec l'outil, et la part du temps pour améliorer. `vues/matinee.js` : la journée, qui attend qui.
- `journal.js` : le journal d'actions commun aux huit sites. `vues/fichier.js` : copier et télécharger.
- `operation.js` : l'édition football. C'est une opération, avec un début et une fin, jamais un flux : elle n'entre pas dans les graphiques de tous les jours. Palettes et emballages finissent ensemble.
- `base.js` : les mêmes données, rangées en tables. Une requête SQL affichée est une vraie requête : le test la lance et compare la réponse.
- `vente.js` : les questions posées au visiteur au bas des vues (une par vue), le calcul avec ses chiffres, la démarche. Aucun prix, aucune promesse de gain, rien n'est envoyé ni gardé.
- Sous chaque étape, un graphique et un tableau pour vérifier l'outil : il n'a jamais raison d'office.
- `partage.png` : l'image d'aperçu quand on envoie le lien. À refaire si le titre ou la carte changent.

## Le moteur

Une démo sans build = un `index.html` et un `scenario.js`. Le scénario contient les fichiers de contexte, les outils, les rôles, les demandes et le guide. Il ne contient pas de code d'affichage.

- `moteur/maquette.js` monte l'écran, le guide et la fin.
- `moteur/schema.js` dessine le schéma, `moteur/rendu.js` les fichiers et les réponses, `moteur/deroule.js` gère le rythme.
- `moteur/liens.js` contient les liens des boutons de fin.
- `moteur/style.css` suit `_Handbook/_Context/design-system.md` (SharePoint) : papier, encre, acier, angles droits. La couleur sert à dire de quel fichier vient une phrase.

**Une phrase de la réponse cite sa source** : `s('texte', 'procedure', 'validite')` renvoie à la ligne `validite` du fichier `procedure`. `trou()` marque ce qui manque, `invente()` ce que l'IA a inventé.

## Ajouter une démo

1. Créer le dossier avec son `index.html` et son `scenario.js`, sur le modèle de `cerveau/`.
2. L'ajouter à la copie dans `scripts/construire.sh`.
3. Ouvrir sa carte dans `index.html`.
4. Écrire son test : toutes les combinaisons doivent rester cohérentes.

## Vérifier

`npm test` pour les scénarios, `npm run build` pour tout construire dans `_site/`, `npm run dev` pour voir les démos sans build sur `localhost:8080`.

## Garde-fous IA

- Aucun appel à une vraie IA, aucune donnée envoyée, aucune clé, aucune mesure d'audience. Afficher « Démonstration, réponses préparées, données fictives ».
- Tout est fictif. Vérifier qu'un nom d'entreprise inventé n'existe pas.
- Pas de logo de Claude, Microsoft ou d'un autre éditeur : le nom en texte suffit.
- Aucun élément d'un client réel, même déguisé.
- Pas de champ libre où le visiteur devrait écrire : des choix.
- L'humain relit toujours avant un envoi, et la démo le montre.
- `noindex` (balise et en-tête Netlify) tant qu'Amaury n'a pas validé.
- Ce dépôt est public : pas de note interne, pas de prix, pas de nom de prospect en plus de ceux déjà présents.

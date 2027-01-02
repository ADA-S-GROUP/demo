# demo.ada-s.com

Les démonstrations d'ADA's Group, un dossier par démo. Les réponses sont préparées et les données sont fictives.

- `/` : l'accueil, où l'on choisit
- `/cerveau/` : la même demande faite à l'IA, sans puis avec le cerveau d'entreprise
- `/onboarding/` : l'accueil d'un nouveau client dans un cabinet comptable
- `/logistique/` : l'outil interne d'une brasserie (le pilotage, la journée de l'équipe, chaque métier avec son écran de travail avant et après, la cause des ruptures, le manuel, les projets et le journal d'actions, la fin d'une édition limitée, la base de données), et neuf questions pour parler du flux du visiteur

## Lancer

```bash
npm test        # cohérence de toutes les combinaisons
npm run build   # assemble le site dans _site/
```

## Mettre en ligne

Netlify lit `netlify.toml` : relier le dépôt, branche `main`, rien d'autre à régler. Puis ajouter le domaine `demo.ada-s.com`.

Les règles pour ajouter une démo sont dans `CLAUDE.md`.

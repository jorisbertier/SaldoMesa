# SaldoMesa

Suivi des ingresos et egresos d'un restaurant. React 19, TypeScript, Tailwind 4, Firebase (Auth + Firestore). Code en anglais, interface en espagnol, montants en bolivianos (Bs).

## Essayer sans compte Firebase

```bash
npm install
npm run dev:local
```

Ouvre http://localhost:5180 et crée un compte. Tout reste sur ton ordinateur (émulateurs Firebase, Java 21 ou plus). Arrête avec Ctrl+C pour que les données soient gardées dans `.emulator-data`.

## Connecter un vrai projet Firebase

1. Crée un projet sur https://console.firebase.google.com et ajoute une application Web.
2. Dans **Authentication > Sign-in method**, active **E-mail/Mot de passe** et **Google**.
3. Dans **Firestore Database**, crée la base en mode production.
4. Copie `.env.example` en `.env.local` et remplis les clés.
5. Connecte-toi et publie les règles et le site :

```bash
npx firebase-tools@15 login
npx firebase-tools@15 use --add
npm run deploy
```

Ensuite, `npm run dev` utilise le vrai projet. Sans les règles publiées, Firestore refuse toutes les lectures et écritures.

## Mettre en ligne sur Netlify

`netlify.toml` contient déjà la configuration du build. À faire une fois :

1. Netlify > **Project configuration > Environment variables** : ajoute les 6 lignes `VITE_FIREBASE_...` de `.env.local`, sans les marquer comme secrètes. Ne pousse jamais `.env.local` sur GitHub.
2. Firebase > **Authentication > Settings > Authorized domains** : ajoute l'adresse du site Netlify.
3. Publie les règles, car Netlify ne le fait pas : `npx -y firebase-tools@15 deploy --only firestore:rules`

Ensuite, chaque push sur `main` met le site à jour. Après un changement de variable, relance un déploiement.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev:local` | Développement avec émulateurs |
| `npm run dev` | Développement avec le projet de `.env.local` |
| `npm test` | Tests unitaires (montants, dates, totaux, CSV) |
| `npm run test:python` | Tests de l'analyse des extraits (Python 3.10 ou plus) |
| `npm run test:rules` | Tests des règles Firestore (arrête `dev:local` avant) |
| `npm run build` | Vérification des types et build |
| `npm run deploy` | Build, puis publication du site et des règles |

## Architecture

```
src/
  app/            Entrée, routes
  components/
    ui/           Boutons, champs, dialogue, notifications
    layout/       Navigation, en-têtes
    charts/       Graphiques
  features/
    auth/         Connexion, inscription, mot de passe oublié
    transactions/ Modèle, accès Firestore, formulaire, liste, export
    dashboard/    Résumé du mois
    reports/      Vue annuelle
    analysis/     Analyse d'un extrait bancaire PDF, en Python dans le navigateur
    restaurant/   Nom du restaurant
    team/         Équipe, invitations, auteur des mouvements
    settings/     Réglages
  lib/            Firebase, montants, dates
firestore.rules   Accès et validation des données
```

- Seuls les fichiers `*Service.ts` appellent Firebase.
- Les montants sont stockés en centavos entiers, sans erreurs d'arrondi.
- Les catégories se modifient dans `src/features/transactions/catalog.ts`. Change les libellés librement, jamais les `id` déjà utilisés.

## Analyse d'un extrait bancaire

La page **Analizar** lit un extrait PDF de la cuenta Altoke (BancoSol). Elle est indépendante : rien n'est enregistré et aucun mouvement n'est créé.

- Le script est dans `src/features/analysis/python/` : `statement.py` lit le PDF, `analysis.py` classe et propose des idées.
- Python tourne dans le navigateur avec Pyodide. Le PDF ne quitte pas l'appareil.
- Pour reconnaître un nouveau type de dépense, ajoute ses mots dans `EXPENSE_RULES`.
- Ne mets jamais un vrai extrait dans le dépôt : les tests utilisent des données inventées.

## Données et équipe

| Chemin | Contenu |
| --- | --- |
| `restaurants/{uid}` | Nom du restaurant, rangé sous l'identifiant de son propriétaire |
| `restaurants/{uid}/transactions/{id}` | Mouvements, avec leur auteur et leur dernier modificateur |
| `restaurants/{uid}/members/{uid}` | Prénom et nom de chaque personne. C'est cette liste qui donne accès |
| `invites/{code}` | Invitations à usage unique, valables 7 jours |
| `users/{uid}` | Restaurant ouvert par le compte (le sien par défaut) |

Le propriétaire peut tout faire. Un associé peut voir, créer et modifier les mouvements, mais pas les supprimer, ni inviter, ni renommer le restaurant.

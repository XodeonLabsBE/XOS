# XOS Website

Site web statique XOS avec éditeur visuel par glisser-déposer. Les fichiers de ce site sont séparés du code source des applications Windows, Android et iOS.

## Aperçu

- `index.html` — structure et fenêtre de connexion
- `styles.css` et `editor.css` — présentation responsive et styles de l’éditeur
- `app.js` — rendu, édition, glisser-déposer et publication via l’API GitHub
- `content.json` — contenu et ordre des sections du site

Le site fonctionne comme page GitHub Pages depuis la branche `Website`. Pour l’activer, ouvre **Settings → Pages**, choisis **Deploy from a branch**, sélectionne `Website` et le dossier `/ (root)`, puis enregistre. L’adresse proposée par GitHub apparaîtra sur cette page.

## Utiliser l’éditeur

1. Ouvre le site publié sur une adresse HTTPS.
2. Clique **Connexion éditeur**.
3. Crée un jeton GitHub finement limité pour le dépôt `XodeonLabsBE/XOS`, avec la permission **Contents: Read and write**. GitHub ajoute automatiquement la lecture des métadonnées.
4. Colle le jeton dans le formulaire et connecte-toi.
5. Fais glisser un type de bloc depuis **Ajouter** vers la page, ou clique dessus. Attrape la poignée `⠿` pour réordonner les sections.
6. Sélectionne une section pour modifier son contenu et ses liens dans **Propriétés**. Utilise `×` pour supprimer un bloc ; ajoute ou enlève des éléments dans les sections de plateformes et de fonctionnalités.
7. Clique **Publier sur le site** pour enregistrer le nouveau `content.json` sur `Website`.

Le jeton n’est jamais enregistré dans les fichiers du site ni dans le stockage du navigateur. Il reste seulement en mémoire jusqu’à l’actualisation ou la fermeture de l’onglet. Ne saisis jamais ton mot de passe GitHub. Crée un jeton à durée limitée et révoque-le dans les paramètres GitHub quand tu n’en as plus besoin.

## Versions XOS

- [Windows — code, guide et version actuelle](https://github.com/XodeonLabsBE/XOS)
- [Android — code, guide et version actuelle](https://github.com/XodeonLabsBE/XOS-Android)
- [iPhone et iPad — code, guide et version actuelle](https://github.com/XodeonLabsBE/XOS-IOS)
- [Wiki XOS](https://github.com/XodeonLabsBE/XOS/wiki)

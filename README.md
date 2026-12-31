# Neon District

[**V1 · Première ébauche**](https://speccy88.github.io/neon-district/v1/) · [**Comparer les versions**](https://speccy88.github.io/neon-district/#comparer) · [**V2 · Ville 3D**](https://speccy88.github.io/neon-district/)

La première ébauche dessine les rues en caractères ASCII. La deuxième garde cette esthétique et donne du relief à la ville, avec des trains, des passants et cinq quartiers à explorer. Ouvre **Comparer** et glisse le séparateur pour voir les deux rendus. Tu peux ensuite entrer dans chaque version.

## Code source

- [**V1 originale**](v1-originale/) · Les trois fichiers de la première ébauche de Frédérick Blais sont conservés tels quels. [mySketch.js](v1-originale/mySketch.js) contient le moteur et la ville. Malgré son extension, [style.css](v1-originale/style.css) contient le code JavaScript qui permet de lancer le croquis sur Canvas. Les en-têtes des deux fichiers indiquent la licence MIT.
- [**V1 jouable**](dist/v1/) · Le moteur et son hôte Canvas sont identiques aux originaux. Le second porte le nom `canvas-host.js`. L’adaptation mobile et les traductions sont dans [edition.js](dist/v1/edition.js) et [screen.css](dist/v1/screen.css). Ouvre **?** pour afficher les commandes.
- [**V2**](dist/) · [main.js](dist/main.js) démarre la ville en 3D. [versions.js](dist/versions.js) ajoute le sélecteur et le comparateur aux deux éditions. Seule la version active fait tourner son moteur. Le comparateur utilise des captures des deux versions.

## Explorer la V2

Parcours cinq quartiers de nuit en 3D. Passe du rendu hybride aux caractères ASCII ou à la 3D sans filtre. La langue des commandes, du plan et des repères suit les préférences du navigateur. **Réglages → Langue** permet de choisir le français ou l’anglais et de revenir au mode automatique.

- **Mobile** · Utilise le manche à gauche et glisse à droite pour orienter la vue. Touche le plan pour changer de quartier.
- **Clavier** · Marche avec W A S D (Z Q S D sur AZERTY). Maintiens Maj pour courir. M ouvre le plan et G change le rendu. Fais glisser la souris pour regarder autour de toi.
- **Affichage** · Échap ouvre les réglages lorsque le pointeur est libre. H masque les commandes, F passe en plein écran quand le navigateur le permet et V active le son.

## English

Open **Compare** to slide between the first ASCII sketch and the new city. Choose **V1** or **V2** to walk around. Both editions and their source files are in this repository.

In V2, walk through five districts in real time. Switch between hybrid ASCII, full ASCII and clean 3D. **Settings → Language** lets you follow your browser preferences or save a French or English override on this device.

Use the left stick and drag on the right on touchscreens. On desktop, walk with WASD, hold Shift to run, drag to look around and press M to open the map.

## Développement

Le dossier `dist/` contient le site prêt à servir, les modules JavaScript et les ressources locales. Lance la commande suivante et ouvre [la V2](http://127.0.0.1:8765/), [la V1](http://127.0.0.1:8765/v1/) ou [le comparateur](http://127.0.0.1:8765/#comparer).

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Les codes des touches, les identifiants des quartiers et les réglages restent indépendants de la langue. Le fichier `dist/locale.js` regroupe la détection et les libellés. Le site utilise WebGPU, WebGL 2 ou une solution de repli logicielle selon le navigateur. Les performances dépendent de l’appareil.

Le [site d’origine](https://neon-district.nice-goose-5646.chatgpt.site/) reste disponible. GitHub Pages sert le contenu de `dist/` sur la branche `gh-pages`. Les licences de [Three.js](dist/lib/LICENSE) et des [polices](dist/fonts/) accompagnent les fichiers.

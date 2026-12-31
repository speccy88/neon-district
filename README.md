# Neon District

[**Explorer la ville · Explore the city**](https://speccy88.github.io/neon-district/) · [Site d’origine](https://neon-district.nice-goose-5646.chatgpt.site/)

Parcours cinq quartiers de nuit en 3D. Passe du rendu hybride aux caractères ASCII ou à la 3D sans filtre. La langue des commandes, du plan et des repères suit les préférences du navigateur. **Réglages → Langue** permet de choisir le français ou l’anglais et de revenir au mode automatique.

- **Mobile** · Utilise le manche à gauche et glisse à droite pour orienter la vue. Touche le plan pour changer de quartier.
- **Clavier** · Marche avec W A S D (Z Q S D sur AZERTY). Maintiens Maj pour courir. M ouvre le plan et G change le rendu. Fais glisser la souris pour regarder autour de toi.
- **Affichage** · Échap ouvre les réglages lorsque le pointeur est libre. H masque les commandes, F passe en plein écran quand le navigateur le permet et V active le son.

## English

Walk through five districts in real time. Switch between hybrid ASCII, full ASCII and clean 3D. **Settings → Language** lets you follow your browser preferences or save a French or English override on this device.

Use the left stick and drag on the right on touchscreens. On desktop, walk with WASD, hold Shift to run, drag to look around and press M to open the map.

## Développement

Le dossier `dist/` contient le site prêt à servir, les modules JavaScript et les ressources locales. Lance la commande suivante et ouvre [la ville](http://127.0.0.1:8765/).

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Les codes des touches, les identifiants des quartiers et les réglages restent indépendants de la langue. Le fichier `dist/locale.js` regroupe la détection et les libellés. Le site utilise WebGPU, WebGL 2 ou une solution de repli logicielle selon le navigateur. Les performances dépendent de l’appareil.

GitHub Pages sert le contenu de `dist/` sur la branche `gh-pages`. Les licences de [Three.js](dist/lib/LICENSE) et des [polices](dist/fonts/) accompagnent les fichiers.

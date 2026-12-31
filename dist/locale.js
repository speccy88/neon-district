// Localize the HUD, controls and map without restarting the renderer.
const key = 'neon-district.language';
const codes = ['fr', 'en'];
export function detect(languages = [...(navigator.languages || []), navigator.language]) {
  return (
    languages.map((code) => String(code).toLowerCase().split(/[-_]/)[0]).find((code) => codes.includes(code)) || 'en'
  );
}
function preference() {
  try {
    const stored = localStorage.getItem(key);
    if (codes.includes(stored)) return stored;
  } catch {}
  return 'auto';
}

const labels = {
  'Explore Neon District on foot in a real-time 3D ASCII city.':
    'Parcours à pied une ville en 3D dessinée en caractères ASCII en temps réel.',
  'Neon District city': 'Ville de Neon District',
  'First-person city. Move with W A S D, drag to look around, or use the arrow keys. M opens the map.':
    'Ville à la première personne. Utilise W A S D ou les flèches pour te déplacer. Glisse pour regarder autour de toi. M ouvre le plan.',
  'Game controls': 'Commandes du jeu',
  'Sound (V)': 'Son (V)',
  Sound: 'Son',
  'Fullscreen (F)': 'Plein écran (F)',
  Fullscreen: 'Plein écran',
  'Settings (Esc)': 'Réglages (Échap)',
  Settings: 'Réglages',
  'Close settings': 'Fermer les réglages',
  'City map (M)': 'Plan de la ville (M)',
  'City map': 'Plan de la ville',
  'Close map': 'Fermer le plan',
  'Fast travel': 'Déplacement rapide',
  'Travel to ': 'Aller à ',
  'Keyboard controls': 'Raccourcis clavier',
  Move: 'Marcher',
  'Drag to look': 'Glisser pour regarder',
  Run: 'Courir',
  Shift: 'Maj',
  Map: 'Plan',
  'Loading city': 'Chargement de la ville',
  Reload: 'Réessayer',
  'The city could not load.': 'Impossible de charger la ville.',
  'Preparing street view': 'Préparation des rues',
  Language: 'Langue',
  Automatic: 'Automatique',
  'Display style': 'Affichage',
  'ASCII hybrid': 'ASCII hybride',
  'Full ASCII': 'Tout en ASCII',
  'Clean 3D': '3D sans filtre',
  Resolution: 'Résolution',
  Adaptive: 'Adaptative',
  High: 'Élevée',
  'Neon glow': 'Halo des néons',
  'Look sensitivity': 'Sensibilité',
  Rain: 'Pluie',
  Clear: 'Dégagé',
  'City sounds': 'Sons de la ville',
  'Synthwave music': 'Musique synthwave',
  Controls: 'Commandes',
  'Use WASD to walk and Shift to run. Drag to look around, or click the city to capture the mouse. Press Esc to release it.':
    'Utilise W A S D (Z Q S D sur AZERTY) pour marcher et Maj pour courir. Glisse pour regarder autour de toi. Clique dans la rue pour capturer la souris. Échap la libère.',
  'On touchscreens, use the left stick to move and drag on the right to look. Push the stick to its edge to run.':
    'Sur écran tactile, déplace-toi avec le manche de gauche et glisse à droite pour regarder. Pousse le manche à fond pour courir.',
  'Press M for the map, V for sound, G to switch graphics and H to hide or restore the interface. Tap once to restore the interface on a touchscreen.':
    'M ouvre le plan, V active le son, G change le rendu et H masque ou rétablit les commandes. Sur écran tactile, touche la ville pour les réafficher.',
  'Hide interface': 'Masquer l’interface',
  Resume: 'Reprendre',
  'Tap to restore the interface': 'Touche l’écran pour réafficher les commandes',
  'Press H to restore the interface': 'Appuie sur H pour réafficher les commandes',
  'Audio could not start': 'Impossible d’activer le son',
  'Fullscreen is unavailable': 'Plein écran indisponible',
  'Drag to look around': 'Glisse pour regarder autour de toi',
  'Neon Avenue': 'Avenue Néon',
  'Central Station': 'Gare centrale',
  'Night Market': 'Marché de nuit',
  'Arcade Row': 'Rue des arcades',
  'South Junction': 'Carrefour Sud',
  Software: 'Rendu logiciel',
  ' scene': ' scène',
  ' fps': ' i/s',
  W: 'O',
  SW: 'SO',
  NW: 'NO',
};

const select = document.getElementById('language');
select.value = preference();
let locale = select.value === 'auto' ? detect() : select.value;
export const t = (label) => (locale === 'fr' ? (labels[label] ?? label) : label);

// Only bind the original UI. The live area, compass and weather are drawn by the renderer.
const bindings = [];
const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (nodes.nextNode()) {
  const el = nodes.currentNode;
  if (el.parentElement.closest('script, #area, #forecast, #loading')) continue;
  const source = el.textContent.trim();
  if (el.parentElement.closest('kbd') && source !== 'Shift') continue;
  if (Object.hasOwn(labels, source)) bindings.push(() => (el.textContent = t(source)));
}
for (const el of document.querySelectorAll('[aria-label],[title],meta[name="description"]')) {
  for (const attr of ['aria-label', 'title', 'content']) {
    const source = el.getAttribute(attr);
    if (source && Object.hasOwn(labels, source)) {
      bindings.push(() => el.setAttribute(attr, t(source)));
    }
  }
}
const updates = new Set();
export function whenLanguageChanges(update) {
  updates.add(update);
}
function refresh() {
  locale = select.value === 'auto' ? detect() : select.value;
  document.documentElement.lang = locale;
  for (const translate of bindings) translate();
  select.options[0].textContent = t('Automatic') + ' · ' + detect().toUpperCase();
  select.setAttribute('aria-label', t('Language'));
  updates.forEach((update) => update());
}
select.addEventListener('change', () => {
  try {
    if (select.value === 'auto') localStorage.removeItem(key);
    else localStorage.setItem(key, select.value);
  } catch {}
  refresh();
});
window.addEventListener('languagechange', refresh);
refresh();
document.getElementById('loading').textContent = t('Loading city');
document.getElementById('area').textContent = t('Neon Avenue');
document.getElementById('forecast').textContent = t('Rain');

import { versions } from '../versions.js';

// Keep the drawing code and offline host unchanged. Adapt the labels around them.
const key = 'neon-district.language';
function current() {
  try {
    const code = localStorage.getItem(key);
    if (['en', 'fr'].includes(code)) return code;
  } catch {}
  return 'auto';
}
function detect() {
  return (
    [...(navigator.languages || []), navigator.language]
      .map((code) => String(code).toLowerCase().split(/[-_]/)[0])
      .find((code) => ['en', 'fr'].includes(code)) || 'en'
  );
}
let pref = current();
const language = () => (pref === 'auto' ? detect() : pref);
const tr = (fr, en) => (language() === 'fr' ? fr : en);
document.documentElement.lang = language();
window.startCityOfflineHost();
const $ = (s) => document.querySelector(s);
const help = $('.city-help');
const originalUpdate = window.updateCityHUD;
const originalAction = window.cityAction;
const captions = {
  'A WALK THROUGH A WORLD MADE OF CHARACTERS': 'UNE VILLE DESSINÉE EN CARACTÈRES',
  RAIN: 'PLUIE',
  MAP: 'PLAN',
  'SECTOR MAP / LIVE': 'PLAN DU SECTEUR',
  MOVE: 'MARCHER',
  LOOK: 'REGARDER',
  'DRAG / ARROWS': 'GLISSER / FLÈCHES',
  SHIFT: 'MAJ',
  RUN: 'COURIR',
  DETAIL: 'DÉTAIL',
  'NEW CITY': 'NOUVELLE VILLE',
  HELP: 'AIDE',
  "EXPLORER'S FIELD NOTES": 'CARNET DE ROUTE',
  'Welcome to the district.': 'Bienvenue dans le quartier.',
  'Everything in the scene is drawn with ASCII characters. Walk the avenues, find the alleys, and follow the traffic.':
    'Toute la ville est dessinée en caractères ASCII. Parcours les avenues, trouve les ruelles et suis les voitures.',
  'Walk / strafe': 'Avancer et se décaler',
  'Arrows / Q E': 'Flèches / Q E',
  'Walk / turn': 'Marcher et tourner',
  'Mouse drag': 'Glisser',
  'Look around': 'Orienter la vue',
  'Double-click / Esc': 'Double-clic / Échap',
  'Mouse lock / release': 'Capturer ou libérer la souris',
  Shift: 'Maj',
  Run: 'Courir',
  'Rain / map / detail': 'Pluie / plan / détail',
  'N / Home': 'N / Début',
  'New city / return to start': 'Nouvelle ville / départ',
  'P / Space': 'P / Espace',
  'Pause / resume': 'Pause / reprise',
  'Touch: drag the left side to move; drag the right side to look. Buildings are solid. Traffic and pedestrians are decorative, not obstacles.':
    'Glisse à gauche pour marcher et à droite pour regarder. Les bâtiments bloquent le passage. Tu peux traverser les voitures et les passants.',
  'BACK TO THE STREETS': 'RETOUR EN VILLE',
  Controls: 'Commandes',
  'Toggle rain (R)': 'Activer ou couper la pluie (R)',
  'Toggle rain': 'Pluie',
  'Toggle map (M)': 'Afficher ou masquer le plan (M)',
  'Toggle map': 'Plan',
  'Help (H)': 'Aide (H)',
  'Show controls': 'Afficher les commandes',
  'Walkable ASCII city. WASD to move, arrow keys to turn, H for help.':
    'Ville ASCII. W A S D pour marcher, flèches pour tourner, H pour l’aide.',
};
const bindings = [];
const texts = document.createTreeWalker($('#city-hud'), NodeFilter.SHOW_TEXT);
while (texts.nextNode()) {
  const el = texts.currentNode;
  const original = el.textContent;
  const text = original.trim();
  if (Object.hasOwn(captions, text))
    bindings.push(() => (el.textContent = original.replace(text, tr(captions[text], text))));
}
for (const el of document.querySelectorAll('[title],[aria-label]')) {
  for (const name of ['title', 'aria-label']) {
    const value = el.getAttribute(name);
    if (value && Object.hasOwn(captions, value))
      bindings.push(() => el.setAttribute(name, tr(captions[value], value)));
  }
}
const chooser = document.createElement('label');
chooser.className = 'city-language';
chooser.innerHTML =
  '<span></span><select id="language"><option value="auto"></option><option lang="fr" value="fr">Français</option><option lang="en" value="en">English</option></select>';
help.querySelector('h2').after(chooser);
const select = $('#language');
select.value = pref;

window.updateCityHUD = () => {
  originalUpdate();
  if (language() !== 'fr') return;
  const mode = $('#city-mode'),
    coords = $('#city-coords'),
    readout = $('#city-readout');
  mode.textContent = mode.textContent.includes('PAUSED') ? '[ PAUSE ] VILLE À L’ARRÊT' : '[ EN DIRECT ] À PIED';
  coords.textContent = coords.textContent.replace('SECTOR', 'SECTEUR').replace('SEED', 'GRAINE');
  readout.textContent = readout.textContent.replace('FPS', 'I/S');
};
const stage = document.querySelector('canvas#city-canvas');
const editions = versions(1, (dialog) => {
  if (!help.hidden) return;
  document.exitPointerLock?.();
  const playing = !window.cityDebug.snapshot().paused;
  if (playing) window.cityAction('pause');
  dialog.addEventListener(
    'close',
    () => {
      if (playing && window.cityDebug.snapshot().paused) window.cityAction('pause');
      stage.focus({ preventScroll: true });
    },
    { once: true },
  );
  dialog.showModal();
});
const translate = () => {
  document.documentElement.lang = language();
  document.querySelector('meta[name="description"]').content = tr(
    'Neon District V1. Parcours la première ville en caractères ASCII et compare-la à la version 3D.',
    'Neon District V1. Explore the original walkable ASCII city and compare it with the 3D edition.',
  );
  $('.city-head .city-eyebrow').textContent = tr('PREMIÈRE ÉBAUCHE / ASCII', 'FIRST DRAFT / ASCII');
  chooser.querySelector('span').textContent = tr('Langue', 'Language');
  select.options[0].textContent = tr('Automatique', 'Automatic') + ' · ' + detect().toUpperCase();
  for (const update of bindings) update();
  window.updateCityHUD();
  editions.translate();
};
select.onchange = () => {
  pref = select.value;
  try {
    if (pref === 'auto') localStorage.removeItem(key);
    else localStorage.setItem(key, pref);
  } catch {}
  translate();
};
window.addEventListener('languagechange', translate);
translate();

// On small displays, keep the original help available without scrolling the canvas.
const helpButton = $('.city-tools [data-action=help]');
window.cityAction = (action) => {
  originalAction(action);
  if (action !== 'help') return;
  for (const el of document.querySelectorAll('.city-tools,#city-canvas')) el.inert = !help.hidden;
  if (!help.hidden) {
    help.scrollTop = 0;
    select.focus({ preventScroll: true });
  } else helpButton.focus({ preventScroll: true });
};
document.addEventListener('keydown', (e) => {
  if (e.target.closest('button,a,select') && ['Space', 'Enter'].includes(e.code)) e.stopPropagation();
  if (help.hidden) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    window.cityAction('help');
    return;
  }
  if (e.key === 'Tab') {
    e.preventDefault();
    (document.activeElement === select ? $('.city-close') : select).focus();
  }
  e.stopPropagation();
});

editions.ready();

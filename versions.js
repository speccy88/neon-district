// Both builds run locally. Only the active version creates a rendering context.
export function versions(active, open) {
  const base = new URL('./', import.meta.url);
  const project = 'https://github.com/speccy88/neon-district/tree/main/';
  const routes = [new URL('v1/', base).href, base.href];
  const code = ['v1-originale', 'dist'];
  const nav = document.createElement('div');
  nav.id = 'version-nav';
  nav.hidden = true;
  nav.setAttribute('role', 'navigation');
  const compare = document.createElement('dialog');
  compare.id = 'evolution';
  compare.setAttribute('aria-labelledby', 'evolution-title');
  document.body.append(nav, compare);

  const divider =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M8 5H3v14h5M16 5h5v14h-5M8 10l-2 2 2 2m8-4 2 2-2 2"/></svg>';
  const closeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
  const handle = '<svg viewBox="0 0 28 22" aria-hidden="true"><path d="m10 5-6 6 6 6m8-12 6 6-6 6"/></svg>';
  nav.innerHTML =
    routes
      .map(
        (to, i) =>
          `<a href="${to}" data-edition="${i + 1}" ${active === i + 1 ? 'aria-current="page"' : ''}>V${i + 1} <span></span></a>`,
      )
      .join('') + `<button type="button" id="compare" aria-haspopup="dialog">${divider}<span></span></button>`;
  compare.innerHTML = `<header><h2 id="evolution-title"></h2><button class="close" type="button">${closeIcon}</button></header>
    <div class="compare-frame">
      <img alt="" decoding="async" draggable="false" data-picture="2">
      <img alt="" decoding="async" draggable="false" data-picture="1">
      <span class="compare-mark first">V1</span><span class="compare-mark second">V2</span>
      <div class="compare-bar">${handle}</div>
      <input id="compare-slide" type="range" min="0" max="100" value="48" step="1" aria-describedby="compare-tip">
    </div>
    <p id="compare-tip"></p>
    <div class="compare-editions">${routes
      .map(
        (to, i) => `<section><h3><b>V${i + 1}</b> <span></span></h3><p></p>
     <div><a class="visit-build" href="${to}"><span></span>${arrow}</a><a class="see-code" href="${project + code[i]}" target="_blank" rel="noopener noreferrer"></a></div></section>`,
      )
      .join('')}</div>`;

  const range = compare.querySelector('input'),
    button = nav.querySelector('button');
  const txt = (fr, en) => (document.documentElement.lang.startsWith('fr') ? fr : en);
  const move = () => {
    const value = Number(range.value);
    compare.style.setProperty('--split', value + '%');
    compare.style.setProperty('--val', String(value));
    range.setAttribute('aria-valuetext', `V1 ${value} %, V2 ${100 - value} %`);
  };
  range.oninput = move;
  const translate = () => {
    const titles = [txt('Ébauche', 'First draft'), txt('Ville 3D', '3D city')];
    const descriptions = [
      txt(
        'Le premier moteur dessine les rues en caractères ASCII, mur par mur.',
        'The first engine draws the streets in ASCII, one wall at a time.',
      ),
      txt(
        'Les trains et les passants animent la ville. Alterne entre ASCII et 3D.',
        'Trains and pedestrians bring the city to life. Switch between ASCII and 3D.',
      ),
    ];
    nav.setAttribute('aria-label', txt('Versions de Neon District', 'Neon District versions'));
    nav.querySelectorAll('a span').forEach((span, i) => (span.textContent = titles[i]));
    button.querySelector('span').textContent = txt('Comparer', 'Compare');
    compare.querySelector('h2').textContent = txt('De la V1 à la V2', 'From V1 to V2');
    compare.querySelector('.close').setAttribute('aria-label', txt('Fermer', 'Close'));
    range.setAttribute(
      'aria-label',
      txt('Comparer la première ébauche et la ville 3D', 'Compare the first draft and the 3D city'),
    );
    compare.querySelector('#compare-tip').textContent = txt(
      'Glisse pour comparer les versions.',
      'Slide to compare both versions.',
    );
    compare.querySelectorAll('section').forEach((s, i) => {
      s.querySelector('h3 span').textContent = i
        ? txt('Version améliorée', 'Improved version')
        : txt('Première ébauche', 'First draft');
      s.querySelector('p').textContent = descriptions[i];
      s.querySelector('.visit-build span').textContent =
        (active === i + 1 ? txt('Reprendre', 'Resume') : txt('Explorer', 'Explore')) + ' V' + (i + 1);
      s.querySelector('.see-code').textContent = txt('Code source', 'Source code');
      s.querySelector('.see-code').setAttribute(
        'aria-label',
        txt('Code source de la V', 'Source code for V') + (i + 1) + ' · GitHub',
      );
    });
    move();
  };
  translate();
  const portrait = matchMedia('(max-width:600px) and (orientation:portrait)');
  const pictures = () => {
    for (const img of compare.querySelectorAll('[data-picture]')) {
      const mobile = portrait.matches;
      const href = new URL(`compare/view-${img.dataset.picture}${mobile ? '-tall' : ''}.webp`, base).href;
      if (img.src !== href) img.src = href;
    }
  };
  portrait.addEventListener('change', () => {
    if (compare.open) pictures();
  });
  const show = () => {
    if (compare.open) return;
    pictures();
    open(compare);
    if (compare.open) {
      compare.scrollTop = 0;
      range.focus({ preventScroll: true });
    }
  };
  button.onclick = show;
  nav.querySelector('[aria-current]').onclick = (e) => {
    e.preventDefault();
    show();
  };
  compare.querySelectorAll('.visit-build')[active - 1].onclick = (e) => {
    e.preventDefault();
    compare.close();
  };
  compare.querySelector('.close').onclick = () => compare.close();
  compare.addEventListener('keydown', (e) => {
    e.stopPropagation();
  });
  const requested = () => location.hash === '#comparer';
  compare.addEventListener('close', () => {
    if (requested()) history.replaceState(history.state, '', location.pathname + location.search);
  });
  const ready = () => {
    nav.hidden = false;
    if (requested()) show();
    window.addEventListener('hashchange', () => {
      if (requested()) show();
      else if (compare.open) compare.close();
    });
  };
  return { translate, ready };
}

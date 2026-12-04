const comparison = document.querySelector('.ssao-demo');
const stage = comparison.querySelector('[data-ssao-stage]');
const range = comparison.querySelector('input[type="range"]');
const position = comparison.querySelector('[data-ssao-position]');
const languageLink = document.querySelector('[data-ssao-language]');
const language = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'fr';

const french = {
  launch: 'Comparer les deux rendus',
  title: 'Comparer la scène avec et sans SSAO',
  intro: 'La géométrie, la caméra et l’éclairage direct sont identiques. Observe les zones où les objets touchent le sol et les espaces étroits entre les blocs.',
  without: 'Sans SSAO',
  with: 'Avec SSAO',
  label: 'Séparation des deux rendus',
  help: 'Glisse la séparation sur l’image ou utilise le curseur. Début affiche le rendu avec SSAO. Fin affiche le rendu sans SSAO.',
  method: 'Comment l’effet est calculé',
  explanation: 'Les deux rendus de cette démo sont précalculés. La passe SSAO utilise la profondeur et les normales des pixels voisins pour estimer la part de lumière ambiante bloquée. Le curseur révèle deux versions du même cadrage.',
};

if (language === 'fr') {
  document.querySelectorAll('[data-ssao-text]').forEach(element => {
    element.textContent = french[element.dataset.ssaoText];
  });
  document.querySelector('[data-ssao-text="launch"]').lang = 'fr';
  comparison.lang = 'fr';
  comparison.querySelector('[data-ssao-image]').alt =
    'Une sphère et quatre blocs sur un sol. Le SSAO assombrit les zones de contact et les espaces entre les blocs.';
  languageLink.href = '?lang=en#demo';
  languageLink.lang = 'en';
  languageLink.setAttribute('aria-label', 'View the demo in English');
  languageLink.textContent = 'EN';
}

const percent = new Intl.NumberFormat(language, { style: 'percent' });
const withoutLabel = comparison.querySelector('[data-ssao-text="without"]').textContent;
const withLabel = comparison.querySelector('[data-ssao-text="with"]').textContent;

function updateComparison() {
  const split = range.valueAsNumber;
  const left = percent.format(split / 100);
  const right = percent.format((100 - split) / 100);
  stage.style.setProperty('--ssao-split', split + '%');
  position.textContent = left + ' ' + withoutLabel + ' · ' + right + ' ' + withLabel;
  range.setAttribute('aria-valuetext', left + ' ' + withoutLabel + ', ' + right + ' ' + withLabel);
}

function setFromPointer(event) {
  const bounds = stage.getBoundingClientRect();
  range.value = Math.round((event.clientX - bounds.left) / bounds.width * 100);
  updateComparison();
}

stage.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  stage.setPointerCapture(event.pointerId);
  range.focus({ preventScroll: true });
  setFromPointer(event);
});
stage.addEventListener('pointermove', event => {
  if (stage.hasPointerCapture(event.pointerId)) setFromPointer(event);
});
stage.addEventListener('pointerup', event => {
  if (stage.hasPointerCapture(event.pointerId)) setFromPointer(event);
});

range.addEventListener('input', updateComparison);
updateComparison();
comparison.querySelector('[data-ssao-controls]').hidden = false;
stage.dataset.interactive = '';

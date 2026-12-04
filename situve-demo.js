import { detectCorners, rectify, validCorners } from './situve-vision.js';

const demo = document.querySelector('[data-situve-demo]');
const sourceStage = demo.querySelector('[data-source-stage]');
const sourceImage = sourceStage.querySelector('img');
const outline = sourceStage.querySelector('polygon');
const handles = [...sourceStage.querySelectorAll('button')];
const sample = demo.querySelector('select');
const detect = demo.querySelector('[data-detect]');
const status = demo.querySelector('[role="status"]');
const outputCanvas = demo.querySelector('canvas');
const outputContext = outputCanvas.getContext('2d');
const inputCanvas = document.createElement('canvas');
const inputContext = inputCanvas.getContext('2d', { willReadFrequently: true });
const fallback = demo.querySelector('[data-demo-fallback]');
const languageLink = document.querySelector('[data-demo-language]');

function keepDemoAnchor() {
  const destination = new URL(languageLink.href);
  destination.hash = location.hash === '#demo' ? '#demo' : '';
  languageLink.href = destination.href;
}

keepDemoAnchor();
window.addEventListener('hashchange', keepDemoAnchor);

if (inputContext && outputContext) {
  start();
} else {
  fallback.hidden = false;
}

function start() {
  const cornerNames = handles.map(handle => handle.getAttribute('aria-label'));
  const output = outputContext.createImageData(outputCanvas.width, outputCanvas.height);
  let input;
  let points = [];
  let selected = -1;
  let pendingFrame = 0;
  let loadVersion = 0;
  let drag = null;

  function announce(message) {
    status.textContent = demo.dataset[message];
  }

  function select(index) {
    selected = index;
    handles.forEach((handle, i) => handle.setAttribute('aria-pressed', String(i === index)));
  }

  function draw() {
    pendingFrame = 0;
    if (!input || !points.length) return;
    outline.setAttribute('points', points.map(({ x, y }) => x + ',' + y).join(' '));
    handles.forEach((handle, i) => {
      const { x, y } = points[i];
      handle.style.left = x / input.width * 100 + '%';
      handle.style.top = y / input.height * 100 + '%';
      handle.setAttribute('aria-label', cornerNames[i] + ' · X ' + Math.round(x) + ' px, Y ' + Math.round(y) + ' px');
      handle.hidden = false;
    });
    rectify(input, output, points);
    outputContext.putImageData(output, 0, 0);
  }

  function updateCorner(index, x, y) {
    const next = points.slice();
    next[index] = {
      x: Math.round(Math.max(8, Math.min(input.width - 9, x))),
      y: Math.round(Math.max(8, Math.min(input.height - 9, y))),
    };
    if (!validCorners(next, input.width, input.height)) return;
    if (next[index].x === points[index].x && next[index].y === points[index].y) return;
    points = next;
    if (!pendingFrame) pendingFrame = requestAnimationFrame(draw);
    announce('corrected');
  }

  function runDetection() {
    if (!input) return;
    cancelAnimationFrame(pendingFrame);
    const found = detectCorners(input);
    points = found ?? [[.25, .16], [.73, .16], [.73, .84], [.25, .84]]
      .map(([x, y]) => ({ x: x * input.width, y: y * input.height }));
    select(-1);
    draw();
    announce(found ? (sample.value === 'occluded' ? 'masked' : 'detected') : 'manual');
  }

  async function loadSample() {
    const version = ++loadVersion;
    cancelAnimationFrame(pendingFrame);
    pendingFrame = 0;
    input = null;
    points = [];
    drag = null;
    select(-1);
    detect.disabled = true;
    handles.forEach(handle => { handle.hidden = true; });
    outline.removeAttribute('points');
    outputContext.clearRect(0, 0, outputCanvas.width, outputCanvas.height);
    announce('loading');
    sourceImage.src = 'assets/situve-sample-' + sample.value + '.webp';
    try {
      await sourceImage.decode();
      if (version !== loadVersion) return;
      inputCanvas.width = sourceImage.naturalWidth;
      inputCanvas.height = sourceImage.naturalHeight;
      inputContext.drawImage(sourceImage, 0, 0);
      input = inputContext.getImageData(0, 0, inputCanvas.width, inputCanvas.height);
      detect.disabled = false;
      runDetection();
    } catch {
      if (version === loadVersion) announce('error');
    }
  }

  function coordinates(event) {
    const bounds = sourceImage.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) / bounds.width * input.width,
      y: (event.clientY - bounds.top) / bounds.height * input.height,
    };
  }

  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  handles.forEach((handle, index) => {
    handle.addEventListener('click', () => select(index));
    handle.addEventListener('keydown', event => {
      if (!input || !arrows[event.key]) return;
      event.preventDefault();
      select(index);
      const [x, y] = arrows[event.key];
      const step = event.shiftKey ? 10 : 2;
      updateCorner(index, points[index].x + x * step, points[index].y + y * step);
    });
    handle.addEventListener('pointerdown', event => {
      if (!input || event.button !== 0 || drag) return;
      select(index);
      const { x, y } = coordinates(event);
      drag = { id: event.pointerId, offsetX: points[index].x - x, offsetY: points[index].y - y };
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener('pointermove', event => {
      if (!input || drag?.id !== event.pointerId) return;
      const { x, y } = coordinates(event);
      updateCorner(index, x + drag.offsetX, y + drag.offsetY);
    });
    handle.addEventListener('lostpointercapture', event => {
      if (drag?.id === event.pointerId) drag = null;
    });
  });
  sourceStage.addEventListener('click', event => {
    if (!input || selected < 0 || event.target.closest('button')) return;
    const { x, y } = coordinates(event);
    updateCorner(selected, x, y);
  });
  detect.addEventListener('click', runDetection);
  sample.addEventListener('change', loadSample);
  sample.disabled = false;
  loadSample();
}

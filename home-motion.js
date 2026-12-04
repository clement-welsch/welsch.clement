const hero = document.querySelector('[data-motion-hero]');
const canvas = hero.querySelector('canvas');
const context = canvas.getContext('2d');
const caption = hero.querySelector('[data-motion-stage]');
const toggle = document.querySelector('[data-motion-toggle]');
const previews = [...document.querySelectorAll('[data-motion-gif]')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const visible = new Set();

let preference;
try {
  preference = sessionStorage.getItem('portfolio-motion');
} catch {
  // The system preference still works when storage is unavailable.
}

let frame = 0;
let elapsed = 0;
let lastFrame = 0;
let activeScene = '';
const sceneDuration = 4400;

const tau = Math.PI * 2;
const mesh = Array.from({ length: 28 }, (_, slice) => {
  const u = slice * tau / 28;
  return Array.from({ length: 12 }, (_, ring) => {
    const v = ring * tau / 12;
    const radius = 73 + 29 * Math.cos(v);
    return [radius * Math.cos(u), radius * Math.sin(u), 29 * Math.sin(v)];
  });
});

function drawMesh(time) {
  const angle = .62 + time * .00058;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const projected = mesh.map(slice => slice.map(([x, y, z]) => {
    const horizontal = x * cos - z * sin;
    const depth = z * cos + x * sin;
    const vertical = y * .72 - depth * .69;
    const scale = 285 / (285 - depth * .72 - y * .32);
    return [200 + horizontal * scale, 148 + vertical * scale, depth];
  }));
  projected.forEach((slice, i) => slice.forEach(([x, y, depth], j) => {
    const cross = slice[(j + 1) % slice.length];
    const along = projected[(i + 1) % projected.length][j];
    context.strokeStyle = depth > 0 ? '#a0ebbb' : '#417f68';
    context.lineWidth = depth > 0 ? 1.15 : .65;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(cross[0], cross[1]);
    context.moveTo(x, y);
    context.lineTo(along[0], along[1]);
    context.stroke();
  }));
}

function drawParticles(time) {
  const seconds = time / 1000;
  const opacity = context.globalAlpha;
  for (let i = 0; i < 72; i++) {
    const age = (seconds * .46 + i * .618034) % 1;
    const angle = i * 2.39996 + seconds * .26;
    const distance = 14 + age * (76 + i % 23);
    const x = 200 + Math.cos(angle) * distance * 1.36;
    const y = 155 + Math.sin(angle) * distance * .84 - 32 * age;
    context.globalAlpha = opacity * ((1 - age) * .75 + .10);
    context.fillStyle = i % 5 === 0 ? '#f5cb91' : '#a0ebbb';
    context.beginPath();
    context.arc(x, y, 1 + (1 - age) * 2.5, 0, tau);
    context.fill();
  }
  context.globalAlpha = opacity;
}

function drawEdges(time) {
  const points = [[120, 77], [257, 58], [282, 200], [100, 222]];
  context.beginPath();
  points.forEach(([x, y], i) => i ? context.lineTo(x, y) : context.moveTo(x, y));
  context.closePath();
  context.fillStyle = '#294e3f';
  context.fill();
  context.strokeStyle = '#9cecc0';
  context.lineWidth = 2;
  context.stroke();
  context.strokeStyle = '#50856e';
  for (let i = 0; i < 5; i++) {
    context.beginPath();
    context.moveTo(132 - i * 2, 108 + i * 18);
    context.lineTo(239 + i * 3, 92 + i * 18);
    context.stroke();
  }
  context.fillStyle = '#a0ebbb';
  points.forEach(([x, y]) => context.fillRect(x - 4, y - 4, 8, 8));
  const y = 62 + time / sceneDuration * 160;
  context.strokeStyle = '#f5cb91';
  context.beginPath();
  context.moveTo(87, y);
  context.lineTo(302, y);
  context.stroke();
}

const scenes = [
  { key: 'rendering', draw: drawMesh },
  { key: 'particles', draw: drawParticles },
  { key: 'vision', draw: drawEdges },
];

function draw(time) {
  const scene = scenes[Math.floor(time / sceneDuration) % scenes.length];
  const phase = time % sceneDuration;
  context.fillStyle = '#142a23';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = '#223d32';
  context.lineWidth = 1;
  context.beginPath();
  for (let x = 20; x < canvas.width; x += 20) {
    context.moveTo(x + .5, 0);
    context.lineTo(x + .5, canvas.height);
  }
  for (let y = 20; y < canvas.height; y += 20) {
    context.moveTo(0, y + .5);
    context.lineTo(canvas.width, y + .5);
  }
  context.stroke();
  context.globalAlpha = time === 0 ? 1 : .24 + .76 * Math.min(1, phase / 260, (sceneDuration - phase) / 260);
  scene.draw(phase);
  context.globalAlpha = 1;

  if (scene.key !== activeScene) {
    activeScene = scene.key;
    caption.textContent = caption.dataset[activeScene];
  }
}

function tick(timestamp) {
  if (lastFrame) elapsed += timestamp - lastFrame;
  lastFrame = timestamp;
  draw(elapsed);
  frame = requestAnimationFrame(tick);
}

function motionEnabled() {
  return preference === undefined || preference === null
    ? !reducedMotion.matches
    : preference === 'on';
}

function syncMotion() {
  const enabled = motionEnabled();
  document.documentElement.toggleAttribute('data-home-motion', enabled);
  const running = enabled && !document.hidden;
  toggle.textContent = enabled ? toggle.dataset.pause : toggle.dataset.play;
  const drawHero = context && running && visible.has(hero);
  if (drawHero && !frame) {
    frame = requestAnimationFrame(tick);
  } else if (!drawHero && frame) {
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
  }
  previews.forEach(image => {
    const currentSource = running && visible.has(image) ? image.dataset.motionGif : image.dataset.motionStill;
    if (image.getAttribute('src') !== currentSource) image.setAttribute('src', currentSource);
  });
}

previews.forEach(image => { image.dataset.motionStill = image.getAttribute('src'); });

if (context) {
  draw(0);
  hero.dataset.motionReady = '';
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) visible.add(target);
      else visible.delete(target);
    });
    syncMotion();
  }, { threshold: .12 });
  [hero, ...previews].forEach(target => observer.observe(target));
} else {
  [hero, ...previews].forEach(target => visible.add(target));
}

toggle.addEventListener('click', () => {
  preference = motionEnabled() ? 'off' : 'on';
  try {
    sessionStorage.setItem('portfolio-motion', preference);
  } catch {
    // The control still applies to this page.
  }
  syncMotion();
});
reducedMotion.addEventListener('change', syncMotion);
document.addEventListener('visibilitychange', syncMotion);
toggle.hidden = false;
syncMotion();

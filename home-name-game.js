export const attemptLimit = 12;
export const roundDuration = 20_000;
const countdownDuration = 3_000;
const signalDuration = 700;
const feedbackDuration = 450;
const scoresKey = 'portfolio-reflex-scores';

export function letterKey(value) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

export class ReflexRound {
  constructor(now, keys, random = Math.random) {
    this.keys = keys;
    this.random = random;
    this.phase = 'countdown';
    this.phaseEndsAt = now + countdownDuration;
    this.endsAt = Infinity;
    this.attempts = 0;
    this.reactions = [];
    this.previousTarget = null;
    this.target = null;
    this.feedback = null;
  }

  waitForSignal(now) {
    this.phase = 'waiting';
    this.phaseEndsAt = now + 300 + Math.floor(this.random() * 401);
    this.feedback = null;
  }

  showSignal(now) {
    const choices = this.keys
      .map((key, index) => key !== this.keys[this.previousTarget] ? index : -1)
      .filter(index => index !== -1);
    this.target = choices[Math.floor(this.random() * choices.length)];
    this.previousTarget = this.target;
    this.targetSince = now;
    this.phase = 'signal';
    this.phaseEndsAt = now + signalDuration;
  }

  settle(now, kind, reaction = null) {
    this.attempts++;
    if (kind === 'hit') this.reactions.push(reaction);
    this.feedback = { kind, target: this.target, reaction };
    this.target = null;
    this.phase = this.attempts === attemptLimit ? 'complete' : 'feedback';
    this.phaseEndsAt = now + feedbackDuration;
  }

  advance(now) {
    if (this.phase === 'complete') return;
    if (now >= this.endsAt) {
      this.phase = 'complete';
      this.target = null;
      this.feedback = null;
      return;
    }
    if (now < this.phaseEndsAt) return;

    switch (this.phase) {
      case 'countdown':
        this.endsAt = now + roundDuration;
        this.waitForSignal(now);
        break;
      case 'waiting':
        this.showSignal(now);
        break;
      case 'signal':
        this.settle(now, 'expired');
        break;
      case 'feedback':
        this.waitForSignal(now);
        break;
    }
  }

  answer(now, guess) {
    if (now >= this.endsAt || (this.phase === 'signal' && now >= this.phaseEndsAt)) {
      this.advance(now);
    } else if (this.phase === 'waiting') {
      this.settle(now, 'early');
    } else if (this.phase === 'signal') {
      const match = guess === this.target || guess === this.keys[this.target];
      if (match) this.settle(now, 'hit', Math.round(now - this.targetSince));
      else this.settle(now, 'wrong');
    }
  }

  get score() {
    const sorted = [...this.reactions].sort((a, b) => a - b);
    if (!sorted.length) return { hits: 0, median: null };
    const middle = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
    return { hits: sorted.length, median };
  }
}

export function parseScore(score) {
  if (!Number.isInteger(score?.hits) || score.hits < 0 || score.hits > attemptLimit) return null;
  if (score.hits === 0) return { hits: 0, median: null };
  if (!Number.isFinite(score.median) || score.median < 0 || score.median > signalDuration) return null;
  return { hits: score.hits, median: score.median };
}

export function beatsScore(candidate, current) {
  return candidate && (!current || candidate.hits > current.hits ||
    (candidate.hits === current.hits && candidate.median !== null && candidate.median < current.median));
}

function initGame(game) {
  const heading = game.querySelector('[data-name-heading]');
  const board = game.querySelector('[data-game-board]');
  const letterGrid = game.querySelector('[data-game-letters]');
  const controls = game.querySelector('[data-game-controls]');
  const toggle = game.querySelector('[data-game-toggle]');
  const help = game.querySelector('[data-game-help]');
  const countdown = game.querySelector('[data-game-countdown]');
  const time = game.querySelector('[data-game-time]');
  const score = game.querySelector('[data-game-score]');
  const feedback = game.querySelector('[data-game-feedback]');
  const feedbackLabel = game.querySelector('[data-game-feedback-label]');
  const feedbackTime = game.querySelector('[data-game-feedback-time]');
  const announcement = game.querySelector('[data-game-announcement]');
  const result = game.querySelector('[data-game-result]');
  const scoreHistory = game.querySelector('[data-game-scores]');
  const latestScore = game.querySelector('[data-game-latest]');
  const bestScore = game.querySelector('[data-game-best]');
  const copy = game.dataset;
  const format = new Intl.NumberFormat(document.documentElement.lang);
  const hitsText = hits => format.format(hits) + '/' + attemptLimit;
  const msText = ms => format.format(ms) + ' ms';
  const letters = [];
  let round = null;
  let clock = 0;
  let boardTimer = 0;
  let displayedPhase;
  let scores = readScores() ?? { latest: null, best: null };

  function readScores() {
    try {
      const stored = JSON.parse(localStorage.getItem(scoresKey));
      return { latest: parseScore(stored?.latest), best: parseScore(stored?.best) };
    } catch {
      return null;
    }
  }

  function showScores() {
    function display(entry) {
      if (!entry) return '—';
      return hitsText(entry.hits) + ' · ' + (entry.median === null ? '—' : msText(entry.median));
    }
    latestScore.textContent = display(scores.latest);
    bestScore.textContent = display(scores.best);
  }

  function saveRound(latest) {
    const storedBest = readScores()?.best;
    const best = beatsScore(storedBest, scores.best) ? storedBest : scores.best;
    scores = { latest, best: beatsScore(latest, best) ? latest : best };
    try {
      localStorage.setItem(scoresKey, JSON.stringify(scores));
    } catch {
      // The scores remain visible for this visit when storage is unavailable.
    }
    showScores();
  }

  const words = [...heading.querySelectorAll('.name-game-word')];
  words.forEach((word, wordIndex) => {
    const line = document.createElement('span');
    line.className = 'name-game-line';
    for (const character of word.textContent) {
      const button = document.createElement('button');
      const index = letters.length;
      button.type = 'button';
      button.className = 'name-letter';
      button.textContent = character;
      button.addEventListener('click', () => submit(index));
      letters.push(button);
      line.append(button);
    }
    if (wordIndex === words.length - 1) {
      const dot = document.createElement('span');
      dot.className = 'name-dot';
      dot.textContent = '.';
      dot.setAttribute('aria-hidden', 'true');
      line.append(dot);
    }
    letterGrid.append(line);
  });
  const keys = letters.map(button => letterKey(button.textContent));

  function showFeedback(outcome) {
    board.querySelector('.name-letter[data-feedback]')?.removeAttribute('data-feedback');
    const kind = outcome?.kind ?? '';
    feedback.dataset.feedback = kind;
    if (outcome?.target != null) letters[outcome.target].dataset.feedback = kind;
    feedbackLabel.textContent = kind === 'hit' ? '+1' : copy[kind] ?? '';
    feedbackTime.textContent = kind === 'hit' ? msText(outcome.reaction) : '';
    return [feedbackLabel.textContent, feedbackTime.textContent].filter(Boolean).join(' · ');
  }

  function showPhase() {
    displayedPhase = round.phase;
    board.querySelector('[aria-current]')?.removeAttribute('aria-current');
    countdown.hidden = round.phase !== 'countdown';
    const message = showFeedback(round.feedback);
    if (round.target !== null) {
      const target = letters[round.target];
      target.setAttribute('aria-current', 'true');
      announcement.textContent = copy.target + ' · ' + target.textContent;
    } else {
      announcement.textContent = round.phase === 'countdown' ? copy.ready : message;
    }
  }

  function hideBoard() {
    board.hidden = true;
    heading.classList.remove('sr-only');
  }

  function finish(cancelled = false) {
    clearTimeout(clock);
    const { score: finalScore, feedback: outcome } = round;
    round = null;
    board.querySelector('[aria-current]')?.removeAttribute('aria-current');
    countdown.hidden = true;
    announcement.textContent = '';
    toggle.textContent = copy.replay;
    if (board.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    help.hidden = !cancelled;
    scoreHistory.hidden = false;

    if (cancelled) {
      hideBoard();
      result.textContent = copy.cancelled;
      return;
    }

    saveRound(finalScore);
    const median = finalScore.median === null ? '—' : msText(finalScore.median);
    result.textContent = copy.complete + ' · ' + copy.score + ' ' + hitsText(finalScore.hits) +
      ' · ' + copy.median + ' ' + median;

    if (outcome?.kind === 'hit') {
      showFeedback(outcome);
      letterGrid.inert = true;
      boardTimer = setTimeout(hideBoard, feedbackDuration);
    } else {
      hideBoard();
    }
  }

  function refresh() {
    clearTimeout(clock);
    const now = performance.now();
    round.advance(now);

    const remaining = Math.min(roundDuration, Math.max(0, round.endsAt - now));
    time.textContent = format.format(Math.ceil(remaining / 1000)) + ' s';
    score.textContent = hitsText(round.reactions.length);
    if (round.phase === 'complete') {
      finish();
      return;
    }

    if (displayedPhase !== round.phase) showPhase();
    if (round.phase === 'countdown') {
      countdown.textContent = format.format(Math.ceil((round.phaseEndsAt - now) / 1000));
    }
    const next = Math.min(100, round.phaseEndsAt - now, round.endsAt - now);
    clock = setTimeout(refresh, Math.max(1, next));
  }

  function submit(guess) {
    if (!round) return;
    round.answer(performance.now(), guess);
    refresh();
  }

  function start() {
    clearTimeout(boardTimer);
    displayedPhase = null;
    result.textContent = '';
    heading.classList.add('sr-only');
    board.hidden = false;
    letterGrid.inert = false;
    help.hidden = true;
    scoreHistory.hidden = true;
    toggle.textContent = copy.stop;
    board.focus({ preventScroll: true });
    round = new ReflexRound(performance.now(), keys);
    refresh();
  }

  function stop() {
    round.advance(performance.now());
    finish(round.phase !== 'complete');
  }

  toggle.addEventListener('click', () => {
    if (round) stop();
    else start();
  });
  game.addEventListener('keydown', event => {
    if (event.repeat) {
      if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
      return;
    }
    if (!round || event.isComposing || event.metaKey) return;
    if ((event.ctrlKey || event.altKey) && !event.getModifierState('AltGraph')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      stop();
      return;
    }
    const key = letterKey(event.key);
    if (!/^\p{L}$/u.test(key)) return;
    event.preventDefault();
    submit(key);
  });

  window.addEventListener('storage', event => {
    if (event.key !== scoresKey && event.key !== null) return;
    scores = readScores() ?? scores;
    showScores();
  });
  showScores();
  controls.hidden = false;
}

if (typeof document !== 'undefined') initGame(document.querySelector('[data-name-game]'));

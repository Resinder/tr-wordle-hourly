import { ANSWERS, GUESSES } from './words.js';
import {
  HOUR, LENGTH, TRIES, addGame, hourOf, isOver, isWon, keyMarks, letter, lower, noStats, score, shareText, wordAt,
} from './game.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ROWS = ['ERTYUIOPĞÜ', 'ASDFGHJKLŞİ', '⏎ZCVBNMÖÇ⌫'];
const MARKS = { full: 'yerinde', half: 'başka yerde', none: 'yok' };

// What the device keeps. Without storage (blocked, full) the game still plays.
function load(name, otherwise) {
  try {
    return JSON.parse(localStorage.getItem(`saatlik-kelime-${name}`)) ?? otherwise;
  } catch {
    return otherwise;
  }
}
function save(name, value) {
  try {
    localStorage.setItem(`saatlik-kelime-${name}`, JSON.stringify(value));
  } catch { /* see load */ }
}

const newGame = () => {
  const hour = hourOf(Date.now());
  return { hour, word: wordAt(hour, ANSWERS), guesses: [] };
};

// A game in progress outlives its hour; a finished one stays until its hour is over.
let game = load('game', null);
if (!game || (isOver(game) && game.hour !== hourOf(Date.now()))) game = newGame();
let draft = '';
let endTimer, sayTimer;

// The page's parts, built once
const tiles = Array.from({ length: TRIES }, (_, r) => {
  const row = document.createElement('div');
  row.className = 'row';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', `${r + 1}. tahmin`);
  $('board').append(row);
  return Array.from({ length: LENGTH }, (_, i) => {
    const tile = document.createElement('div');
    tile.setAttribute('role', 'img');
    tile.style.setProperty('--i', i);
    row.append(tile);
    return tile;
  });
});

const keys = {};
for (const letters of ROWS) {
  const row = document.createElement('div');
  for (const l of letters) {
    const key = document.createElement('button');
    key.type = 'button';
    key.textContent = { '⏎': 'Gir', '⌫': 'Sil' }[l] ?? l;
    key.dataset.key = { '⏎': 'Enter', '⌫': 'Backspace' }[l] ?? l;
    if (letter(l)) keys[l] = key;
    row.append(key);
  }
  $('keys').append(row);
}

for (let minute = 0; minute < 60; minute++) {
  const tick = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  tick.setAttribute('transform', `rotate(${minute * 6})`);
  tick.setAttribute('y1', -96);
  tick.setAttribute('y2', minute % 5 ? -86 : -76);
  tick.style.setProperty('--i', minute);
  if (minute % 5 === 0) tick.classList.add('five');
  $('dial').append(tick);
}

/** Draws the board and the keys from the game; everything that moves is a class the style sheet knows. */
function draw() {
  tiles.forEach((row, r) => {
    const guess = game.guesses[r];
    const text = guess ?? (r === game.guesses.length ? draft : '');
    const marks = guess && score(guess, game.word);
    row.forEach((tile, i) => {
      const l = text[i] ?? '';
      tile.textContent = l;
      tile.className = `tile ${marks ? marks[i] : l && 'typed'}`;
      tile.setAttribute('aria-label', l ? (marks ? `${l}, ${MARKS[marks[i]]}` : l) : 'boş');
    });
  });
  const known = keyMarks(game.guesses, game.word);
  for (const [l, key] of Object.entries(keys)) {
    key.className = known[l] ?? '';
    if (known[l]) key.setAttribute('aria-label', `${l}, ${MARKS[known[l]]}`);
    else key.removeAttribute('aria-label');
  }
}

function say(text) {
  clearTimeout(sayTimer);
  $('say').textContent = text;
  $('line').classList.toggle('saying', !!text);
  if (text) sayTimer = setTimeout(say, 2600, '');
}

/** Plays a row's movement again from its start. */
function move(row, name) {
  row.classList.remove(name);
  void row.offsetWidth;
  row.classList.add(name);
}

function press(key) {
  if (isOver(game)) return;
  const row = $('board').children[game.guesses.length];
  if (key === 'Enter') return guess(row);
  const l = letter(key);
  if (key === 'Backspace') draft = draft.slice(0, -1);
  else if (l && draft.length < LENGTH) draft += l;
  else return;
  draw();
}

function guess(row) {
  const problem = draft.length < LENGTH ? 'Beş harf gerekli' : !GUESSES.has(lower(draft)) && `${draft} sözlükte yok`;
  if (problem) {
    say(problem);
    return move(row, 'refused');
  }
  game.guesses.push(draft);
  draft = '';
  save('game', game);
  say('');
  draw();
  move(row, 'turning');
  const last = game.guesses.at(-1);
  $('live').textContent = `${game.guesses.length}. tahmin: ${score(last, game.word).map((m, i) => `${last[i]} ${MARKS[m]}`).join(', ')}`;
  if (!isOver(game)) return;
  save('stats', addGame(load('stats', noStats()), game));
  if (isWon(game)) {
    row.classList.add('won');
    move($('dial'), 'won');
  }
  endTimer = setTimeout(showEnd, calm.matches ? 0 : isWon(game) ? 2100 : 1100, true);
}

function showEnd(live) {
  const won = isWon(game);
  const hadFocus = $('keys').contains(document.activeElement);
  $('verdict').textContent = won ? `${game.guesses.length}. tahminde buldun` : `Kelime buydu: ${game.word}`;
  $('keys').hidden = true;
  $('end').hidden = false;
  $('end').classList.toggle('arriving', !!live);
  if (live) $('live').textContent = won ? `Buldun: ${game.word}` : `Bitti. Kelime buydu: ${game.word}`;
  if (hadFocus) $('verdict').focus();
  tick();
}

function start(next) {
  clearTimeout(endTimer);
  const hadFocus = document.activeElement?.closest('#end, #fresh');
  game = next;
  draft = '';
  for (const el of [...$('board').children, $('dial')]) el.classList.remove('turning', 'won', 'refused');
  $('keys').hidden = false;
  $('end').hidden = true;
  draw();
  tick();
  if (hadFocus) $('board').focus();
}

/** Once a second: the countdown, and what the full hour changes. */
function tick() {
  const now = Date.now();
  const left = Math.ceil((HOUR - (now % HOUR)) / 1000);
  $('left').textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
  const minute = Math.floor((now % HOUR) / 60_000);
  [...$('dial').children].forEach((line, i) => {
    line.classList.toggle('gone', i < minute);
    line.classList.toggle('now', i === minute);
  });

  const isNew = game.hour !== hourOf(now);
  if (isNew && !game.guesses.length && !draft) {
    start(newGame());
    say('Yeni saat, yeni kelime');
    return;
  }
  $('fresh').hidden = !isNew || isOver(game);
  $('end').querySelector('.next').hidden = !isNew;
  $('again').textContent = isNew ? 'Yeni saatin kelimesi hazır.' : `Yeni kelime ${$('left').textContent} sonra.`;
}

function showStats() {
  const stats = load('stats', noStats());
  const rate = stats.played ? Math.round((100 * stats.won) / stats.played) : 0;
  const totals = [['oyun', stats.played], ['bulunan', `%${rate}`], ['üst üste', stats.streak], ['en uzun seri', stats.best]];
  $('totals').replaceChildren(...totals.map(([name, value]) => {
    const pair = document.createElement('div');
    pair.append(Object.assign(document.createElement('dt'), { textContent: name }));
    pair.append(Object.assign(document.createElement('dd'), { textContent: value }));
    return pair;
  }));
  const most = Math.max(1, ...stats.tries);
  $('tries').replaceChildren(...stats.tries.map((n, i) => {
    const bar = Object.assign(document.createElement('span'), { textContent: n });
    bar.style.setProperty('--part', n / most);
    const item = document.createElement('li');
    item.classList.toggle('last', isWon(game) && i === game.guesses.length - 1);
    item.append(bar);
    return item;
  }));
}

async function share() {
  const text = shareText(game, location.origin + location.pathname);
  // A phone has its own sheet for sharing; a computer gets the text to paste.
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      return await navigator.share({ text });
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    say('Sonuç kopyalandı');
  } catch {
    say('Kopyalanamadı, tarayıcı izin vermedi');
  }
}

document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
  // Enter on a focused button presses that button.
  if (event.key === 'Enter' && event.target.closest('button')) return;
  // Someone who types letters means the guess with Enter, not the button used last.
  if (letter(event.key) && event.target.closest('button')) $('board').focus();
  press(event.key);
});
// A tap must not leave the focus on a key: the next Enter would press it again.
$('keys').addEventListener('mousedown', event => event.preventDefault());
$('keys').addEventListener('click', event => {
  const key = event.target.closest('button');
  if (key) press(key.dataset.key);
});
for (const button of document.querySelectorAll('.next')) button.addEventListener('click', () => start(newGame()));
for (const button of document.querySelectorAll('[data-open]')) {
  button.addEventListener('click', () => {
    if (button.dataset.open === 'stats') showStats();
    $(button.dataset.open).showModal();
  });
}
$('share').addEventListener('click', share);
document.addEventListener('visibilitychange', tick);

draw();
if (isOver(game)) showEnd();
tick();
setInterval(tick, 1000);

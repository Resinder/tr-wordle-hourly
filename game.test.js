import test from 'node:test';
import assert from 'node:assert/strict';
import { ANSWERS, GUESSES } from './words.js';
import { HOUR, addGame, hourOf, isOver, keyMarks, letter, lower, noStats, score, shareText, upper, wordAt } from './game.js';

const marks = (guess, word) => score(guess, word).map(mark => mark[0]).join('');

test('scoring: a letter counts as often as the word has it', () => {
  assert.equal(marks('KALEM', 'KALEM'), 'fffff');
  assert.equal(marks('ARABA', 'KALEM'), 'hnnnn'); // one A in the word: only the first is marked
  assert.equal(marks('ARABA', 'SALAK'), 'hnhnn'); // two A's, both elsewhere; the third is not marked
  assert.equal(marks('KAKAO', 'BAKIR'), 'nffnn'); // the right place takes the letter before an earlier one does
  assert.equal(marks('TETİK', 'KİTAP'), 'nnfhh');
});

test('Turkish letters: ı/I and i/İ stay apart', () => {
  assert.equal(letter('i'), 'İ');
  assert.equal(letter('ı'), 'I');
  assert.equal(letter('I'), 'I');
  assert.equal(letter('ş'), 'Ş');
  for (const key of ['q', 'w', 'x', 'â', '1', ' ', 'Enter', 'F5']) assert.equal(letter(key), '');
  assert.equal(upper('ılık'), 'ILIK');
  assert.equal(lower('İĞNE'), 'iğne');
  assert.equal(marks('SINIR', 'SİNİR'), 'fnfnf');
});

test('the hour chooses the word, the same for everyone', () => {
  const at = Date.UTC(2026, 11, 31, 21);
  assert.equal(hourOf(at), hourOf(at + HOUR - 1));
  assert.equal(hourOf(at + HOUR), hourOf(at) + 1);
  assert.equal(hourOf(Date.parse('2027-01-01T00:30:00+03:00')), hourOf(at));
  const cycle = Array.from({ length: ANSWERS.length }, (_, i) => wordAt(hourOf(at) + i, ANSWERS));
  assert.equal(new Set(cycle).size, ANSWERS.length);
  assert.equal(wordAt(hourOf(at) + ANSWERS.length, ANSWERS), cycle[0]);
});

test('the lists: five Turkish letters each, every answer can be guessed', () => {
  for (const word of GUESSES) assert.ok(word.length === 5 && [...word].every(letter) && lower(upper(word)) === word, word);
  assert.equal(new Set(ANSWERS).size, ANSWERS.length);
  for (const word of ANSWERS) assert.ok(GUESSES.has(word), word);
  for (const word of ['abbas', 'abhaz']) assert.ok(!ANSWERS.includes(word) && GUESSES.has(word));
});

test('a key never loses what is known about it', () => {
  assert.equal(keyMarks(['KALEM', 'ARABA'], 'BAKIR').A, 'full');
  assert.equal(keyMarks(['ARABA'], 'LİMAN').A, 'half'); // the later A's of the same guess are 'none'
  assert.equal(keyMarks(['KİRAZ', 'ABONE'], 'SABUN').A, 'half');
});

test('statistics: an hour counts once, a loss ends the streak', () => {
  const won = addGame(noStats(), { hour: 1, word: 'KALEM', guesses: ['ARABA', 'KALEM'] });
  assert.deepEqual(won, { played: 1, won: 1, streak: 1, best: 1, tries: [0, 1, 0, 0, 0, 0], hour: 1 });
  assert.equal(addGame(won, { hour: 1, word: 'KALEM', guesses: ['KALEM'] }), won);
  const lost = { hour: 2, word: 'KALEM', guesses: Array(6).fill('ARABA') };
  assert.ok(isOver(lost));
  assert.deepEqual(addGame(won, lost), { ...won, played: 2, streak: 0, hour: 2 });
});

test('the shared text does not give the word away', () => {
  const text = shareText({ hour: hourOf(Date.UTC(2026, 11, 31, 19)), word: 'KALEM', guesses: ['LİMAN', 'KALEM'] }, 'https://example.org/');
  assert.match(text, /^Saatlik Kelime, 31 Aralık 22:00\n2\/6\n/);
  assert.match(text, /◐ ○ ◐ ◐ ○\n● ● ● ● ●/);
  assert.doesNotMatch(text, /KALEM|LİMAN/);
});

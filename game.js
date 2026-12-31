// The rules, without the page: script.js draws them, game.test.js checks them.
export const LENGTH = 5;
export const TRIES = 6;
export const HOUR = 3_600_000;

export const upper = text => text.toLocaleUpperCase('tr');
export const lower = text => text.toLocaleLowerCase('tr');

/** The letter a key press stands for ('i' is İ, 'ı' is I), or '' when it is none of the 29. */
export function letter(key) {
  const up = upper(key);
  return /^[ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ]$/.test(up) ? up : '';
}

export const hourOf = ms => Math.floor(ms / HOUR);

/** The same word for everyone in the same hour; the list is played through before it repeats. */
export const wordAt = (hour, answers) => upper(answers[hour % answers.length]);

/** 'full': right place, 'half': elsewhere in the word, 'none'. A letter counts as often as the word has it. */
export function score(guess, word) {
  const left = [...word];
  const marks = [...guess].map((l, i) => (l === word[i] ? ((left[i] = ''), 'full') : 'none'));
  return marks.map((mark, i) => {
    const at = mark === 'full' ? -1 : left.indexOf(guess[i]);
    if (at < 0) return mark;
    left[at] = '';
    return 'half';
  });
}

/** The best mark each letter has had: what is known of a letter never gets worse. */
export function keyMarks(guesses, word) {
  const rank = ['none', 'half', 'full'];
  const best = {};
  for (const guess of guesses) {
    score(guess, word).forEach((mark, i) => {
      if (rank.indexOf(mark) > rank.indexOf(best[guess[i]])) best[guess[i]] = mark;
    });
  }
  return best;
}

export const isWon = ({ word, guesses }) => guesses.at(-1) === word;
export const isOver = game => isWon(game) || game.guesses.length >= TRIES;

export const noStats = () => ({ played: 0, won: 0, streak: 0, best: 0, tries: Array(TRIES).fill(0), hour: null });

/** Adds a finished game; the same hour counts once (two tabs, a reload). */
export function addGame(stats, game) {
  if (stats.hour === game.hour) return stats;
  const won = isWon(game);
  const streak = won ? stats.streak + 1 : 0;
  return {
    played: stats.played + 1,
    won: stats.won + won,
    streak,
    best: Math.max(stats.best, streak),
    tries: stats.tries.map((n, i) => n + (won && i === game.guesses.length - 1)),
    hour: game.hour,
  };
}

/** The result without the word or its letters. */
export function shareText(game, url) {
  const when = new Date(game.hour * HOUR).toLocaleString('tr-TR', {
    timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
  });
  const sign = { full: '●', half: '◐', none: '○' };
  const rows = game.guesses.map(guess => score(guess, game.word).map(mark => sign[mark]).join(' '));
  return [`Saatlik Kelime, ${when}`, `${isWon(game) ? game.guesses.length : 'X'}/${TRIES}`, '', ...rows, '', url].join('\n');
}

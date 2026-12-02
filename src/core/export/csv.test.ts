import { describe, expect, it } from 'vitest';
import { parseCsv } from '../../../tests/support/csv';
import {
  formatDecimal,
  guardFormula,
  joinList,
  joinSongs,
  splitList,
  splitSongs,
  toCsv,
  unguardFormula,
} from './csv';

describe('joinSongs and splitSongs', () => {
  it('write the songs as the detail view shows them', () => {
    expect(
      joinSongs([
        { title: 'Gurenge', performers: ['LiSA'] },
        { title: 'Homura', performers: ['LiSA', 'Aimer'] },
        { title: 'Solo', performers: [] },
      ]),
    ).toBe('Gurenge — LiSA | Homura — LiSA, Aimer | Solo');
    expect(joinSongs([])).toBe('');
  });

  it.each([
    [[{ title: 'Gurenge', performers: ['LiSA'] }]],
    [[{ title: 'a | b — c, d \\ e', performers: ['Tyler, the Creator', 'x — y', 'p|q', '\\'] }]],
    [
      [
        { title: 'Uno', performers: [] },
        { title: 'Dos', performers: ['A', 'B'] },
      ],
    ],
    [[]],
  ])('give back the songs of joinSongs(%j)', (songs) => {
    expect(splitSongs(joinSongs(songs))).toEqual(songs);
  });

  it('read a cell typed by hand', () => {
    expect(splitSongs('  Gurenge —LiSA ,  | | Hi, there —  A,,B | — Solo  ')).toEqual([
      { title: 'Gurenge', performers: ['LiSA'] },
      // A "," in the title and a "\" before any other character are part of the text.
      { title: 'Hi, there', performers: ['A', 'B'] },
      // Kept, for the rules of the item to say that it has no title.
      { title: '', performers: ['Solo'] },
    ]);
    expect(splitSongs('C:\\Temp — A — B')).toEqual([{ title: 'C:\\Temp', performers: ['A — B'] }]);
  });
});

describe('toCsv', () => {
  it('starts with the byte order mark and ends every row with CRLF', () => {
    expect(toCsv([['Título'], ['Ñu']], ';')).toBe('\u{FEFF}Título\r\nÑu\r\n');
  });

  it.each([';', ','] as const)('writes any text so it is read back the same, with "%s"', (sep) => {
    const rows = [
      ['a;b', 'a,b', 'say "hi"', 'two\nlines', 'tab\there'],
      ['', ' spaces ', '"', '""', 'ñ日本🎮'],
    ];
    const text = toCsv(rows, sep);
    expect(parseCsv(text.slice(1), sep)).toEqual(rows);
  });

  it('quotes only what needs it', () => {
    expect(toCsv([['plain', 'a;b']], ';').slice(1)).toBe('plain;"a;b"\r\n');
  });

  it('guards the cells that look like formulas', () => {
    const text = toCsv([['=1+1', '=HYPERLINK("x";"y")']], ';');
    expect(parseCsv(text.slice(1), ';')).toEqual([["'=1+1", `'=HYPERLINK("x";"y")`]]);
  });
});

describe('guardFormula', () => {
  it.each(['=1', '+1', '-1', '@x', '\tx', '\rx', '＝1', '＋1', '－1', '＠x', "'=1", "''=1"])(
    'puts an apostrophe before %j',
    (text) => {
      expect(guardFormula(text)).toBe(`'${text}`);
    },
  );

  it.each(['', 'a=b', "'Tis", "'", '.hack', '1-2', '(-1)'])('leaves %j as it is', (text) => {
    expect(guardFormula(text)).toBe(text);
  });
});

describe('unguardFormula', () => {
  it.each(['=1', '+1', '-1', '@x', '\tx', '\rx', '＝1', "'=1", "''=1", '', 'a=b', "'Tis", "'"])(
    'gives back %j as it was before guardFormula',
    (text) => {
      expect(unguardFormula(guardFormula(text))).toBe(text);
    },
  );

  it('leaves alone an apostrophe that guards nothing', () => {
    expect(unguardFormula("'Tis")).toBe("'Tis");
    expect(unguardFormula("'1")).toBe("'1");
  });
});

describe('joinList', () => {
  it('joins values and escapes what separates them', () => {
    expect(joinList(['PC', 'Switch'])).toBe('PC | Switch');
    expect(joinList(['a|b', 'c\\d'])).toBe('a\\|b | c\\\\d');
    expect(joinList([])).toBe('');
  });
});

describe('splitList', () => {
  it.each([[['PC', 'Switch']], [['a|b', 'c\\d', '\\|']], [['Uno']], [[]]])(
    'gives back the values of joinList(%j)',
    (values) => {
      expect(splitList(joinList(values))).toEqual(values);
    },
  );

  it('accepts lists typed by hand', () => {
    expect(splitList('PC|Switch')).toEqual(['PC', 'Switch']);
    expect(splitList(' PC |  | Switch ')).toEqual(['PC', 'Switch']);
    expect(splitList('C:\\Juegos')).toEqual(['C:\\Juegos']);
    expect(splitList('   ')).toEqual([]);
  });
});

describe('formatDecimal', () => {
  it('uses the decimal mark that goes with the separator', () => {
    expect(formatDecimal(4.5, ';')).toBe('4,5');
    expect(formatDecimal(4.5, ',')).toBe('4.5');
    expect(formatDecimal(4, ';')).toBe('4');
  });
});

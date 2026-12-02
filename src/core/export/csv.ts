/** Cell separators offered; which one a spreadsheet expects depends on the system's region. */
export const CSV_SEPARATORS = [';', ','] as const;
export type CsvSeparator = (typeof CSV_SEPARATORS)[number];

/** Tells Excel that the file is UTF-8. */
export const CSV_BOM = '\u{FEFF}';

const LINE_END = '\r\n';

// What a spreadsheet may take for a formula, also in full width. A text that only looks guarded
// ("'=1") is guarded too, so that removing one apostrophe always gives back the original.
const LOOKS_LIKE_FORMULA = /^'*[=+\-@\t\r＝＋－＠]/u;

const NEEDS_QUOTES = /[",;\t\r\n]/;

/** Puts an apostrophe before a text that a spreadsheet could run as a formula. */
export function guardFormula(text: string): string {
  return LOOKS_LIKE_FORMULA.test(text) ? `'${text}` : text;
}

const GUARDED_FORMULA = /^'+[=+\-@\t\r＝＋－＠]/u;

/** Undoes `guardFormula`: removes the apostrophe it put, and leaves any other text as it is. */
export function unguardFormula(text: string): string {
  return GUARDED_FORMULA.test(text) ? text.slice(1) : text;
}

/** Several values in one cell: "PC | Switch". A "|" or "\" inside a value gets a "\" before. */
export function joinList(values: readonly string[]): string {
  return values.map((value) => value.replace(/[\\|]/g, '\\$&')).join(' | ');
}

/**
 * Undoes `joinList`: splits a cell at each "|" without a "\" before, and trims each value.
 * Blank values are dropped, so "PC|Switch" and "PC |  | Switch" also work.
 */
export function splitList(cell: string): string[] {
  const values: string[] = [];
  let current = '';
  for (let index = 0; index < cell.length; index++) {
    const character = cell[index]!;
    const next = cell[index + 1];
    // Only the escapes joinList writes: any other "\" is part of the value.
    if (character === '\\' && (next === '\\' || next === '|')) {
      current += next;
      index++;
    } else if (character === '|') {
      values.push(current);
      current = '';
    } else {
      current += character;
    }
  }
  values.push(current);
  return values.map((value) => value.trim()).filter((value) => value.length > 0);
}

/** A song as a cell writes it: its title and the names of who performs it. */
export interface CsvSong {
  readonly title: string;
  readonly performers: readonly string[];
}

/** Separates the title of a song from its performers, as the detail view shows them. */
const SONG_DASH = '—';
const PERFORMER_SEPARATOR = ',';
const SONG_ESCAPES = new Set(['\\', '|', SONG_DASH, PERFORMER_SEPARATOR]);

/**
 * Several songs in one cell, as the detail view shows them: "Gurenge — LiSA | Homura — LiSA,
 * Aimer". A song without performers is only its title. A "|", "\" or "—" inside a value gets a
 * "\" before, and so does a "," inside a performer's name.
 */
export function joinSongs(songs: readonly CsvSong[]): string {
  const escape = (value: string, pattern: RegExp) => value.replace(pattern, '\\$&');
  return songs
    .map(({ title, performers }) => {
      const escapedTitle = escape(title, /[\\|—]/g);
      if (performers.length === 0) return escapedTitle;
      const names = performers.map((name) => escape(name, /[\\|—,]/g));
      return `${escapedTitle} ${SONG_DASH} ${names.join(`${PERFORMER_SEPARATOR} `)}`;
    })
    .join(' | ');
}

/**
 * Undoes `joinSongs`. The first "—" without a "\" before ends the title, and each "," without
 * one ends a performer; any other "—" or "," is part of the text. Values are trimmed, blank
 * performers dropped, and so are songs with nothing at all ("A | | B"). A song with performers
 * but no title is kept, for the rules of the item to report it.
 */
export function splitSongs(cell: string): CsvSong[] {
  const songs: CsvSong[] = [];
  let title = '';
  let performers: string[] | null = null;
  let current = '';
  const endSong = () => {
    if (performers === null) title = current;
    else performers.push(current);
    const names = (performers ?? []).map((name) => name.trim()).filter((name) => name.length > 0);
    if (title.trim().length > 0 || names.length > 0) {
      songs.push({ title: title.trim(), performers: names });
    }
    title = '';
    performers = null;
    current = '';
  };
  for (let index = 0; index < cell.length; index++) {
    const character = cell[index]!;
    const next = cell[index + 1];
    // Only the escapes joinSongs writes: any other "\" is part of the value.
    if (character === '\\' && next !== undefined && SONG_ESCAPES.has(next)) {
      current += next;
      index++;
    } else if (character === '|') {
      endSong();
    } else if (character === SONG_DASH && performers === null) {
      title = current;
      performers = [];
      current = '';
    } else if (character === PERFORMER_SEPARATOR && performers !== null) {
      performers.push(current);
      current = '';
    } else {
      current += character;
    }
  }
  endSong();
  return songs;
}

/** 9 half stars are "4,5" with ";" and "4.5" with ",", as the regions that use each one. */
export function formatDecimal(value: number, separator: CsvSeparator): string {
  return separator === ';' ? String(value).replace('.', ',') : String(value);
}

function cell(text: string): string {
  const guarded = guardFormula(text);
  return NEEDS_QUOTES.test(guarded) ? `"${guarded.replaceAll('"', '""')}"` : guarded;
}

/** The whole text of a CSV file, with its byte order mark. */
export function toCsv(rows: readonly (readonly string[])[], separator: CsvSeparator): string {
  return CSV_BOM + rows.map((row) => row.map(cell).join(separator) + LINE_END).join('');
}

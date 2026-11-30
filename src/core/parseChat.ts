/**
 * Parses a WhatsApp "Export chat" text file into messages.
 *
 * WhatsApp writes different line formats depending on the phone and locale:
 *   Android, 12-hour:  30/11/23, 9:41 pm - Priya: text
 *   Android, 24-hour:  30/11/2023, 21:41 - Priya: text
 *   iPhone:            [30/11/23, 9:41:05 PM] Priya: text
 * Newer exports put a narrow no-break space before am/pm and iPhone exports
 * start some lines with a left-to-right mark. A message can span several lines;
 * any line that does not start with a timestamp belongs to the message above.
 */

export interface ChatMessage {
  /** Position in the file, starting at 0. */
  index: number;
  /** Epoch milliseconds, local time as written in the file. */
  time: number;
  author: string;
  text: string;
  /** 1-based line number of the first line of the message. */
  line: number;
}

export interface ParsedChat {
  messages: ChatMessage[];
  /** System notices such as "Messages and calls are end-to-end encrypted". */
  systemLines: number;
  /** "dmy" or "mdy", worked out from the dates in the file. */
  dateOrder: 'dmy' | 'mdy';
  /** Lines that looked like neither a message start nor a continuation. */
  skipped: number;
}

const INVISIBLE = /[‎‏‪-‮﻿]/g;
// Groups: 1 day/month, 2 month/day, 3 year, 4 hour, 5 minute, 6 second, 7 am/pm, 8 rest
const ANDROID = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?\s?m\.?)?\s+[-–]\s+(.*)$/i;
const IOS = /^\[(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?\s?m\.?)?\]\s+(.*)$/i;

interface RawStart {
  a: number;
  b: number;
  year: number;
  hour: number;
  minute: number;
  second: number;
  meridiem: string | undefined;
  rest: string;
  line: number;
}

function matchStart(line: string, lineNo: number): RawStart | null {
  const m = ANDROID.exec(line) ?? IOS.exec(line);
  if (!m) return null;
  let year = Number(m[3]);
  if (year < 100) year += 2000;
  return {
    a: Number(m[1]),
    b: Number(m[2]),
    year,
    hour: Number(m[4]),
    minute: Number(m[5]),
    second: m[6] ? Number(m[6]) : 0,
    meridiem: m[7]?.replace(/[.\s]/g, '').toLowerCase(),
    rest: m[8],
    line: lineNo,
  };
}

/** Day-first unless the file proves otherwise; India and most WhatsApp locales are day-first. */
function detectOrder(starts: RawStart[]): 'dmy' | 'mdy' {
  let dayFirst = 0;
  let monthFirst = 0;
  for (const s of starts) {
    if (s.a > 12) dayFirst++;
    if (s.b > 12) monthFirst++;
  }
  return monthFirst > dayFirst ? 'mdy' : 'dmy';
}

function toTime(s: RawStart, order: 'dmy' | 'mdy'): number {
  const day = order === 'dmy' ? s.a : s.b;
  const month = order === 'dmy' ? s.b : s.a;
  let hour = s.hour;
  if (s.meridiem === 'pm' && hour < 12) hour += 12;
  if (s.meridiem === 'am' && hour === 12) hour = 0;
  return new Date(s.year, month - 1, day, hour, s.minute, s.second).getTime();
}

/** Splits "Author: text"; system notices have no author separator. */
function splitAuthor(rest: string): { author: string; text: string } | null {
  const i = rest.indexOf(': ');
  if (i <= 0 || i > 60) return null;
  return { author: rest.slice(0, i).trim(), text: rest.slice(i + 2) };
}

export function parseChat(input: string): ParsedChat {
  const lines = input.replace(INVISIBLE, '').replace(/ | /g, ' ').split(/\r?\n/);
  const starts: (RawStart | null)[] = lines.map((l, i) => matchStart(l.trim(), i + 1));
  const order = detectOrder(starts.filter((s): s is RawStart => s !== null));

  const messages: ChatMessage[] = [];
  let systemLines = 0;
  let skipped = 0;
  let current: ChatMessage | null = null;

  for (let i = 0; i < lines.length; i++) {
    const s = starts[i];
    if (s) {
      const split = splitAuthor(s.rest);
      if (!split) {
        systemLines++;
        current = null;
        continue;
      }
      current = { index: messages.length, time: toTime(s, order), author: split.author, text: split.text, line: s.line };
      messages.push(current);
    } else if (current) {
      current.text += '\n' + lines[i];
    } else if (lines[i].trim()) {
      skipped++;
    }
  }
  for (const m of messages) m.text = m.text.trim();
  return { messages, systemLines, dateOrder: order, skipped };
}

/** WhatsApp placeholders that carry no information for triage. */
export function isPlaceholder(text: string): boolean {
  return /^(<media omitted>|<attached:|image omitted|video omitted|audio omitted|sticker omitted|document omitted|gif omitted|this message was deleted|you deleted this message|null|<this message was edited>)/i.test(text.trim());
}

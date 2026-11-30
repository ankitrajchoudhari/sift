/**
 * Turns parsed messages into cases: one case per household or request,
 * with every forward of the same SOS merged into it, a status worked out from
 * later "rescued" or "not reachable" replies, and an urgency score that shows
 * its reasons.
 */
import { buildAreaMatcher } from './areas';
import { extract, type Extracted, type NeedId, type VulnerableId } from './extract';
import { isPlaceholder, parseChat, type ChatMessage } from './parseChat';

export type Level = 'critical' | 'high' | 'medium' | 'low';
export type Status = 'open' | 'resolved' | 'unreachable';
export type Flag = 'no-phone' | 'no-area' | 'stale' | 'viral' | 'asked-again' | 'unreachable-reported';

export interface Reason {
  label: string;
  points: number;
}

export interface SourceMessage {
  message: ChatMessage;
  info: Extracted;
}

export interface Case {
  id: string;
  phones: string[];
  area: string | null;
  otherAreas: string[];
  street: string | null;
  needs: NeedId[];
  critical: string[];
  vulnerable: VulnerableId[];
  people: number | null;
  families: number | null;
  water: number;
  /** The most informative version of the request, shown as the case text. */
  text: string;
  sources: SourceMessage[];
  reporters: number;
  firstSeen: number;
  lastSeen: number;
  status: Status;
  /** The message that closed or flagged the case. */
  statusBy: SourceMessage | null;
  score: number;
  level: Level;
  reasons: Reason[];
  flags: Flag[];
}

export interface Offer {
  message: ChatMessage;
  info: Extracted;
}

export interface Triage {
  cases: Case[];
  offers: Offer[];
  stats: {
    messages: number;
    skippedMedia: number;
    requestMessages: number;
    duplicatesMerged: number;
    resolved: number;
    unreachable: number;
    open: number;
    critical: number;
    people: number;
    authors: number;
    start: number | null;
    end: number | null;
    dateOrder: 'dmy' | 'mdy';
  };
}

export const STALE_HOURS = 12;
export const VIRAL_REPORTERS = 6;
const HOUR = 3_600_000;

const FILLER = new Set(['urgent', 'urgently', 'pls', 'please', 'plz', 'share', 'forward', 'help', 'sos', 'kindly', 'immediately', 'asap', 'emergency', 'forwarded', 'as', 'received', 'the', 'a', 'an', 'is', 'are', 'in', 'at', 'of', 'to', 'and', 'for', 'with', 'on', 'this', 'msg', 'message', 'all', 'friends', 'groups']);

function tokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 1 && !FILLER.has(t)),
  );
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / (a.size + b.size - inter);
}

const WATER_POINTS = [0, 2, 5, 12, 20, 30];
const WATER_LABEL = ['', 'Ankle-deep water', 'Knee-deep water', 'Waist-deep water', 'Chest-deep water', 'Neck-deep water or on the roof'];
const VULNERABLE_POINTS: Record<VulnerableId, [number, string]> = {
  pregnant: [15, 'Pregnant woman'],
  infant: [12, 'Infant or small child'],
  disabled: [12, 'Bedridden or disabled person'],
  elderly: [10, 'Elderly person'],
};
const NEED_POINTS: Partial<Record<NeedId, [number, string]>> = {
  rescue: [25, 'Asks for a boat or rescue'],
  water: [6, 'No drinking water'],
  milk: [6, 'Needs milk or baby food'],
  food: [5, 'Needs food'],
  shelter: [3, 'Needs shelter or dry clothes'],
  power: [2, 'Phone or power running out'],
};

export function levelFor(score: number): Level {
  if (score >= 70) return 'critical';
  if (score >= 45) return 'high';
  if (score >= 25) return 'medium';
  return 'low';
}

function scoreCase(c: Case): void {
  const reasons: Reason[] = [];
  // 50 on its own reaches High: a dialysis, oxygen or labour case is never ranked below that.
  if (c.critical.length) reasons.push({ label: `Critical medical need: ${c.critical.slice(0, 2).join(', ')}`, points: 50 });
  else if (c.needs.includes('medical')) reasons.push({ label: 'Needs medicine or a doctor', points: 12 });
  if (c.water) reasons.push({ label: WATER_LABEL[c.water], points: WATER_POINTS[c.water] });
  let vulnerable = 0;
  for (const v of c.vulnerable) {
    const [p, label] = VULNERABLE_POINTS[v];
    const add = Math.min(p, 30 - vulnerable);
    if (add > 0) reasons.push({ label, points: add });
    vulnerable += add;
  }
  for (const n of c.needs) {
    const np = NEED_POINTS[n];
    if (np) reasons.push({ label: np[1], points: np[0] });
  }
  const heads = c.people ?? (c.families ? c.families * 4 : 0);
  if (heads > 1) {
    const label = c.people ? `${c.people} people` : `${c.families} families`;
    reasons.push({ label, points: Math.min(15, Math.round(heads * 1.5)) });
  }
  reasons.sort((a, b) => b.points - a.points);
  c.reasons = reasons;
  c.score = Math.min(100, reasons.reduce((s, r) => s + r.points, 0));
  c.level = levelFor(c.score);
}

function mostCommon(values: string[]): string | null {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: string | null = null;
  let n = 0;
  for (const [v, k] of counts) if (k > n) [best, n] = [v, k];
  return best;
}

function richness(s: SourceMessage): number {
  const i = s.info;
  return i.phones.length * 3 + i.needs.length * 2 + i.vulnerable.length * 2 + (i.water ? 2 : 0) + (i.people ? 2 : 0) + (i.street ? 2 : 0) + i.areas.length + Math.min(2, s.message.text.length / 200);
}

function buildCase(id: string, sources: SourceMessage[]): Case {
  sources.sort((a, b) => a.message.time - b.message.time);
  const all = <T,>(pick: (e: Extracted) => T[]) => [...new Set(sources.flatMap((s) => pick(s.info)))];
  const areas = sources.flatMap((s) => s.info.areas);
  const area = mostCommon(areas);
  const best = [...sources].sort((a, b) => richness(b) - richness(a))[0];
  const peopleValues = sources.map((s) => s.info.people).filter((p): p is number => p !== null);
  const familyValues = sources.map((s) => s.info.families).filter((p): p is number => p !== null);
  return {
    id,
    phones: all((e) => e.phones),
    area,
    otherAreas: [...new Set(areas)].filter((a) => a !== area),
    street: best.info.street ?? sources.find((s) => s.info.street)?.info.street ?? null,
    needs: all((e) => e.needs),
    critical: all((e) => e.critical),
    vulnerable: all((e) => e.vulnerable),
    people: peopleValues.length ? Math.max(...peopleValues) : null,
    families: familyValues.length ? Math.max(...familyValues) : null,
    water: Math.max(...sources.map((s) => s.info.water)),
    text: best.message.text,
    sources,
    reporters: new Set(sources.map((s) => s.message.author)).size,
    firstSeen: sources[0].message.time,
    lastSeen: sources[sources.length - 1].message.time,
    status: 'open',
    statusBy: null,
    score: 0,
    level: 'low',
    reasons: [],
    flags: [],
  };
}

export interface TriageOptions {
  extraAreas?: string[];
}

export function triage(input: string, options: TriageOptions = {}): Triage {
  const parsed = parseChat(input);
  const matcher = buildAreaMatcher(options.extraAreas);
  const requests: SourceMessage[] = [];
  const closers: SourceMessage[] = [];
  const offers: Offer[] = [];
  let skippedMedia = 0;

  for (const message of parsed.messages) {
    if (isPlaceholder(message.text)) {
      skippedMedia++;
      continue;
    }
    const info = extract(message.text, matcher);
    if (info.kind === 'request') requests.push({ message, info });
    else if (info.kind === 'resolution' || info.kind === 'unreachable') closers.push({ message, info });
    else if (info.kind === 'offer') offers.push({ message, info });
  }

  // Group requests that share a phone number (union-find over phones).
  const parent = requests.map((_, i) => i);
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  const byPhone = new Map<string, number>();
  requests.forEach((r, i) => {
    for (const p of r.info.phones) {
      const j = byPhone.get(p);
      if (j === undefined) byPhone.set(p, i);
      else parent[root(i)] = root(j);
    }
  });
  // Requests without a number are matched to each other by wording, since forwards are near copies.
  const noPhone = requests.map((r, i) => ({ i, t: tokens(r.message.text) })).filter((x) => !requests[x.i].info.phones.length);
  for (let a = 0; a < noPhone.length; a++) {
    for (let b = 0; b < a; b++) {
      if (root(noPhone[a].i) === root(noPhone[b].i)) continue;
      if (jaccard(noPhone[a].t, noPhone[b].t) >= 0.6) {
        parent[root(noPhone[a].i)] = root(noPhone[b].i);
        break;
      }
    }
  }
  const groups = new Map<number, SourceMessage[]>();
  requests.forEach((r, i) => {
    const k = root(i);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(r);
  });

  const end = parsed.messages.length ? Math.max(...parsed.messages.map((m) => m.time)) : null;
  const start = parsed.messages.length ? Math.min(...parsed.messages.map((m) => m.time)) : null;

  const cases = [...groups.values()].map((sources, n) => buildCase(`c${n + 1}`, sources));

  // Apply "rescued" and "not reachable" replies to the cases they name by phone number.
  closers.sort((a, b) => a.message.time - b.message.time);
  for (const c of cases) {
    const related = closers.filter((s) => s.message.time >= c.firstSeen && s.info.phones.some((p) => c.phones.includes(p)));
    const lastResolution = [...related].reverse().find((s) => s.info.kind === 'resolution');
    const lastUnreachable = [...related].reverse().find((s) => s.info.kind === 'unreachable');
    if (lastResolution) {
      if (c.lastSeen > lastResolution.message.time) c.flags.push('asked-again');
      else {
        c.status = 'resolved';
        c.statusBy = lastResolution;
      }
    }
    if (c.status === 'open' && lastUnreachable) {
      if (lastUnreachable.message.time >= c.lastSeen) {
        c.status = 'unreachable';
        c.statusBy = lastUnreachable;
      } else {
        // Forwards kept coming after someone failed to get through: keep it open, but say so.
        c.flags.push('unreachable-reported');
        c.statusBy = lastUnreachable;
      }
    }
  }

  for (const c of cases) {
    scoreCase(c);
    if (!c.phones.length) c.flags.push('no-phone');
    if (!c.area) c.flags.push('no-area');
    if (end !== null && end - c.lastSeen > STALE_HOURS * HOUR) c.flags.push('stale');
    if (c.reporters >= VIRAL_REPORTERS) c.flags.push('viral');
  }

  const order: Record<Status, number> = { open: 0, unreachable: 1, resolved: 2 };
  cases.sort((a, b) => order[a.status] - order[b.status] || b.score - a.score || b.lastSeen - a.lastSeen);
  cases.forEach((c, i) => (c.id = `R${String(i + 1).padStart(3, '0')}`));

  const open = cases.filter((c) => c.status === 'open');
  return {
    cases,
    offers,
    stats: {
      messages: parsed.messages.length,
      skippedMedia,
      requestMessages: requests.length,
      duplicatesMerged: requests.length - cases.length,
      resolved: cases.filter((c) => c.status === 'resolved').length,
      unreachable: cases.filter((c) => c.status === 'unreachable').length,
      open: open.length,
      critical: open.filter((c) => c.level === 'critical').length,
      people: open.reduce((s, c) => s + (c.people ?? (c.families ? c.families * 4 : 0)), 0),
      authors: new Set(parsed.messages.map((m) => m.author)).size,
      start,
      end,
      dateOrder: parsed.dateOrder,
    },
  };
}

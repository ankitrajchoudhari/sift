/** Text and CSV that volunteers can paste back into WhatsApp or hand to a rescue team. */
import type { Case, Level } from './triage';
import type { NeedId, VulnerableId } from './extract';

export const NEED_LABEL: Record<NeedId, string> = {
  rescue: 'Boat / rescue',
  medical: 'Medical',
  food: 'Food',
  water: 'Drinking water',
  milk: 'Milk / baby food',
  power: 'Power',
  shelter: 'Shelter',
};

export const VULNERABLE_LABEL: Record<VulnerableId, string> = {
  elderly: 'Elderly',
  infant: 'Infant',
  pregnant: 'Pregnant',
  disabled: 'Bedridden / disabled',
};

const CRITICAL_LABEL: Record<string, string> = {
  dialysis: 'Dialysis patient',
  oxygen: 'Needs oxygen',
  ventilator: 'On a ventilator',
  bleeding: 'Bleeding injury',
  unconscious: 'Unconscious person',
  'labour pain': 'Woman in labour',
  'labor pain': 'Woman in labour',
  'heart attack': 'Heart attack',
  ambulance: 'Needs an ambulance',
  injured: 'Injured person',
  chemo: 'Chemotherapy patient',
  insulin: 'Needs insulin',
  'டயாலிசிஸ்': 'Dialysis patient',
  'ஆம்புலன்ஸ்': 'Needs an ambulance',
};

export const criticalLabel = (w: string) => CRITICAL_LABEL[w] ?? w;

export const LEVEL_LABEL: Record<Level, string> = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' };
const WATER_SHORT = ['', 'ankle-deep', 'knee-deep', 'waist-deep', 'chest-deep', 'neck-deep / roof'];

export function formatPhone(p: string): string {
  if (p.startsWith('044')) return `044 ${p.slice(3, 7)} ${p.slice(7)}`;
  return `${p.slice(0, 5)} ${p.slice(5)}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Times are shown as written in the chat file, so they are formatted by hand, not by locale. */
export function formatTime(t: number, withDate = false): string {
  const d = new Date(t);
  const h = d.getHours();
  const time = `${((h + 11) % 12) + 1}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  return withDate ? `${d.getDate()} ${MONTHS[d.getMonth()]}, ${time}` : time;
}

export function formatAge(ms: number): string {
  const min = Math.round(ms / 60_000);
  if (min < 60) return `${Math.max(1, min)} min`;
  const h = Math.floor(min / 60);
  return h < 48 ? `${h} h` : `${Math.round(h / 24)} days`;
}

/** One line a person can read aloud on a phone call: who, how many, how bad. */
export function headline(c: Case): string {
  const parts: string[] = [];
  const critical = [...new Set(c.critical.map(criticalLabel))];
  parts.push(...critical.slice(0, 2));
  for (const v of c.vulnerable) if (!(v === 'pregnant' && critical.includes('Woman in labour'))) parts.push(VULNERABLE_LABEL[v]);
  if (c.people) parts.push(`${c.people} people`);
  else if (c.families) parts.push(`${c.families} families`);
  if (c.water) parts.push(WATER_SHORT[c.water]);
  const needs = c.needs.filter((n) => n !== 'medical' || !c.critical.length).map((n) => NEED_LABEL[n].toLowerCase());
  if (needs.length) parts.push('needs ' + needs.join(', '));
  return parts.join(' · ') || 'Help requested';
}

export function whatsappUpdate(cases: Case[], scope: string, asOf: number | null, limit = 15): string {
  const open = cases.filter((c) => c.status === 'open');
  const when = asOf ? formatTime(asOf, true) : '';
  const lines = [`*${scope}: ${open.length} open request${open.length === 1 ? '' : 's'}*${when ? ` (as of ${when})` : ''}`, 'Most urgent first. Reply with the R-number when someone is reached.', ''];
  open.slice(0, limit).forEach((c, i) => {
    const mark = c.level === 'critical' ? '🔴' : c.level === 'high' ? '🟠' : '⚪';
    const showArea = scope.startsWith('All') && c.area && !(c.street ?? '').toLowerCase().includes(c.area.toLowerCase());
    const where = [c.street, showArea ? c.area : null].filter(Boolean).join(', ');
    lines.push(`${i + 1}. ${mark} *${c.id}* ${headline(c)}`);
    if (where) lines.push(`   📍 ${where}`);
    lines.push(`   📞 ${c.phones.length ? c.phones.map(formatPhone).join(' / ') : 'no number given'}  (last heard ${formatTime(c.lastSeen)})`);
  });
  if (open.length > limit) lines.push('', `+ ${open.length - limit} more in the full list.`);
  lines.push('', '_Sorted with Sift. Duplicate forwards merged, rescued cases removed._');
  return lines.join('\n');
}

const csvCell = (v: unknown) => {
  const s = String(v ?? '');
  // Leading = + - @ would run as formulas in a spreadsheet.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function toCsv(cases: Case[]): string {
  const head = ['id', 'status', 'level', 'score', 'area', 'street', 'phones', 'people', 'needs', 'vulnerable', 'water', 'first_seen', 'last_seen', 'times_forwarded', 'reporters', 'flags', 'request'];
  const rows = cases.map((c) => [
    c.id,
    c.status,
    c.level,
    c.score,
    c.area ?? '',
    c.street ?? '',
    c.phones.map(formatPhone).join(' / '),
    c.people ?? (c.families ? `${c.families} families` : ''),
    c.needs.map((n) => NEED_LABEL[n]).join('; '),
    c.vulnerable.map((v) => VULNERABLE_LABEL[v]).join('; '),
    WATER_SHORT[c.water],
    new Date(c.firstSeen).toISOString(),
    new Date(c.lastSeen).toISOString(),
    c.sources.length,
    c.reporters,
    c.flags.join('; '),
    c.text.replace(/\s+/g, ' '),
  ]);
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
}

/**
 * Reads one message and pulls out what a relief coordinator needs:
 * phone numbers, places, needs, vulnerable people, head count and water level.
 * Works on English, Tamil script and Tanglish (Tamil typed in English letters),
 * because that is how messages arrive in Chennai relief groups.
 */
import type { AreaMatcher } from './areas';

export type NeedId = 'rescue' | 'medical' | 'food' | 'water' | 'milk' | 'power' | 'shelter';
export type VulnerableId = 'elderly' | 'infant' | 'pregnant' | 'disabled';

export interface Extracted {
  phones: string[];
  areas: string[];
  needs: NeedId[];
  /** Medical needs that cannot wait: dialysis, oxygen, labour, heavy bleeding. */
  critical: string[];
  vulnerable: VulnerableId[];
  people: number | null;
  families: number | null;
  /** 0 none, 1 ankle, 2 knee, 3 waist, 4 chest, 5 neck or stranded on the roof. */
  water: number;
  street: string | null;
  kind: 'request' | 'resolution' | 'offer' | 'unreachable' | 'other';
}

interface Lexicon {
  /** Ascii words and phrases, matched with word boundaries. */
  en: string[];
  /** Tamil-script fragments, matched as substrings. */
  ta?: string[];
}

const NEEDS: Record<NeedId, Lexicon> = {
  rescue: {
    en: ['boat', 'boats', 'rescue', 'evacuate', 'evacuation', 'stranded', 'trapped', 'stuck', 'struck inside', 'struck in', 'cannot come out', "can't come out", 'cant come out', 'no way out', 'maatikitom', 'maatikittom', 'maatikitanga', 'maatikittanga', 'kaapathunga', 'kapathunga', 'padagu', 'padaku'],
    ta: ['படகு', 'மீட்க', 'சிக்கி', 'காப்பாற்ற'],
  },
  medical: {
    en: ['medicine', 'medicines', 'tablet', 'tablets', 'insulin', 'dialysis', 'oxygen', 'ventilator', 'injured', 'injury', 'bleeding', 'fever', 'ambulance', 'hospital', 'doctor', 'heart patient', 'asthma', 'inhaler', 'bp', 'sugar patient', 'diabetic', 'chemo', 'labour pain', 'labor pain', 'unconscious', 'marunthu', 'marundhu', 'mathirai'],
    ta: ['மருந்து', 'மருத்துவ', 'ஆம்புலன்ஸ்', 'மாத்திரை', 'டயாலிசிஸ்'],
  },
  food: {
    en: ['food', 'meals', 'meal', 'biscuit', 'biscuits', 'bread', 'rice', 'ration', 'hungry', 'saapadu', 'sapadu', 'saapaadu', 'food packets'],
    ta: ['உணவு', 'சாப்பாடு'],
  },
  water: {
    en: ['drinking water', 'water can', 'water cans', 'water bottle', 'water bottles', 'no water to drink', 'kudineer', 'kudika thanni', 'kudikka thanni'],
    ta: ['குடிநீர்', 'குடிக்க தண்ணீர்'],
  },
  milk: {
    en: ['milk', 'baby food', 'formula', 'cerelac', 'lactogen', 'paal'],
    ta: ['பால்'],
  },
  power: {
    en: ['power bank', 'powerbank', 'charging', 'phone dying', 'battery low', 'candles', 'candle', 'torch'],
  },
  shelter: {
    en: ['shelter', 'relief camp', 'place to stay', 'blanket', 'blankets', 'dry clothes', 'bedsheet', 'bed sheet'],
    ta: ['தங்குமிடம்', 'போர்வை'],
  },
};

const CRITICAL = ['dialysis', 'oxygen', 'ventilator', 'bleeding', 'unconscious', 'labour pain', 'labor pain', 'heart attack', 'ambulance', 'injured', 'chemo', 'insulin', 'டயாலிசிஸ்', 'ஆம்புலன்ஸ்'];

const VULNERABLE: Record<VulnerableId, Lexicon> = {
  elderly: {
    en: ['elderly', 'old age', 'old man', 'old woman', 'old lady', 'old couple', 'old people', 'senior citizen', 'senior citizens', 'aged', 'grandma', 'grandmother', 'grandfather', 'grandpa', 'paati', 'paatti', 'thatha', 'thaatha'],
    ta: ['பாட்டி', 'தாத்தா', 'முதியவர்', 'வயதான'],
  },
  infant: {
    en: ['baby', 'babies', 'infant', 'infants', 'newborn', 'new born', 'toddler', 'months old', 'month old', 'kuzhandhai', 'kuzhanthai', 'kozhandha', 'kolandhai', 'kozhanthai'],
    ta: ['குழந்தை'],
  },
  pregnant: {
    en: ['pregnant', 'pregnancy', 'delivery due', 'due date', 'full term'],
    ta: ['கர்ப்பிணி'],
  },
  disabled: {
    en: ['disabled', 'wheelchair', 'bedridden', 'bed ridden', 'paralysed', 'paralyzed', 'paralysis', 'handicapped', 'cannot walk', "can't walk", 'cant walk'],
    ta: ['மாற்றுத்திறனாளி', 'படுத்த படுக்கை'],
  },
};

const WATER: [number, RegExp][] = [
  [5, /\b(neck|kazhuthu|kaluthu)[\s-]*(deep|level|varai|alavu)?\b|\b(on|in|at) (the )?(roof|terrace|rooftop)\b|\bfirst floor (also )?(flooded|submerged|under water)|கழுத்து|மொட்டை மாடி/i],
  [4, /\bchest[\s-]*(deep|level|high)\b|ground floor (fully |completely )?(flooded|submerged|under water)|மார்பு/i],
  [3, /\b(waist|hip|idupu|iduppu)[\s-]*(deep|level|high|varai|alavu)?\b|இடுப்பு/i],
  [2, /\b(knee|mutti|muzhangal)[\s-]*(deep|level|high|varai|alavu)?\b|water (entered|inside|in) (the )?(house|home|veedu)|veetukulla thanni|முழங்கால்|வீட்டுக்குள்/i],
  [1, /\bankle[\s-]*(deep|level)\b/i],
];

const RESOLVED = /\b(rescued|evacuated|shifted to (a )?(camp|safe|relief)|moved to (safety|camp|a safe)|reached (them|safely|safe|the family)|safe now|now safe|they are safe|family is safe|help (received|reached)|got (help|food|the boat|rescued|medicine)|resolved|no (more )?(help )?(needed|required)|not needed anymore|taken care|picked (them )?up|kidaichiduchu|kidachiduchu|vandhutanga|vanthutanga)\b|மீட்கப்பட்ட|பாதுகாப்பாக/i;
const RESOLVED_SHORT = /(\bdone\b|✅|\bsorted\b|\bcompleted\b|\battended\b)/i;
const UNREACHABLE = /\b(not reachable|switched off|switch off|not answering|no answer|not picking|unreachable|call not going|not connecting|no response)\b/i;
const OFFER = /\b(available|we have|we can (provide|send|bring|arrange)|can provide|offering|distributing|ready to (help|serve)|volunteers? (ready|available)|free (food|meals|boat)|contact us for|giving away)\b/i;
const ASKING = /\b(help|need|needed|needs|urgent|urgently|sos|emergency|please|pls|plz|required|requirement|asap|immediately|venum|vendum|thevai)\b|வேண்டும்|தேவை|உதவி|அவசர/i;
const STREET_KEY = new Set(['street', 'st', 'road', 'rd', 'nagar', 'colony', 'avenue', 'lane', 'cross', 'apartment', 'apartments', 'flat', 'flats', 'block', 'layout', 'salai', 'theru', 'extension', 'enclave', 'garden', 'gardens', 'phase', 'tenement', 'tenements', 'kudil']);
/** Words that start a sentence but are never part of an address. */
const NOT_ADDRESS = /^(please|pls|plz|send|boat|to|at|in|near|la|the|any|update|on|this|help|need|needed|stuck|urgent|sos|from|and|of|for|is|are|we|our|my|call|contact|tried|reached|rescued|old|couple|family|people|kids|water)$/i;
const GENERIC_ONLY = /^(main road|road|street|st|rd|nagar|colony|cross|block|flats?|apartments?)$/i;

const PHONE = /(?<![\d])(?:\+?\s?91[\s-]?|0)?([6-9](?:[\s-]?\d){9})(?![\d])/g;
const LANDLINE = /(?<![\d])0?44[\s-]?(\d{4})[\s-]?(\d{4})(?![\d])/g;

const asciiRe = new Map<string, RegExp>();
function hasWord(text: string, word: string): boolean {
  let re = asciiRe.get(word);
  if (!re) {
    re = new RegExp(`(^|[^a-z])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}($|[^a-z])`, 'i');
    asciiRe.set(word, re);
  }
  return re.test(text);
}

function matches(text: string, lex: Lexicon): boolean {
  return lex.en.some((w) => hasWord(text, w)) || (lex.ta ?? []).some((w) => text.includes(w));
}

export function findPhones(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(PHONE)) {
    const digits = m[1].replace(/\D/g, '');
    if (digits.length === 10 && !out.includes(digits)) out.push(digits);
  }
  for (const m of text.matchAll(LANDLINE)) {
    const n = `044${m[1]}${m[2]}`;
    if (!out.includes(n)) out.push(n);
  }
  return out;
}

/** "82 year old", "father (70 yrs)", "75 vayasu" count as elderly from 60 up. */
function hasOldAge(text: string): boolean {
  for (const m of text.toLowerCase().matchAll(/\b(\d{2,3})\s*-?\s*(years?|yrs?|year old|yr old|vayasu|வயது)/g)) {
    const age = Number(m[1]);
    if (age >= 60 && age <= 110) return true;
  }
  return false;
}

function headCount(text: string): { people: number | null; families: number | null } {
  const lower = text.toLowerCase();
  let people: number | null = null;
  const pm = /(\d{1,3})\s*\+?\s*(people|persons|peoples|ppl|members|family members|adults|souls|nos|per|pers)\b/.exec(lower)
    ?? /family of (\d{1,2})\b/.exec(lower)
    ?? /(\d{1,3})\s*(பேர்|நபர்)/.exec(text);
  if (pm) people = Number(pm[1]);
  const fm = /(\d{1,3})\s*famil(y|ies)\b/.exec(lower);
  const families = fm ? Number(fm[1]) : null;
  if (people !== null && (people === 0 || people > 500)) people = null;
  return { people, families: families && families <= 300 ? families : null };
}

function waterLevel(text: string): number {
  for (const [level, re] of WATER) if (re.test(text)) return level;
  return 0;
}

/**
 * Finds the address part of a message: the first street word ("Nagar", "Main Road",
 * "Block") with up to three words before it, extended to the next street word in the
 * same phrase, so "Vijaya Nagar Velachery 2nd Main Road" stays whole.
 */
function streetHint(text: string): string | null {
  const clean = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
  const ends = (t: string) => /[,;:]$|[^.]\.$/.test(t) && !/^(no|st|rd|nr)\.$/i.test(t);
  for (const clause of text.split(/[?!\n]+/)) {
    const toks = clause.trim().split(/\s+/);
    const k = toks.findIndex((t) => STREET_KEY.has(clean(t)));
    if (k < 0) continue;
    let end = k;
    for (let j = k + 1; j < toks.length && j <= end + 4; j++) {
      if (ends(toks[j - 1])) break;
      if (STREET_KEY.has(clean(toks[j]))) end = j;
    }
    const countWord = /^(people|persons|per|ppl|members|families|family|incl|kids|adults)/i;
    if (end + 1 < toks.length && !ends(toks[end]) && /^\d+[a-z]{0,2}[,.]?$/i.test(toks[end + 1]) && !countWord.test(toks[end + 2] ?? '')) end++;
    let start = k;
    while (start > 0 && k - start < 3 && !ends(toks[start - 1])) start--;
    if (start >= 2 && /^\d+[\w/-]*,$/.test(toks[start - 1]) && /^no\.?$/i.test(toks[start - 2])) start -= 2;
    const words = toks.slice(start, end + 1);
    while (words.length > 1 && NOT_ADDRESS.test(clean(words[0]))) words.shift();
    const hint = words.join(' ').replace(/^[\s:,-]+|[\s:,.-]+$/g, '');
    if (hint.length < 6 || GENERIC_ONLY.test(hint)) continue;
    return hint.length > 90 ? hint.slice(0, 87) + '…' : hint;
  }
  return null;
}

export function extract(text: string, areas: AreaMatcher): Extracted {
  const phones = findPhones(text);
  const needs = (Object.keys(NEEDS) as NeedId[]).filter((id) => matches(text, NEEDS[id]));
  const vulnerable = (Object.keys(VULNERABLE) as VulnerableId[]).filter((id) => matches(text, VULNERABLE[id]));
  if (!vulnerable.includes('elderly') && hasOldAge(text)) vulnerable.push('elderly');
  const critical = CRITICAL.filter((w) => (/^[\x00-\x7f]+$/.test(w) ? hasWord(text, w) : text.includes(w)));
  if (critical.length && !needs.includes('medical')) needs.push('medical');
  const { people, families } = headCount(text);
  const water = waterLevel(text);
  const found = areas.find(text);

  const resolved = RESOLVED.test(text) || (text.length < 120 && phones.length > 0 && RESOLVED_SHORT.test(text));
  const signals = needs.length + vulnerable.length + (water ? 1 : 0) + (people ? 1 : 0);

  let kind: Extracted['kind'] = 'other';
  if (resolved) kind = 'resolution';
  else if (UNREACHABLE.test(text) && phones.length) kind = 'unreachable';
  else if (OFFER.test(text) && !/\b(no|not|nothing)\s+(available|anything)/i.test(text) && signals <= 2 && !/\b(trapped|stranded|stuck|sos)\b/i.test(text)) kind = 'offer';
  else if (phones.length && (signals > 0 || ASKING.test(text))) kind = 'request';
  else if (!phones.length && signals > 0 && (found.length > 0 || streetHint(text)) && ASKING.test(text)) kind = 'request';

  return { phones, areas: found, needs, critical, vulnerable, people, families, water, street: streetHint(text), kind };
}

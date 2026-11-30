/**
 * Chennai localities, with the spellings people actually type in relief groups.
 * The first entry is the display name. Tamil-script names are matched as plain
 * substrings because word boundaries in JavaScript regexes only cover ASCII.
 */
export const CHENNAI_AREAS: string[][] = [
  ['Velachery', 'velacheri', 'vellachery', 'வேளச்சேரி'],
  ['Pallikaranai', 'pallikarnai', 'pallikaranai marsh', 'பள்ளிக்கரணை'],
  ['Madipakkam', 'madippakkam', 'மடிப்பாக்கம்'],
  ['Medavakkam', 'medavakam', 'மேடவாக்கம்'],
  ['Tambaram', 'tambram', 'தாம்பரம்'],
  ['East Tambaram', 'e tambaram', 'east tambram'],
  ['West Tambaram', 'w tambaram', 'west tambram'],
  ['Mudichur', 'mudichoor', 'முடிச்சூர்'],
  ['Varadharajapuram', 'varadarajapuram', 'varatharajapuram'],
  ['Perungalathur', 'perungalthur', 'பெருங்களத்தூர்'],
  ['Chromepet', 'chrompet', 'குரோம்பேட்டை'],
  ['Pammal', 'பம்மல்'],
  ['Anakaputhur', 'anakaputhoor'],
  ['Pallavaram', 'pallavaram', 'பல்லாவரம்'],
  ['Selaiyur', 'selayur', 'சேலையூர்'],
  ['Sembakkam', 'sembakam', 'செம்பாக்கம்'],
  ['Rajakilpakkam', 'rajakilpakam'],
  ['Gowrivakkam', 'gowrivakam'],
  ['Kodambakkam', 'kodambakam', 'கோடம்பாக்கம்'],
  ['Saidapet', 'saidapettai', 'சைதாப்பேட்டை'],
  ['Ashok Nagar', 'ashoknagar', 'ashok ngr'],
  ['KK Nagar', 'k.k. nagar', 'k k nagar', 'kk ngr'],
  ['Valasaravakkam', 'valasaravakam', 'வளசரவாக்கம்'],
  ['Porur', 'போரூர்'],
  ['Ramapuram', 'ராமாபுரம்'],
  ['Manapakkam', 'manapakam', 'மணப்பாக்கம்'],
  ['Mugalivakkam', 'mugalivakam', 'முகலிவாக்கம்'],
  ['Nesapakkam', 'nesapakam'],
  ['Adyar', 'adayar', 'அடையாறு'],
  ['Kotturpuram', 'kotturpuram', 'கோட்டூர்புரம்'],
  ['Mylapore', 'mylapur', 'மயிலாப்பூர்'],
  ['T Nagar', 't. nagar', 'tnagar', 't.nagar', 'தி நகர்'],
  ['Guindy', 'கிண்டி'],
  ['Nanganallur', 'நங்கநல்லூர்'],
  ['Pazhavanthangal', 'palavanthangal'],
  ['Keelkattalai', 'kilkattalai', 'keelkatalai'],
  ['Kovilambakkam', 'kovilambakam'],
  ['Thoraipakkam', 'thoraipakam', 'துரைப்பாக்கம்'],
  ['Perumbakkam', 'perumbakam', 'பெரும்பாக்கம்'],
  ['Sholinganallur', 'sholinganallur', 'சோழிங்கநல்லூர்'],
  ['Semmancheri', 'semmenchery', 'semmanchery', 'செம்மஞ்சேரி'],
  ['Karapakkam', 'karapakam'],
  ['Perungudi', 'பெருங்குடி'],
  ['Taramani', 'tharamani', 'தரமணி'],
  ['Ekkatuthangal', 'ekkattuthangal', 'ekkaduthangal'],
  ['Jafferkhanpet', 'jaferkhanpet'],
  ['Vadapalani', 'vadapalni', 'வடபழனி'],
  ['Virugambakkam', 'virugambakam', 'விருகம்பாக்கம்'],
  ['Saligramam', 'saligramam', 'சாலிகிராமம்'],
  ['Arumbakkam', 'arumbakam', 'அரும்பாக்கம்'],
  ['Anna Nagar', 'annanagar', 'அண்ணா நகர்'],
  ['Koyambedu', 'koyambedu', 'கோயம்பேடு'],
  ['Kolathur', 'kolatur', 'கொளத்தூர்'],
  ['Villivakkam', 'villivakam', 'வில்லிவாக்கம்'],
  ['Perambur', 'பெரம்பூர்'],
  ['Vyasarpadi', 'vyasarpady', 'வியாசர்பாடி'],
  ['Pulianthope', 'pulianthopu', 'புளியந்தோப்பு'],
  ['Tondiarpet', 'tondiarpettai', 'தண்டையார்பேட்டை'],
  ['Royapuram', 'ராயபுரம்'],
  ['Ennore', 'எண்ணூர்'],
  ['Manali', 'மணலி'],
  ['Tiruvottiyur', 'thiruvottiyur', 'tiruvotriyur', 'திருவொற்றியூர்'],
  ['Madhavaram', 'madavaram', 'மாதவரம்'],
  ['Puzhal', 'புழல்'],
  ['Ambattur', 'அம்பத்தூர்'],
  ['Avadi', 'ஆவடி'],
  ['Mogappair', 'mugappair', 'முகப்பேர்'],
  ['Korattur', 'கொரட்டூர்'],
  ['Kodungaiyur', 'kodungaiyur', 'கொடுங்கையூர்'],
  ['Egmore', 'எழும்பூர்'],
  ['Nungambakkam', 'nungambakam', 'நுங்கம்பாக்கம்'],
  ['Triplicane', 'திருவல்லிக்கேணி'],
  ['Royapettah', 'ராயப்பேட்டை'],
  ['Besant Nagar', 'besantnagar', 'பெசன்ட் நகர்'],
  ['Thiruvanmiyur', 'tiruvanmiyur', 'திருவான்மியூர்'],
  ['Kottivakkam', 'kottivakam'],
  ['Palavakkam', 'palavakam'],
  ['Neelankarai', 'நீலாங்கரை'],
  ['Injambakkam', 'injambakam'],
  ['Ullagaram', 'ullagaram'],
  ['Puzhuthivakkam', 'puzhuthivakam'],
  ['Adambakkam', 'adambakam', 'ஆதம்பாக்கம்'],
  ['Alandur', 'ஆலந்தூர்'],
  ['Meenambakkam', 'meenambakam'],
  ['Kundrathur', 'kundrathur', 'குன்றத்தூர்'],
  ['Gerugambakkam', 'gerugambakam'],
  ['Iyyappanthangal', 'iyyapanthangal', 'ayyappanthangal'],
  ['Mangadu', 'மாங்காடு'],
  ['Poonamallee', 'poonamalle', 'பூந்தமல்லி'],
  ['Thirumullaivoyal', 'tirumullaivoyal'],
];

export interface AreaMatcher {
  find(text: string): string[];
  names: string[];
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isAscii = (s: string) => /^[\x00-\x7f]+$/.test(s);

/**
 * Builds a matcher from the built-in list plus names the volunteer adds
 * (apartment blocks, streets or villages that are not in the list).
 * Longer names win, so "East Tambaram" is not also counted as "Tambaram".
 */
export function buildAreaMatcher(extra: string[] = []): AreaMatcher {
  const groups = [...CHENNAI_AREAS, ...extra.filter(Boolean).map((e) => [e.trim()])];
  const entries: { name: string; alias: string; re: RegExp | null }[] = [];
  for (const g of groups) {
    for (const alias of new Set([g[0], ...g.slice(1)])) {
      const a = alias.toLowerCase();
      // Ascii names use word boundaries and tolerate a missing space or a dot ("t.nagar", "annanagar").
      const pattern = a.split(/[\s.]+/).filter(Boolean).map(escape).join('[\\s.]*');
      const re = isAscii(a) ? new RegExp(`(^|[^a-z])${pattern}($|[^a-z])`, 'i') : null;
      entries.push({ name: g[0], alias: a, re });
    }
  }
  entries.sort((x, y) => y.alias.length - x.alias.length);

  return {
    names: groups.map((g) => g[0]),
    find(text: string) {
      let hay = text.toLowerCase();
      const found: string[] = [];
      for (const e of entries) {
        const hit = e.re ? e.re.exec(hay) : hay.includes(e.alias) ? { index: hay.indexOf(e.alias), 0: e.alias } : null;
        if (!hit) continue;
        if (!found.includes(e.name)) found.push(e.name);
        // Blank out the match so a shorter alias inside it does not match again.
        const start = hit.index;
        const len = hit[0].length;
        hay = hay.slice(0, start) + ' '.repeat(len) + hay.slice(start + len);
      }
      return found;
    },
  };
}

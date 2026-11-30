import { describe, expect, it } from 'vitest';
import { buildAreaMatcher } from '../src/core/areas';
import { extract, findPhones } from '../src/core/extract';
import { parseChat } from '../src/core/parseChat';
import { formatTime, headline, toCsv, whatsappUpdate } from '../src/core/report';
import { triage } from '../src/core/triage';

const areas = buildAreaMatcher();

describe('parseChat', () => {
  it('reads Android 12-hour exports with narrow spaces and multi-line messages', () => {
    const chat = [
      '03/12/23, 9:15 pm - Messages and calls are end-to-end encrypted.',
      '03/12/23, 9:41 pm - Priya: Urgent help',
      'Velachery, 3 people',
      '03/12/23, 9:43 pm - Arun: <Media omitted>',
    ].join('\n');
    const p = parseChat(chat);
    expect(p.messages).toHaveLength(2);
    expect(p.systemLines).toBe(1);
    expect(p.messages[0].text).toBe('Urgent help\nVelachery, 3 people');
    expect(new Date(p.messages[0].time).getHours()).toBe(21);
    expect(new Date(p.messages[0].time).getDate()).toBe(3);
  });

  it('reads iPhone exports with seconds and a left-to-right mark', () => {
    const p = parseChat('‎[04/12/2023, 7:05:12 AM] Kavya: Mudichur need boat 98400 12345');
    expect(p.messages[0].author).toBe('Kavya');
    expect(new Date(p.messages[0].time).getMinutes()).toBe(5);
  });

  it('reads 24-hour exports', () => {
    const p = parseChat('04/12/2023, 21:07 - Ravi: water inside house');
    expect(new Date(p.messages[0].time).getHours()).toBe(21);
  });

  it('switches to month-first when a date proves it', () => {
    const p = parseChat(['12/03/23, 9:00 AM - A: one', '12/14/23, 9:00 AM - A: two'].join('\n'));
    expect(p.dateOrder).toBe('mdy');
    expect(new Date(p.messages[1].time).getMonth()).toBe(11);
  });
});

describe('extract', () => {
  it('finds Indian mobiles in common spellings and ignores longer digit runs', () => {
    expect(findPhones('call +91 98400 12345 or 9840012346, alt 98-400-12347')).toEqual(['9840012345', '9840012346', '9840012347']);
    expect(findPhones('order id 1234567890123')).toEqual([]);
    expect(findPhones('landline 044 2245 6789')).toEqual(['04422456789']);
  });

  it('understands Tamil script', () => {
    const e = extract('வேளச்சேரி ராம் நகர் 4 பேர் சிக்கி உள்ளனர். பாட்டி இருக்கிறார். மருந்து தேவை 9840012345', areas);
    expect(e.areas).toContain('Velachery');
    expect(e.people).toBe(4);
    expect(e.needs).toEqual(expect.arrayContaining(['rescue', 'medical']));
    expect(e.vulnerable).toContain('elderly');
    expect(e.kind).toBe('request');
  });

  it('understands Tanglish', () => {
    const e = extract('Mudichur la maatikittom, kuzhandhai irukku, paal venum. Idupu varai thanni. 9445012345', areas);
    expect(e.areas).toEqual(['Mudichur']);
    expect(e.needs).toEqual(expect.arrayContaining(['rescue', 'milk']));
    expect(e.vulnerable).toContain('infant');
    expect(e.water).toBe(3);
  });

  it('marks dialysis as critical', () => {
    const e = extract('Dialysis patient stuck in Pallikaranai, 3 people, chest deep water. 9876543210', areas);
    expect(e.critical).toContain('dialysis');
    expect(e.water).toBe(4);
  });

  it('prefers the longer place name', () => {
    expect(areas.find('East Tambaram near railway gate')).toEqual(['East Tambaram']);
    expect(areas.find('T.Nagar and Anna nagar')).toEqual(expect.arrayContaining(['T Nagar', 'Anna Nagar']));
  });

  it('tells resolutions, offers and unreachable numbers apart from requests', () => {
    expect(extract('Rescued! 9840012345 family moved to camp', areas).kind).toBe('resolution');
    expect(extract('9840012345 done ✅', areas).kind).toBe('resolution');
    expect(extract('We have 2 boats available in Velachery, call 9000012345', areas).kind).toBe('offer');
    expect(extract('Tried 9840012345, switched off', areas).kind).toBe('unreachable');
    expect(extract('Stay safe everyone', areas).kind).toBe('other');
  });

  it('does not treat a word inside another word as a need', () => {
    expect(extract('managed to reach home', areas).vulnerable).toEqual([]);
  });
});

const CHAT = [
  '03/12/23, 6:10 pm - Ramesh: URGENT. Dialysis patient + 3 people stuck at 12, Ram Nagar 5th Street, Velachery. Chest deep water. Call 98400 11111',
  '03/12/23, 6:40 pm - Divya: Forwarded as received: URGENT. Dialysis patient + 3 people stuck at 12, Ram Nagar 5th Street, Velachery. Call 9840011111',
  '03/12/23, 7:02 pm - Suresh: Pls share!! Dialysis patient Velachery 98400-11111',
  '03/12/23, 7:20 pm - Anitha: Need food for 20 people at Thoraipakkam relief point, 9444022222',
  '03/12/23, 7:45 pm - Karthik: 9444022222 food delivered, done ✅',
  '03/12/23, 8:05 pm - Meena: Old couple trapped in Mudichur, ground floor flooded, no phone with them. Please send boat to Lakshmi Nagar',
  '03/12/23, 8:30 pm - Ravi: Old couple trapped in Mudichur ground floor flooded no phone with them please send boat Lakshmi Nagar',
  '03/12/23, 9:00 pm - Vel: We have boats available near Tambaram, call 9000033333',
  '03/12/23, 9:10 pm - Priya: Milk needed for baby, Madipakkam 9500044444',
  '03/12/23, 9:30 pm - Arun: 9500044444 not reachable',
  '03/12/23, 9:35 pm - Arun: <Media omitted>',
].join('\n');

describe('triage', () => {
  const t = triage(CHAT);

  it('merges forwards of the same SOS', () => {
    const dialysis = t.cases.find((c) => c.phones.includes('9840011111'))!;
    expect(dialysis.sources).toHaveLength(3);
    expect(dialysis.reporters).toBe(3);
    expect(dialysis.area).toBe('Velachery');
    expect(dialysis.street).toMatch(/Ram Nagar 5th Street/);
    expect(dialysis.level).toBe('critical');
  });

  it('merges near-identical requests that have no phone number', () => {
    const couple = t.cases.find((c) => c.area === 'Mudichur')!;
    expect(couple.sources).toHaveLength(2);
    expect(couple.flags).toContain('no-phone');
    expect(couple.vulnerable).toContain('elderly');
  });

  it('closes cases when a later message reports them done', () => {
    const food = t.cases.find((c) => c.phones.includes('9444022222'))!;
    expect(food.status).toBe('resolved');
    expect(food.statusBy?.message.author).toBe('Karthik');
  });

  it('marks unreachable numbers', () => {
    expect(t.cases.find((c) => c.phones.includes('9500044444'))!.status).toBe('unreachable');
  });

  it('keeps offers out of the request list', () => {
    expect(t.offers).toHaveLength(1);
    expect(t.cases.some((c) => c.phones.includes('9000033333'))).toBe(false);
  });

  it('sorts open cases by urgency and counts stats', () => {
    expect(t.cases[0].phones).toContain('9840011111');
    expect(t.cases[0].id).toBe('R001');
    expect(t.stats.messages).toBe(11);
    expect(t.stats.skippedMedia).toBe(1);
    expect(t.stats.duplicatesMerged).toBe(3);
    expect(t.stats.resolved).toBe(1);
    expect(t.stats.open).toBe(2);
  });

  it('reopens a case when the family asks again after being marked rescued', () => {
    const again = triage([
      '03/12/23, 6:00 pm - A: Need boat Adyar 9840055555 4 people',
      '03/12/23, 7:00 pm - B: 9840055555 rescued',
      '03/12/23, 9:00 pm - C: Still stuck!! nobody came. Adyar 9840055555 4 people need boat',
    ].join('\n'));
    expect(again.cases[0].status).toBe('open');
    expect(again.cases[0].flags).toContain('asked-again');
  });

  it('flags requests not heard from in 12 hours', () => {
    const old = triage(['03/12/23, 6:00 am - A: Need food Porur 9840066666', '03/12/23, 11:00 pm - B: any update all?'].join('\n'));
    expect(old.cases[0].flags).toContain('stale');
  });

  it('learns extra place names from the volunteer', () => {
    const t2 = triage('03/12/23, 6:00 pm - A: Need boat at Green Acres apartments 9840077777', { extraAreas: ['Green Acres'] });
    expect(t2.cases[0].area).toBe('Green Acres');
  });
});

describe('report', () => {
  const t = triage(CHAT);

  it('writes a WhatsApp update with open cases only', () => {
    const text = whatsappUpdate(t.cases, 'All areas', t.stats.end);
    expect(text).toContain('*All areas: 2 open requests*');
    expect(text).toContain('R001');
    expect(text).not.toContain('9444022222');
    expect(text).not.toMatch(/94440 22222/);
  });

  it('writes a readable headline', () => {
    expect(headline(t.cases[0])).toMatch(/^Dialysis patient · 3 people · chest-deep/);
  });

  it('escapes CSV cells and neutralises spreadsheet formulas', () => {
    const csv = toCsv([{ ...t.cases[0], text: '=HYPERLINK("x")', street: 'a, b' }]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain('"a, b"');
  });

  it('formats times without depending on the locale', () => {
    expect(formatTime(new Date(2023, 11, 3, 21, 5).getTime(), true)).toBe('3 Dec, 9:05 PM');
    expect(formatTime(new Date(2023, 11, 3, 0, 30).getTime())).toBe('12:30 AM');
  });
});

describe('details', () => {
  it('reads ages of 60 and over as elderly', () => {
    expect(extract('insulin over for diabetic father (70 yrs) Tambaram 9840012345', areas).vulnerable).toContain('elderly');
    expect(extract('my 35 year old brother needs food, Porur 9840012345', areas).vulnerable).not.toContain('elderly');
  });

  it('keeps a case open but warns when a number was unreachable before more forwards arrived', () => {
    const t = triage([
      '03/12/23, 6:00 pm - A: Need boat Adyar 9840088888',
      '03/12/23, 6:30 pm - B: 9840088888 switched off',
      '03/12/23, 7:00 pm - C: Pls share: Need boat Adyar 9840088888',
    ].join('\n'));
    expect(t.cases[0].status).toBe('open');
    expect(t.cases[0].flags).toContain('unreachable-reported');
  });
});

describe('street hints', () => {
  it('keeps the address and drops the words around it', () => {
    expect(extract('Any update on this?? Vijaya Nagar Velachery 2nd Main Road, old couple stranded 9840012345', areas).street).toBe('Vijaya Nagar Velachery 2nd Main Road');
    expect(extract('stuck at No. 12, Ram Nagar 5th Street, Velachery 9840012345', areas).street).toBe('No. 12, Ram Nagar 5th Street');
    expect(extract('Please send boat to main road, Thoraipakkam 9840012345', areas).street).toBeNull();
    expect(extract('Medavakkam Jalladianpet road 8 people need rescue 9840012345', areas).street).toBe('Medavakkam Jalladianpet road');
    expect(extract('Perumbakkam TNUHDB Block 34 la 40 families 9840012345', areas).street).toBe('Perumbakkam TNUHDB Block 34');
  });
});

describe('ranking', () => {
  it('never ranks a critical medical need below High', () => {
    const t = triage('01/12/26, 7:31 pm - A: Adyar dialysis patient, ambulance needed 9840012399');
    expect(['high', 'critical']).toContain(t.cases[0].level);
  });
});

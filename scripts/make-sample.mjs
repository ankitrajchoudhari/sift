// Writes public/sample-chat.txt: a synthetic WhatsApp export from a Chennai flood
// relief group. Every name, number and address is made up. The phone numbers use
// a 90000 series and the app refuses to dial numbers from the sample file.
import { writeFileSync } from 'node:fs';

let seed = 20261128;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = (a) => a[Math.floor(rand() * a.length)];
const between = (a, b) => a + Math.floor(rand() * (b - a + 1));

const members = ['Arun K', 'Divya S', 'Karthik R', 'Meena', 'Suresh Babu', 'Priya V', 'Vignesh', 'Lakshmi', 'Ravi Ward 182', 'Anitha', 'Rahul', 'Sowmya', 'Prakash', 'Deepa', 'Mohan Volunteer', 'Gayathri', 'Hari', 'Nithya', 'Sathish', 'Fathima', 'Joseph', 'Kavin', 'Revathi', 'Bala', 'Imran', 'Shalini', 'Ganesh', 'Uma', 'Vinoth', 'Ashwin'];

let n = 0;
const phone = () => {
  n++;
  const d = String(10000 + n * 37).slice(-5);
  return `90000 ${d}`;
};
const raw = (p) => p.replace(' ', '');

// Households: [area, street, language, build(phone) -> request text]
const H = [
  ['Velachery', 'Ram Nagar 5th Street', 'en', (p) => `URGENT. Dialysis patient + 3 people stuck at No. 12, Ram Nagar 5th Street, Velachery. Chest deep water inside. Dialysis due tomorrow morning. Call ${p}`],
  ['Pallikaranai', 'Kamakoti Nagar 3rd Main Road', 'en', (p) => `SOS Pallikaranai Kamakoti Nagar 3rd Main Road. 82 year old grandmother bedridden on ground floor, water at waist level. Need boat. Son: ${p}`],
  ['Mudichur', 'Lakshmi Nagar', 'tanglish', (p) => `Mudichur Lakshmi Nagar la 6 per maatikittom. Kuzhandhai irukku (8 months). Paal venum, idupu varai thanni. Pls help ${p}`],
  ['Mudichur', 'Rayappa Nagar', 'ta', (p) => `முடிச்சூர் ராயப்பா நகர் 2வது தெரு. 5 பேர் சிக்கி உள்ளனர். கர்ப்பிணி பெண் இருக்கிறார். படகு தேவை. ${p}`],
  ['Madipakkam', 'Kuberan Nagar 7th Street', 'en', (p) => `Madipakkam Kuberan Nagar 7th Street, family of 4 on first floor. Ground floor fully flooded. Need drinking water and food. ${p}`],
  ['Tambaram', 'Kannan Avenue', 'en', (p) => `West Tambaram Kannan Avenue - insulin over for diabetic father (70 yrs). Pharmacy closed. Anyone can bring insulin? ${p}`],
  ['Perumbakkam', 'TNUHDB tenements Block 34', 'tanglish', (p) => `Perumbakkam TNUHDB Block 34 la 40 families. Current illa, saapadu illa 2 days ah. Kudika thanni venum urgent. Contact ${p}`],
  ['Semmancheri', 'Ezhil Nagar', 'en', (p) => `Semmancheri Ezhil Nagar - water entered house, 3 kids and elderly mother. Need to evacuate to relief camp. ${p}`],
  ['Velachery', 'Vijaya Nagar 2nd Main Road', 'en', (p) => `Vijaya Nagar Velachery 2nd Main Road, old couple stranded on terrace since morning. No food. Neighbour number ${p}`],
  ['Manapakkam', 'Brindavan Nagar', 'en', (p) => `Manapakkam Brindavan Nagar 4 people trapped, knee deep water inside house, need boat to shift to Porur. ${p}`],
  ['Mugalivakkam', 'Sakthi Nagar', 'ta', (p) => `முகலிவாக்கம் சக்தி நகர். வீட்டுக்குள் தண்ணீர். 3 பேர். உணவு மற்றும் குடிநீர் தேவை. ${p}`],
  ['Thoraipakkam', 'Kumaran Kudil', 'en', (p) => `Thoraipakkam Kumaran Kudil, pregnant lady in labour pain, ambulance not able to enter, water knee deep. Please send boat to main road. ${p}`],
  ['Saidapet', 'Jones Road', 'en', (p) => `Saidapet Jones Road near bridge, 15 people from slum moved to terrace of school. Need food packets and blankets. ${p}`],
  ['Kotturpuram', 'Chitra Nagar', 'tanglish', (p) => `Kotturpuram Chitra Nagar la thatha bedridden, oxygen cylinder kaali aagiduchu. Urgent oxygen venum!! ${p}`],
  ['Ennore', 'Kamaraj Nagar', 'en', (p) => `Ennore Kamaraj Nagar - oil mixed flood water, 6 families need shelter and drinking water. ${p}`],
  ['Keelkattalai', 'Easwaran Nagar', 'en', (p) => `Keelkattalai Easwaran Nagar 2nd cross, 3 people + baby. Milk powder finished. Phone battery low. ${p}`],
  ['Varadharajapuram', 'Ashtalakshmi Nagar', 'tanglish', (p) => `Varadharajapuram Ashtalakshmi Nagar la neck level thanni. 7 per terrace la irukom. Padagu anupunga please ${p}`],
  ['Perungudi', 'Seevaram', 'en', (p) => `Perungudi Seevaram, 2 senior citizens alone, need medicines for BP and sugar. ${p}`],
  ['Velachery', 'Tansi Nagar', 'en', (p) => `Tansi Nagar Velachery 12th street - wheelchair user, cannot walk, family of 5 wants to evacuate. ${p}`],
  ['Pallikaranai', 'Narayanapuram', 'ta', (p) => `பள்ளிக்கரணை நாராயணபுரம். 4 பேர். பால் மற்றும் உணவு தேவை. குழந்தை இருக்கிறது. ${p}`],
  ['Madipakkam', 'Sadasivam Nagar', 'en', (p) => `Sadasivam Nagar Madipakkam - candles and power bank needed, 2 people, water ankle deep. ${p}`],
  ['Mudichur', 'Varadharaja Nagar', 'en', (p) => `Mudichur Varadharaja Nagar - injured man, leg cut on debris, bleeding. Need doctor or ambulance. ${p}`],
  ['Tambaram', 'Irumbuliyur', 'tanglish', (p) => `Irumbuliyur Tambaram la 3 families, food illa morning la irundhu. Help pannunga ${p}`],
  ['Medavakkam', 'Jalladianpet Road', 'en', (p) => `Medavakkam Jalladianpet road 8 people incl 2 kids, waist deep water, need rescue. ${p}`],
  ['Ramapuram', 'Bharathi Salai', 'en', (p) => `Ramapuram Bharathi Salai - elderly woman needs her BP tablets, 1 person. ${p}`],
];

const prefixes = ['', '', '', 'Forwarded as received: ', '*URGENT* pls share\n', 'Pls share in all groups 🙏\n', 'Received in another group:\n', 'Any update on this?? '];
const resolveTpl = [
  (p) => `${p} family evacuated by NDRF boat ✅`,
  (p) => `Reached them, moved to the corporation school camp. ${p}`,
  (p) => `${p} rescued`,
  (p) => `${p} - help reached, food and water given`,
  (p) => `${p} மீட்கப்பட்டனர். பாதுகாப்பாக உள்ளனர்`,
  (p) => `Spoke to ${p}, they are safe now, shifted to relatives house`,
];
const chatter = ['Stay safe everyone 🙏', 'Power cut in Adyar since 4 am', 'Any news from Mudichur side?', 'IMD red alert till tomorrow evening', 'Pls do not forward old messages without checking', 'Velachery main road fully flooded, avoid', 'Is Tambaram railway station open?', 'Network very weak here', 'Thank you volunteers ❤️', 'Corporation helpline 1913 busy', 'Water receding slowly in Saidapet', 'Who is coordinating Pallikaranai?', 'Good morning all, rain stopped for now', 'Can someone confirm if GST road is open', 'Pls keep this group only for help requests'];
const offers = [
  (p) => `We have 2 boats available near Velachery 100 ft road. Call ${p}`,
  (p) => `Food packets for 200 people available at Madipakkam Ram Nagar marriage hall. Contact ${p}`,
  (p) => `Free medical camp running at Tambaram Christian college gate, doctors available. ${p}`,
  (p) => `Volunteers available with tractor in Perumbakkam, can provide transport. ${p}`,
  (p) => `We can provide drinking water cans in Thoraipakkam area, call ${p}`,
];

const start = new Date(2026, 10, 28, 5, 40).getTime();
const end = new Date(2026, 10, 29, 13, 30).getTime();
const events = [];
const at = (t, author, text) => events.push({ t, author, text });

H.forEach(([, , , build], i) => {
  const p = phone();
  const text = build(p);
  // Early requests (first 5) are from the first morning and never followed up, so they go stale.
  const first = i < 3 ? start + between(0, 3) * 3_600_000 : start + between(17, 30) * 3_600_000;
  const copies = i === 0 ? 12 : i < 6 ? between(4, 9) : between(1, 5);
  for (let k = 0; k < copies; k++) {
    const t = Math.min(end - 600_000, first + k * between(8, 50) * 60_000);
    const pre = k === 0 ? '' : pick(prefixes);
    const body = k > 0 && rand() < 0.25 ? text.replace(p, raw(p)) : text;
    at(t, pick(members), pre + body);
  }
  // About a third get resolved, two numbers turn out unreachable, one family asks again after being "rescued".
  if ([1, 4, 6, 10, 12, 14, 18, 20, 22].includes(i)) at(first + between(2, 6) * 3_600_000, pick(members), pick(resolveTpl)(p));
  if (i === 15) at(first + 9 * 3_600_000, pick(members), `Tried ${p} 5 times, switched off`);
  if (i === 23) at(first + 40 * 60_000, pick(members), `${p} not reachable, anyone in Medavakkam can check?`);
  if (i === 7) {
    at(first + 2 * 3_600_000, pick(members), `${p} rescued`);
    at(first + 5 * 3_600_000, pick(members), `NOBODY CAME. still stuck. Semmancheri Ezhil Nagar 3 kids and elderly mother, water rising. ${p}`);
  }
});

// Requests that arrive with no phone number at all.
at(start + 9 * 3_600_000, 'Gayathri', 'Old couple trapped in Kotturpuram Chitra Nagar 2nd street, no phone with them. Please send boat');
at(start + 10 * 3_600_000, 'Bala', 'Old couple trapped Kotturpuram Chitra Nagar 2nd street no phone with them please send boat!!');
at(start + 15 * 3_600_000, 'Uma', 'Someone said 20 people need food at Ennore Kamaraj Nagar church, no contact number');

offers.forEach((o, i) => at(start + (4 + i * 5) * 3_600_000, pick(members), o(phone())));
for (let k = 0; k < 70; k++) at(start + between(0, Math.floor((end - start) / 60_000)) * 60_000, pick(members), pick(chatter));
for (let k = 0; k < 28; k++) at(start + between(0, Math.floor((end - start) / 60_000)) * 60_000, pick(members), pick(['<Media omitted>', '<Media omitted>', 'This message was deleted']));

events.sort((a, b) => a.t - b.t);
const pad = (x) => String(x).padStart(2, '0');
const stamp = (t) => {
  const d = new Date(t);
  const h = d.getHours();
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}, ${((h + 11) % 12) + 1}:${pad(d.getMinutes())} ${h < 12 ? 'am' : 'pm'}`;
};
const lines = [`${stamp(start - 3_600_000)} - Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them.`, `${stamp(start - 3_000_000)} - Arun K created group "Chennai Rain Relief - South"`];
for (const e of events) lines.push(`${stamp(e.t)} - ${e.author}: ${e.text}`);
writeFileSync(new URL('../public/sample-chat.txt', import.meta.url), lines.join('\n') + '\n');
console.log(`${events.length} messages, ${H.length} households`);

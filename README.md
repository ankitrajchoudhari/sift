# Sift

**Turns a flood-relief WhatsApp group into one rescue list: duplicate forwards merged, people already reached taken off, most urgent first.**

Live: https://sift-relief.vercel.app

During the Chennai floods of 2015 and 2023, help requests moved through WhatsApp groups. The same SOS was forwarded dozens of times, often with the area cut off or the time lost, and messages about families who had been rescued hours earlier kept circulating. Volunteers with a boat or a van had to scroll hundreds of messages to work out who still needed them.

Sift reads the group's exported chat and gives a coordinator what they need to dispatch:

- **One row per household.** Every forward of the same SOS is merged by phone number, and near-identical messages with no number are merged by wording. The sample chat goes from 109 help messages to 27 households.
- **Who was already reached.** Replies like "rescued", "reached, safe now", "done ✅" or "மீட்கப்பட்டனர்" that mention the number close the case. If the family asks again later, the case reopens with a warning.
- **Most urgent first, with the reasons shown.** The score adds up visible points: critical medical needs (dialysis, oxygen, labour), water level from ankle-deep to the roof, infants, elderly, pregnant or bedridden people, head count and needs.
- **Warnings a coordinator would want.** Not heard from in 12 hours, forwarded by many people (viral forwards are often old), no number to call, a number someone could not get through to.
- **English, Tamil and Tanglish.** "maatikittom", "paal venum", "idupu varai thanni", "படகு தேவை" are all understood.
- **Back to the field.** Copy a clean update to paste into WhatsApp, download a CSV for a control room, or print a call sheet that still works when phones die. Offers of help (boats, food, transport) are listed separately, with offers in the selected area first.

## Privacy

The chat is read inside the browser tab. There is no server and no analytics. The page's Content Security Policy only allows connections to its own origin, so the code cannot send the chat anywhere even by mistake. Marks a volunteer makes ("reached", "unreachable") are kept in that browser's local storage.

## Try it

Open the live site and click **Try a sample flood chat**. The sample is synthetic: every name, number and address is made up, and the app will not dial numbers from it.

To use a real group: on Android, open the group › ⋮ › More › Export chat › Without media. On iPhone, open the group › tap its name › Export Chat › Without Media (use the `_chat.txt` inside the zip).

## How it works

| Step | File |
| --- | --- |
| Parse Android (12 and 24 hour) and iPhone export formats, multi-line messages, day-first or month-first dates | `src/core/parseChat.ts` |
| Find phone numbers, Chennai localities (with Tamil and common misspellings), streets, needs, vulnerable people, head count and water level | `src/core/extract.ts`, `src/core/areas.ts` |
| Merge forwards, apply "rescued" and "not reachable" replies, score and flag | `src/core/triage.ts` |
| WhatsApp update, CSV (formula-safe) and headlines | `src/core/report.ts` |

There is no AI model in the loop. Every decision is a rule a volunteer can read, and the expanded view of a request shows the exact messages and points behind its rank.

Places that are not in the built-in list (an apartment block, a village) can be added from the sidebar.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 28 tests
npm run sample   # write public/sample-chat.txt (also runs before dev and build)
```

## Limits

Sift sorts messages; it does not verify them. Call before you dispatch. A message with no number and no place cannot be acted on, and Sift says so instead of guessing.

## Design notes

- **Type:** Atkinson Hyperlegible Next and Atkinson Hyperlegible Mono, made by the Braille Institute for low-vision readers. Volunteers read phone numbers off this screen at night, often tired and on a phone, so 0 and O, 1 and l must never be confused. Tamil text uses Noto Sans Tamil.
- **Depth gauge:** each request carries a small figure with the reported water level drawn on it, like the flood-depth marks painted on Chennai walls after 2015. Chest-deep reads at a glance in a long list.
- **Icons:** who is at risk (elderly, infant, pregnant, disabled) comes first, then what they need. Rescue is a lifebuoy because a boat is hard to recognise at 20 px.

## License

MIT

3D icons in `public/img` are from [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft, MIT License.

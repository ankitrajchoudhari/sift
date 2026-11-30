import { useRef, useState, type DragEvent } from 'react';

export interface LoadedChat {
  name: string;
  text: string;
  /** The built-in synthetic chat: its numbers must never be dialled. */
  sample: boolean;
}

const MAX_BYTES = 25 * 1024 * 1024;

async function readChat(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error('That file is over 25 MB. Export the chat "Without media" and try again.');
  if (/\.zip$/i.test(file.name)) throw new Error('That is a .zip. Open it on your phone or computer and drop the _chat.txt file inside.');
  const text = await file.text();
  if (!/\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4},?\s+\d{1,2}:\d{2}/.test(text.slice(0, 5000))) {
    throw new Error('This does not look like a WhatsApp chat export. Use "Export chat" from the group menu and pick "Without media".');
  }
  return text;
}

export function Intake({ onLoad }: { onLoad: (chat: LoadedChat) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);

  const take = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      onLoad({ name: file.name.replace(/\.txt$/i, ''), text: await readChat(file), sample: false });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read that file.');
    } finally {
      setBusy(false);
    }
  };

  const sample = async () => {
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/sample-chat.txt');
      if (!res.ok) throw new Error();
      onLoad({ name: 'Chennai Rain Relief - South (sample)', text: await res.text(), sample: true });
    } catch {
      setError('Could not load the sample chat. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    void take(e.dataTransfer.files[0]);
  };

  return (
    <div className="intake">
      <header className="intake-head">
        <Logo />
        <span className="intake-tag">for flood-relief volunteers</span>
      </header>

      <section className="intake-main">
        <h1>Turn a relief group's WhatsApp chaos into one rescue list.</h1>
        <p className="lede">
          During a flood, the same SOS is forwarded dozens of times, people who were rescued hours ago are still being shared, and the
          family on a roof gets lost under "stay safe all". Drop the group's chat export here. Sift merges the forwards, notices who was
          already reached, and lists every household that still needs help, most urgent first.
        </p>

        <div
          className={`drop ${over ? 'drop-over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
        >
          <p className="drop-title">Drop the exported chat (.txt) here</p>
          <div className="drop-actions">
            <button className="btn btn-primary" onClick={() => input.current?.click()} disabled={busy}>
              Choose chat file
            </button>
            <button className="btn" onClick={sample} disabled={busy}>
              Try a sample flood chat
            </button>
          </div>
          <input ref={input} type="file" accept=".txt,text/plain" hidden onChange={(e) => void take(e.target.files?.[0])} />
          {error && (
            <p className="drop-error" role="alert">
              {error}
            </p>
          )}
          <p className="drop-note">The file is read inside this tab. Sift has no server, and this page's security policy stops it from sending your chat anywhere.</p>
        </div>
      </section>

      <section className="intake-help">
        <div>
          <h2>Export a WhatsApp group</h2>
          <dl className="how">
            <dt>Android</dt>
            <dd>Open the group, tap ⋮ › More › Export chat › Without media. Save or send the .txt to the device you use for Sift.</dd>
            <dt>iPhone</dt>
            <dd>Open the group, tap its name › Export Chat › Without Media. If you get a .zip, open it and use _chat.txt.</dd>
          </dl>
        </div>
        <div>
          <h2>What it reads</h2>
          <ul className="reads">
            <li>English, Tamil and Tanglish: "maatikittom", "paal venum", "படகு தேவை"</li>
            <li>Phone numbers in any spelling, Chennai localities and street names</li>
            <li>Needs: boat, medicine, dialysis, oxygen, food, drinking water, milk, shelter</li>
            <li>Who is at risk: elderly, infants, pregnant women, bedridden people</li>
            <li>Water level, from ankle-deep to "on the terrace"</li>
            <li>Replies like "rescued", "reached, safe now" or "switched off"</li>
          </ul>
        </div>
      </section>

      <footer className="intake-foot">
        Sift sorts messages; it does not verify them. Call before you dispatch. Open source on{' '}
        <a href="https://github.com/ankitrajchoudhari/sift" target="_blank" rel="noreferrer">
          GitHub
        </a>
        .
      </footer>
    </div>
  );
}

export function Logo() {
  return (
    <span className="logo" aria-label="Sift">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <rect x="2" y="4" width="20" height="3" rx="1.5" />
        <rect x="5.5" y="10.5" width="13" height="3" rx="1.5" />
        <rect x="9" y="17" width="6" height="3" rx="1.5" className="logo-drop" />
      </svg>
      Sift
    </span>
  );
}

import { useRef, useState, type DragEvent } from 'react';
import { DepthGauge, Icon } from './Visuals';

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
      <section className="hero">
        <header className="intake-head">
          <Logo />
          <span className="intake-tag">for flood-relief volunteers</span>
          <a className="intake-src" href="https://github.com/ankitrajchoudhari/sift" target="_blank" rel="noreferrer">
            Source on GitHub
          </a>
        </header>

        <div className="hero-grid">
          <div className="hero-copy">
            <h1>Turn a relief group's WhatsApp chaos into one rescue list.</h1>
            <p className="lede">
              During a flood the same SOS is forwarded dozens of times, people rescued hours ago are still being shared, and the family on
              a roof gets lost under "stay safe all". Drop the group's chat export here. Sift merges the forwards, notices who was already
              reached, and lists every household that still needs help, most urgent first.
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
              <p className="drop-note">
                <Icon name="locked" label="" size={16} />
                Read inside this tab. Sift has no server, and the page's security policy blocks it from sending your chat anywhere.
              </p>
            </div>
          </div>

          <BeforeAfter />
        </div>
      </section>

      <section className="intake-help">
        <div className="help-col">
          <Icon name="mobile_phone" label="" size={40} />
          <h2>Export the group chat</h2>
          <dl className="how">
            <dt>Android</dt>
            <dd>Open the group, tap ⋮ › More › Export chat › Without media. Send the .txt to the device you use for Sift.</dd>
            <dt>iPhone</dt>
            <dd>Open the group, tap its name › Export Chat › Without Media. If you get a .zip, open it and use _chat.txt.</dd>
          </dl>
        </div>
        <div className="help-col">
          <Icon name="speech_balloon" label="" size={40} />
          <h2>What Sift reads</h2>
          <ul className="reads">
            <li>English, Tamil and Tanglish: "maatikittom", "paal venum", "படகு தேவை"</li>
            <li>Phone numbers in any spelling, Chennai localities and street names</li>
            <li>Boat, medicine, dialysis, oxygen, food, drinking water, milk, shelter</li>
            <li>Elderly people, infants, pregnant women, bedridden people</li>
            <li>Water level, from ankle-deep to "on the terrace"</li>
            <li>Replies like "rescued", "reached, safe now" or "switched off"</li>
          </ul>
        </div>
        <div className="help-col">
          <Icon name="printer" label="" size={40} />
          <h2>What you hand to rescue teams</h2>
          <ul className="reads">
            <li>A ranked list with the reason behind every score, so you can overrule it</li>
            <li>A ready-to-paste WhatsApp update for the group, most urgent first</li>
            <li>A printed call sheet with tick boxes, for when phones die</li>
            <li>A CSV for the control room, and the offers of boats, food and transport</li>
          </ul>
        </div>
      </section>

      <footer className="intake-foot">
        Sift sorts messages; it does not verify them. Call before you dispatch. MIT licensed. 3D icons: Fluent Emoji by Microsoft (MIT).
      </footer>
    </div>
  );
}

/** What Sift does, drawn with the same pieces the board uses: twelve forwards in, one ranked household out. */
function BeforeAfter() {
  return (
    <figure className="ba" aria-label="Example: twelve forwarded messages become one rescue request">
      <div className="ba-chat">
        <div className="ba-chat-head">
          <span>Chennai Rain Relief - South</span>
          <span className="ba-count mono">1,214 unread</span>
        </div>
        <div className="bubble">
          <span className="bubble-fwd">Forwarded many times</span>
          URGENT dialysis patient stuck at No. 12 Ram Nagar 5th St Velachery, 3 people, chest deep water. Pls send boat 90000 10037
        </div>
        <div className="bubble bubble-me">dialysis patient velachery ram nagar 9000010037 plz share</div>
        <div className="bubble">Stay safe all 🙏</div>
        <div className="bubble">boat venum ram nagar 5th street, dialysis patient. call 90000-10037</div>
        <p className="ba-more mono">+ 8 more forwards of the same number</p>
      </div>

      <figcaption className="ba-arrow">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d="M12 3v15m0 0-6-6m6 6 6-6" />
        </svg>
        Sift merges them into one household
      </figcaption>

      <div className="ba-card case lvl-critical">
        <div className="case-main">
          <DepthGauge level={4} />
          <div className="ba-card-body">
            <span className="case-id mono">R001</span>
            <span className="level level-critical">Critical</span>
            <span className="case-headline">
              <span className="case-icons">
                <Icon name="ring_buoy" label="Boat / rescue" />
                <Icon name="pill" label="Medical" />
              </span>
              Dialysis patient · 3 people · chest-deep · needs boat
            </span>
            <span className="case-where">No. 12, Ram Nagar 5th Street, Velachery</span>
          </div>
          <div className="case-side">
            <span className="phone mono">90000 10037</span>
            <span className="seen mono">12× by 10</span>
          </div>
        </div>
      </div>
    </figure>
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

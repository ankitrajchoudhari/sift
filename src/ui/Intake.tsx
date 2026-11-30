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
          <a className="intake-src" href="https://github.com/ankitrajchoudhari/sift" target="_blank" rel="noreferrer">
            GitHub
          </a>
        </header>

        <div className="hero-grid">
          <div className="hero-copy">
            <h1>
              WhatsApp chaos in.
              <br />
              <span className="h1-out">One rescue list out.</span>
            </h1>
            <p className="lede">Drop a flood-relief group's chat. Sift merges the forwards and puts the most urgent family first.</p>

            <div
              className={`drop ${over ? 'drop-over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(true);
              }}
              onDragLeave={() => setOver(false)}
              onDrop={drop}
            >
              <div className="drop-actions">
                <button className="btn btn-primary btn-big" onClick={() => input.current?.click()} disabled={busy}>
                  Drop or choose a chat
                </button>
                <button className="btn btn-big" onClick={sample} disabled={busy}>
                  Try a sample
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
                Stays in this browser. Nothing is uploaded.
              </p>
              <details className="how">
                <summary>How do I export a WhatsApp chat?</summary>
                <p>
                  <b>Android:</b> group ⋮ › More › Export chat › Without media.
                </p>
                <p>
                  <b>iPhone:</b> group name › Export Chat › Without Media. Use the _chat.txt inside the .zip.
                </p>
              </details>
            </div>
          </div>

          <div className="stickers" aria-label="Sift understands Tamil, English and Tanglish">
            <Sticker text="படகு தேவை" meaning="boat needed" tone="yellow" lang="ta" className="s1" />
            <Sticker text="maatikittom" meaning="we're stuck" tone="ink" lang="en" className="s2" />
            <Sticker text="குடிநீர்" meaning="drinking water" tone="blue" lang="ta" className="s3" />
            <Sticker text="மொட்டை மாடி" meaning="on the terrace" tone="red" lang="ta" className="s4" />
            <p className="stickers-note">Tamil, English and Tanglish, read the way people actually type.</p>
          </div>
        </div>
      </section>

      <section className="proof">
        <h2 className="proof-title">
          12 forwards. <span>One family.</span>
        </h2>
        <BeforeAfter />
      </section>

      <section className="tiles">
        <Tile icon="ring_buoy" title="Most urgent first" line="Every rank shows its reasons." />
        <Tile icon="speech_balloon" title="Post back to the group" line="One tap WhatsApp update." />
        <Tile icon="printer" title="Print a call sheet" line="Still works when phones die." />
      </section>

      <footer className="intake-foot">Sift sorts messages; it does not verify them. Call before you dispatch. MIT licensed. Icons: Fluent Emoji (Microsoft, MIT).</footer>
    </div>
  );
}

type Tone = 'yellow' | 'ink' | 'blue' | 'red';

/** A die-cut sticker: white cut line, dark outline, coloured letters, and the meaning written underneath by hand. */
function Sticker({ text, meaning, tone, lang, className }: { text: string; meaning: string; tone: Tone; lang: 'ta' | 'en'; className: string }) {
  return (
    <figure className={`sticker sticker-${tone} sticker-${lang} ${className}`}>
      <span className="st-word" lang={lang === 'ta' ? 'ta' : 'en-IN'} aria-hidden="true">
        <span className="st-cut">{text}</span>
        <span className="st-line">{text}</span>
        <span className="st-fill">{text}</span>
      </span>
      <figcaption className="st-meaning">
        <span className="sr-only">{text} means </span>
        {meaning}
      </figcaption>
    </figure>
  );
}

function Tile({ icon, title, line }: { icon: string; title: string; line: string }) {
  return (
    <div className="tile">
      <Icon name={icon} label="" size={52} />
      <h3>{title}</h3>
      <p>{line}</p>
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
        Sift
      </figcaption>

      <div className="ba-card case lvl-critical">
        <div className="case-main">
          <DepthGauge level={4} />
          <div className="case-toggle">
            <span className="case-top">
              <span className="level level-critical">Critical</span>
              <span className="case-id mono">R001</span>
              <span className="case-age">12 forwards</span>
            </span>
            <span className="case-title">Dialysis patient</span>
            <span className="case-tags">
              <span className="case-icons">
                <Icon name="ring_buoy" label="Boat / rescue" />
                <Icon name="pill" label="Medical" />
              </span>
              <span className="tag">3 people</span>
              <span className="tag">chest-deep</span>
            </span>
            <span className="case-where">No. 12, Ram Nagar 5th Street, Velachery</span>
          </div>
        </div>
        <div className="ba-call mono">90000 10037</div>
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

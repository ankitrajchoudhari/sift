import { useState, type ReactNode } from 'react';
import type { NeedId } from '../core/extract';
import { formatAge, formatPhone, formatTime, headline, LEVEL_LABEL, NEED_LABEL, whatsappUpdate } from '../core/report';
import { STALE_HOURS, VIRAL_REPORTERS, type Case, type Flag, type Status } from '../core/triage';
import { useCopy } from './useCopy';
import { CaseIcons, DepthGauge, NeedIcon } from './Visuals';

interface Props {
  cases: Case[];
  scopeName: string;
  asOf: number | null;
  sample: boolean;
  needs: NeedId[];
  onNeeds: (n: NeedId[]) => void;
  showClosed: boolean;
  closedCount: number;
  onShowClosed: (v: boolean) => void;
  query: string;
  onQuery: (q: string) => void;
  onMark: (c: Case, s: Status | null) => void;
  marked: (c: Case) => boolean;
}

const NEED_ORDER: NeedId[] = ['rescue', 'medical', 'water', 'food', 'milk', 'shelter', 'power'];

const FLAG_TEXT: Record<Flag, (c: Case) => string> = {
  'no-phone': () => 'No number to call',
  'no-area': () => 'Area not mentioned',
  stale: () => `Not heard from in ${STALE_HOURS}+ hours. Confirm before sending a team`,
  viral: (c) => `Forwarded by ${c.reporters} people. Viral forwards are often old`,
  'asked-again': () => 'Asked again after being marked rescued',
  'unreachable-reported': () => 'Someone could not get through on this number',
};

export function CaseList(p: Props) {
  const toggleNeed = (n: NeedId) => p.onNeeds(p.needs.includes(n) ? p.needs.filter((x) => x !== n) : [...p.needs, n]);
  const open = p.cases.filter((c) => c.status === 'open');

  return (
    <>
      <div className="board-head">
        <h2 className="board-title">
          {p.scopeName}
          <span className="board-count mono">{open.length} open</span>
        </h2>
        <input className="search" type="search" value={p.query} onChange={(e) => p.onQuery(e.target.value)} placeholder="Search a number, street or R-id" aria-label="Search requests" />
      </div>
      <div className="filters" role="group" aria-label="Filter by need">
        {NEED_ORDER.map((n) => (
          <button key={n} className={`chip ${p.needs.includes(n) ? 'chip-on' : ''}`} aria-pressed={p.needs.includes(n)} onClick={() => toggleNeed(n)}>
            <NeedIcon need={n} size={16} />
            {NEED_LABEL[n]}
          </button>
        ))}
        <label className="toggle">
          <input type="checkbox" checked={p.showClosed} onChange={(e) => p.onShowClosed(e.target.checked)} />
          Show reached ({p.closedCount})
        </label>
      </div>

      {p.cases.length === 0 ? (
        <p className="empty">{p.query || p.needs.length ? 'Nothing matches these filters.' : 'No open requests here.'}</p>
      ) : (
        <ol className="cases">
          {p.cases.map((c) => (
            <CaseRow key={c.id + c.phones.join()} c={c} {...p} />
          ))}
        </ol>
      )}
    </>
  );
}

function CaseRow({ c, asOf, sample, onMark, marked }: { c: Case } & Props) {
  const [open, setOpen] = useState(false);
  const [copied, copy] = useCopy();
  const age = asOf !== null ? formatAge(asOf - c.lastSeen) : '';
  const streetHasArea = c.street && c.area && c.street.toLowerCase().includes(c.area.toLowerCase());
  const where = [c.street, streetHasArea ? null : c.area].filter(Boolean).join(', ') || 'Location not given';

  return (
    <li className={`case lvl-${c.level} st-${c.status}`}>
      <div className="case-main">
        <DepthGauge level={c.water} />
        <button className="case-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
          <span className="case-id mono">{c.id}</span>
          <span className={`level level-${c.level}`}>{c.status === 'open' ? LEVEL_LABEL[c.level] : c.status === 'resolved' ? 'Reached' : 'Unreachable'}</span>
          <span className="case-headline">
            <CaseIcons c={c} />
            {headline(c)}
          </span>
          <span className="case-where">{where}</span>
        </button>
        <div className="case-side">
          <div className="phones">
            {c.phones.length === 0 && <span className="muted">No number</span>}
            {c.phones.map((ph) =>
              sample ? (
                <span key={ph} className="phone mono" title="Sample numbers are made up and cannot be dialled">
                  {formatPhone(ph)}
                </span>
              ) : (
                <a key={ph} className="phone mono" href={`tel:${ph.startsWith('044') ? ph : '+91' + ph}`}>
                  {formatPhone(ph)}
                </a>
              ),
            )}
          </div>
          <span className="seen mono">
            {c.sources.length > 1 ? `${c.sources.length}× by ${c.reporters}` : 'once'} · {age} ago
          </span>
        </div>
      </div>
      {c.flags.length > 0 && (
        <ul className="flags">
          {c.flags.map((f) => (
            <li key={f} className={`flag flag-${f}`}>
              {FLAG_TEXT[f](c)}
            </li>
          ))}
        </ul>
      )}

      {open && (
        <div className="case-detail">
          <div className="detail-grid">
            <section>
              <h3>Why it is ranked here</h3>
              <table className="reasons">
                <tbody>
                  {c.reasons.map((r) => (
                    <tr key={r.label}>
                      <td>{r.label}</td>
                      <td className="mono num">+{r.points}</td>
                    </tr>
                  ))}
                  <tr className="reasons-total">
                    <td>Urgency score (max 100)</td>
                    <td className="mono num">{c.score}</td>
                  </tr>
                </tbody>
              </table>
              {c.otherAreas.length > 0 && <p className="note">Also mentions: {c.otherAreas.join(', ')}.</p>}
              {c.statusBy && (
                <p className="note">
                  {c.status === 'resolved' ? 'Marked reached' : 'Reported unreachable'} by <b>{c.statusBy.message.author}</b> at {formatTime(c.statusBy.message.time, true)}: “{c.statusBy.message.text}”
                </p>
              )}
              <div className="actions">
                {c.status !== 'resolved' && (
                  <button className="btn btn-small" onClick={() => onMark(c, 'resolved')}>
                    Mark reached
                  </button>
                )}
                {c.status === 'open' && (
                  <button className="btn btn-small" onClick={() => onMark(c, 'unreachable')}>
                    Mark unreachable
                  </button>
                )}
                {c.status !== 'open' && (
                  <button className="btn btn-small" onClick={() => onMark(c, 'open')}>
                    Reopen
                  </button>
                )}
                {marked(c) && (
                  <button className="btn btn-small btn-quiet" onClick={() => onMark(c, null)}>
                    Undo my mark
                  </button>
                )}
                <button className="btn btn-small" onClick={() => copy(whatsappUpdate([{ ...c, status: 'open' }], c.area ?? 'Request', asOf, 1))}>
                  {copied ? 'Copied' : 'Copy this request'}
                </button>
              </div>
            </section>
            <section>
              <h3>
                Every message about it <span className="muted">({c.sources.length})</span>
              </h3>
              <ol className="sources">
                {c.sources.map((s) => (
                  <li key={s.message.index}>
                    <span className="src-meta mono">
                      {formatTime(s.message.time, true)} · {s.message.author} · line {s.message.line}
                    </span>
                    <p className="src-text">{highlight(s.message.text, c.phones)}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
          {c.reporters >= VIRAL_REPORTERS && <p className="note">Many people forwarding a message means it spread, not that it is new. Check the first and last times above.</p>}
        </div>
      )}
    </li>
  );
}

/** Marks the phone numbers inside the original text, whatever spacing the sender used. */
function highlight(text: string, phones: string[]): ReactNode {
  if (!phones.length) return text;
  const tail = (p: string) => (p.startsWith('044') ? p.slice(3) : p);
  const re = new RegExp(`(${phones.map((p) => tail(p).split('').join('[\\s-]?')).join('|')})`, 'g');
  return text.split(re).map((part, i) => (i % 2 === 1 ? <mark key={i}>{part}</mark> : part));
}

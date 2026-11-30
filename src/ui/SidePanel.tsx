import { formatTime, toCsv, whatsappUpdate } from '../core/report';
import type { Case, Offer } from '../core/triage';
import type { AreaScope } from './AreaList';
import { useCopy } from './useCopy';

interface Props {
  cases: Case[];
  offers: Offer[];
  scope: AreaScope;
  scopeName: string;
  asOf: number | null;
  fileName: string;
}

function download(name: string, text: string) {
  // Byte-order mark so Excel opens Tamil text correctly.
  const url = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SidePanel({ cases, offers, scope, scopeName, asOf, fileName }: Props) {
  const [copied, copy] = useCopy();
  const update = whatsappUpdate(cases, scopeName, asOf);
  const open = cases.filter((c) => c.status === 'open').length;

  // Offers in the selected area first: a boat in Velachery is what a Velachery volunteer needs.
  const areaName = scope.kind === 'area' ? scope.name : null;
  const sortedOffers = [...offers].sort((a, b) => Number(b.info.areas.includes(areaName ?? '')) - Number(a.info.areas.includes(areaName ?? '')) || b.message.time - a.message.time);

  const slug = `${fileName}-${scopeName}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  return (
    <aside className="side" aria-label="Share and export">
      <section className="panel">
        <h2 className="col-title">Send an update to the group</h2>
        <pre className="wa-preview">{update}</pre>
        <div className="panel-actions">
          <button className="btn btn-primary" onClick={() => copy(update)} disabled={!open}>
            {copied ? 'Copied. Paste it in WhatsApp' : 'Copy for WhatsApp'}
          </button>
          <button className="btn" onClick={() => download(`${slug || 'sift'}.csv`, toCsv(cases))}>
            Download CSV
          </button>
          <button className="btn" onClick={() => window.print()}>
            Print list
          </button>
        </div>
        <p className="hint">A printed list still works when phones die. Rescue teams can tick households off on paper.</p>
      </section>

      <section className="panel">
        <h2 className="col-title">
          Offers of help <span className="muted">({offers.length})</span>
        </h2>
        {sortedOffers.length === 0 ? (
          <p className="hint">No one in this chat has offered boats, food or transport yet.</p>
        ) : (
          <ul className="offers">
            {sortedOffers.map((o) => (
              <li key={o.message.index} className={areaName && o.info.areas.includes(areaName) ? 'offer-here' : ''}>
                <span className="src-meta mono">
                  {formatTime(o.message.time, true)} · {o.message.author}
                </span>
                <p>{o.message.text}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}

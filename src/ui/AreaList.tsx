import { useState, type FormEvent } from 'react';
import type { Case } from '../core/triage';

export type AreaScope = { kind: 'all' } | { kind: 'none' } | { kind: 'area'; name: string };

interface Props {
  cases: Case[];
  scope: AreaScope;
  onScope: (s: AreaScope) => void;
  extraAreas: string[];
  onExtraAreas: (a: string[]) => void;
}

interface Row {
  scope: AreaScope;
  label: string;
  open: number;
  critical: number;
  high: number;
  top: number;
}

function rows(cases: Case[]): Row[] {
  const byArea = new Map<string, Case[]>();
  for (const c of cases) {
    const k = c.area ?? '';
    if (!byArea.has(k)) byArea.set(k, []);
    byArea.get(k)!.push(c);
  }
  const make = (scope: AreaScope, label: string, list: Case[]): Row => {
    const open = list.filter((c) => c.status === 'open');
    return {
      scope,
      label,
      open: open.length,
      critical: open.filter((c) => c.level === 'critical').length,
      high: open.filter((c) => c.level === 'high').length,
      top: Math.max(0, ...open.map((c) => c.score)),
    };
  };
  const areas = [...byArea.entries()]
    .filter(([k]) => k)
    .map(([k, list]) => make({ kind: 'area', name: k }, k, list))
    .sort((a, b) => b.critical - a.critical || b.top - a.top || b.open - a.open || a.label.localeCompare(b.label));
  const none = byArea.get('');
  return [make({ kind: 'all' }, 'All areas', cases), ...areas, ...(none ? [make({ kind: 'none' }, 'Area not given', none)] : [])];
}

const same = (a: AreaScope, b: AreaScope) => a.kind === b.kind && (a.kind !== 'area' || (b.kind === 'area' && a.name === b.name));

export function AreaList({ cases, scope, onScope, extraAreas, onExtraAreas }: Props) {
  const list = rows(cases);
  const [draft, setDraft] = useState('');

  const add = (e: FormEvent) => {
    e.preventDefault();
    const names = draft.split(',').map((s) => s.trim()).filter((s) => s.length > 1);
    if (!names.length) return;
    onExtraAreas([...new Set([...extraAreas, ...names])]);
    setDraft('');
  };

  return (
    <nav className="areas" aria-label="Areas">
      <h2 className="col-title">Areas</h2>
      <label className="area-select">
        <span className="sr-only">Area</span>
        <select
          value={scope.kind === 'area' ? scope.name : scope.kind}
          onChange={(e) => {
            const v = e.target.value;
            onScope(v === 'all' ? { kind: 'all' } : v === 'none' ? { kind: 'none' } : { kind: 'area', name: v });
          }}
        >
          {list.map((r) => (
            <option key={r.label} value={r.scope.kind === 'area' ? r.scope.name : r.scope.kind}>
              {r.label} ({r.open} open)
            </option>
          ))}
        </select>
      </label>
      <ul className="area-list">
        {list.map((r) => (
          <li key={r.label}>
            <button className={`area ${same(r.scope, scope) ? 'area-on' : ''} ${r.scope.kind !== 'area' ? 'area-meta' : ''} ${r.open === 0 ? 'area-done' : ''}`} onClick={() => onScope(r.scope)} aria-current={same(r.scope, scope)}>
              <span className="area-name">{r.label}</span>
              <span className="area-counts mono">
                {r.critical > 0 && <span className="dot dot-critical" title={`${r.critical} critical`}>{r.critical}</span>}
                {r.high > 0 && <span className="dot dot-high" title={`${r.high} high`}>{r.high}</span>}
                <span className="area-open" title="Open requests">{r.open}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <form className="extra" onSubmit={add}>
        <label htmlFor="extra-areas" className="extra-label">
          Missing a place? Add apartment, street or village names, separated by commas.
        </label>
        <div className="extra-row">
          <input id="extra-areas" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Green Acres, Ezhil Nagar" />
          <button className="btn btn-small" type="submit">
            Add
          </button>
        </div>
        {extraAreas.length > 0 && (
          <p className="extra-list">
            {extraAreas.map((a) => (
              <button key={a} type="button" className="chip chip-x" onClick={() => onExtraAreas(extraAreas.filter((x) => x !== a))} title={`Remove ${a}`}>
                {a} <span aria-hidden="true">×</span>
              </button>
            ))}
          </p>
        )}
      </form>
    </nav>
  );
}

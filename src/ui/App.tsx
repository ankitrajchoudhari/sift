import { useEffect, useMemo, useState } from 'react';
import type { NeedId } from '../core/extract';
import { triage, type Case, type Status } from '../core/triage';
import { AreaList, type AreaScope } from './AreaList';
import { CaseList } from './CaseList';
import { Intake, type LoadedChat } from './Intake';
import { Readout } from './Readout';
import { SidePanel } from './SidePanel';
import { fileId, loadExtraAreas, loadMarks, saveExtraAreas, saveMarks } from './storage';

/** Marks are keyed by phone number (or first line for number-less cases) so they survive re-sorting. */
export const caseKey = (c: Case) => c.phones[0] ?? `line${c.sources[0].message.line}`;

const STATUS_ORDER: Record<Status, number> = { open: 0, unreachable: 1, resolved: 2 };

export function App() {
  const [chat, setChat] = useState<LoadedChat | null>(null);
  const [extraAreas, setExtraAreas] = useState<string[]>(loadExtraAreas);
  const [marks, setMarks] = useState<Record<string, Status>>({});
  const [scope, setScope] = useState<AreaScope>({ kind: 'all' });
  const [needs, setNeeds] = useState<NeedId[]>([]);
  const [showClosed, setShowClosed] = useState(false);
  const [query, setQuery] = useState('');

  const id = useMemo(() => (chat ? fileId(chat.text) : ''), [chat]);
  useEffect(() => setMarks(id ? loadMarks(id) : {}), [id]);

  const result = useMemo(() => (chat ? triage(chat.text, { extraAreas }) : null), [chat, extraAreas]);

  // Hand-made marks override what Sift worked out from the chat.
  const cases = useMemo(() => {
    if (!result) return [];
    const withMarks = result.cases.map((c) => {
      const m = marks[caseKey(c)];
      return m && m !== c.status ? { ...c, status: m, statusBy: null } : c;
    });
    return withMarks.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || b.score - a.score || b.lastSeen - a.lastSeen);
  }, [result, marks]);

  const inScope = useMemo(
    () => cases.filter((c) => (scope.kind === 'all' ? true : scope.kind === 'none' ? !c.area : c.area === scope.name)),
    [cases, scope],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    return inScope.filter((c) => {
      if (!showClosed && c.status === 'resolved') return false;
      if (needs.length && !needs.some((n) => c.needs.includes(n))) return false;
      if (!q) return true;
      if (digits.length >= 4 && c.phones.some((p) => p.includes(digits))) return true;
      return c.id.toLowerCase() === q || c.sources.some((s) => s.message.text.toLowerCase().includes(q)) || (c.street ?? '').toLowerCase().includes(q);
    });
  }, [inScope, showClosed, needs, query]);

  const mark = (c: Case, status: Status | null) => {
    const next = { ...marks };
    if (status === null) delete next[caseKey(c)];
    else next[caseKey(c)] = status;
    setMarks(next);
    saveMarks(id, next);
  };

  const updateAreas = (areas: string[]) => {
    setExtraAreas(areas);
    saveExtraAreas(areas);
  };

  if (!chat || !result) return <Intake onLoad={(c) => { setChat(c); setScope({ kind: 'all' }); setNeeds([]); setQuery(''); }} />;

  const scopeName = scope.kind === 'all' ? 'All areas' : scope.kind === 'none' ? 'Area not given' : scope.name;
  const closed = inScope.filter((c) => c.status === 'resolved').length;

  return (
    <div className="app">
      <Readout chat={chat} stats={result.stats} cases={cases} onClose={() => setChat(null)} />
      <div className="workspace">
        <AreaList cases={cases} scope={scope} onScope={setScope} extraAreas={extraAreas} onExtraAreas={updateAreas} />
        <main className="board" aria-label="Requests">
          <CaseList
            cases={visible}
            scopeName={scopeName}
            asOf={result.stats.end}
            sample={chat.sample}
            needs={needs}
            onNeeds={setNeeds}
            showClosed={showClosed}
            closedCount={closed}
            onShowClosed={setShowClosed}
            query={query}
            onQuery={setQuery}
            onMark={mark}
            marked={(c) => caseKey(c) in marks}
          />
        </main>
        <SidePanel cases={inScope} offers={result.offers} scope={scope} scopeName={scopeName} asOf={result.stats.end} fileName={chat.name} />
      </div>
    </div>
  );
}

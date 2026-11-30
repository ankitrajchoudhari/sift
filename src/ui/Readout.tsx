import { formatTime } from '../core/report';
import type { Case, Triage } from '../core/triage';
import { Logo, type LoadedChat } from './Intake';

interface Props {
  chat: LoadedChat;
  stats: Triage['stats'];
  cases: Case[];
  onClose: () => void;
}

/** The top bar and a one-line account of what Sift did with the chat. */
export function Readout({ chat, stats, cases, onClose }: Props) {
  const open = cases.filter((c) => c.status === 'open');
  const critical = open.filter((c) => c.level === 'critical').length;
  const resolved = cases.filter((c) => c.status === 'resolved').length;
  const span = stats.start !== null && stats.end !== null ? `${formatTime(stats.start, true)} to ${formatTime(stats.end, true)}` : '';

  return (
    <header className="topbar">
      <div className="topbar-row">
        <Logo />
        <div className="file">
          <span className="file-name" title={span}>
            {chat.name.replace(/\s*\(sample\)$/, '')}
          </span>
          {chat.sample && (
            <span className="badge badge-sample" title="Sample chat: names and numbers are made up">
              Sample data
            </span>
          )}
        </div>
        <span className="local-note" title="Sift runs entirely in this browser tab">
          Nothing uploaded
        </span>
        <button className="btn btn-quiet" onClick={onClose}>
          New chat
        </button>
      </div>
      <dl className="stats" aria-label="What Sift did">
        <Stat n={open.length} label="still open" />
        <Stat n={critical} label="critical" tone="crit" />
        <Stat n={resolved} label="reached" tone="ok" />
        <Stat n={stats.duplicatesMerged} label="forwards merged" wide />
        <Stat n={stats.messages} label="messages read" wide />
      </dl>
    </header>
  );
}

function Stat({ n, label, tone, wide }: { n: number; label: string; tone?: 'crit' | 'ok'; wide?: boolean }) {
  return (
    <div className={`stat ${tone ? 'stat-' + tone : ''} ${wide ? 'stat-wide' : ''}`}>
      <dt>{label}</dt>
      <dd>{n}</dd>
    </div>
  );
}

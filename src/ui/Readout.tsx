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
          <span className="file-name">{chat.name}</span>
          {chat.sample && <span className="badge badge-sample">Sample chat: names and numbers are made up</span>}
          <span className="file-meta">{span}</span>
        </div>
        <span className="local-note" title="Sift runs entirely in this browser tab">
          Read in this browser. Nothing uploaded.
        </span>
        <button className="btn btn-quiet" onClick={onClose}>
          Open another chat
        </button>
      </div>
      <p className="pipeline mono" aria-label="What Sift did">
        <span>
          <b>{stats.messages}</b> messages
        </span>
        <span className="arrow">→</span>
        <span>
          <b>{stats.requestMessages}</b> asked for help
        </span>
        <span className="arrow">→</span>
        <span>
          <b>{cases.length}</b> households
        </span>
        <span className="pipe-detail">
          {stats.duplicatesMerged} repeat forwards merged, {resolved} reached, {open.length} still open
          {critical > 0 && (
            <>
              , <span className="crit-text">{critical} critical</span>
            </>
          )}
        </span>
      </p>
    </header>
  );
}

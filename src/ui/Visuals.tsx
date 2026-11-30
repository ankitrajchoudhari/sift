import type { NeedId, VulnerableId } from '../core/extract';
import { NEED_LABEL, VULNERABLE_LABEL } from '../core/report';
import type { Case } from '../core/triage';

/** Fluent 3D emoji (MIT, Microsoft) served from /img. Picked to read at 20px on a phone. */
const NEED_ICON: Record<NeedId, string> = {
  rescue: 'ring_buoy',
  medical: 'pill',
  water: 'droplet',
  food: 'pot_of_food',
  milk: 'baby_bottle',
  shelter: 'house',
  power: 'battery',
};

const VULNERABLE_ICON: Record<VulnerableId, string> = {
  elderly: 'old_woman',
  infant: 'baby',
  pregnant: 'pregnant_woman',
  disabled: 'person_in_manual_wheelchair',
};

export function Icon({ name, label, size = 20 }: { name: string; label: string; size?: number }) {
  return <img className="icon" src={`/img/${name}.png`} width={size} height={size} alt={label} title={label} loading="lazy" decoding="async" />;
}

export const NeedIcon = ({ need, size }: { need: NeedId; size?: number }) => <Icon name={NEED_ICON[need]} label={NEED_LABEL[need]} size={size} />;

/** Who is at risk, then what they need: the two things a dispatcher scans for first. */
export function CaseIcons({ c }: { c: Case }) {
  if (!c.vulnerable.length && !c.needs.length) return null;
  return (
    <span className="case-icons" aria-hidden="true">
      {c.vulnerable.map((v) => (
        <Icon key={v} name={VULNERABLE_ICON[v]} label={VULNERABLE_LABEL[v]} />
      ))}
      {c.needs.map((n) => (
        <NeedIcon key={n} need={n} />
      ))}
    </span>
  );
}

export const DEPTH_SHORT = ['', 'ankle-deep', 'knee-deep', 'waist-deep', 'chest-deep', 'on the roof'];

const DEPTH = ['Water level not mentioned', 'Ankle-deep', 'Knee-deep', 'Waist-deep', 'Chest-deep', 'Neck-deep or on the roof'];
/** How far up a standing adult the water reaches, as a share of the gauge height. */
const FILL = [0, 0.1, 0.27, 0.48, 0.68, 0.9];

/**
 * A flood-depth marker like the ones painted on Chennai walls after 2015:
 * a standing figure with the water drawn to the reported level.
 */
export function DepthGauge({ level, size = 44 }: { level: number; size?: number }) {
  const ground = 53;
  const top = ground - FILL[level] * 48;
  const label = DEPTH[level] ?? DEPTH[0];
  return (
    <svg className={`gauge gauge-${level}`} viewBox="0 0 30 56" width={(size * 30) / 56} height={size} role="img" aria-label={label}>
      <title>{label}</title>
      {[1, 2, 3, 4, 5].map((l) => (
        <line key={l} className="gauge-tick" x1="26" x2={l === level ? 30 : 28.5} y1={ground - FILL[l] * 48} y2={ground - FILL[l] * 48} />
      ))}
      <g className="gauge-figure">
        <circle cx="13" cy="9" r="4.2" />
        <path d="M8.2 16.5c0-1.6 1.3-2.8 2.9-2.8h3.8c1.6 0 2.9 1.2 2.9 2.8v13.2h-2.4V53h-2.3V38h-1.2v15H9.6V29.7H8.2z" />
      </g>
      {level > 0 && (
        <path className="gauge-water" d={`M1 ${top} q3.5 -2.2 7 0 t7 0 t7 0 t7 0 V${ground} H1z`} />
      )}
      <line className="gauge-ground" x1="1" x2="29" y1={ground} y2={ground} />
    </svg>
  );
}

import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { CloseIcon, IconButton } from '@/shared/ui';

const MAX_ROWS = 8;

type Labels = { add: string; remove: string };

/** Мөрүүдийн жагсаалт: Enter дарвал шинэ мөр нэмж, түүн рүү шилжинэ */
function useRows<T>(rows: T[], onChange: (next: T[]) => void, blank: T) {
  const box = useRef<HTMLDivElement>(null);
  const add = () => {
    if (rows.length >= MAX_ROWS) return;
    onChange([...rows, blank]);
    requestAnimationFrame(() => {
      const row = box.current?.querySelectorAll('.admin__row');
      row?.[row.length - 1]?.querySelector('input')?.focus();
    });
  };
  const onEnter = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
  const remove = (i: number) => onChange(rows.filter((_, n) => n !== i));
  return { box, add, onEnter, remove };
}

function Shell({ title, labels, count, add, box, error, children }: {
  title?: string; labels: Labels; count: number; add: () => void; box: React.RefObject<HTMLDivElement | null>; error?: ReactNode; children: ReactNode;
}) {
  return (
    <div className="admin__rows" ref={box}>
      {title && <h3 className="panel__title">{title}</h3>}
      {children}
      {error}
      {count < MAX_ROWS && <button type="button" className="pill pill--sm pill--dashed" onClick={add}>+ {labels.add}</button>}
    </div>
  );
}

/** Нэг мөр текст (онцлог, арчилгаа) */
export function TextRows({ title, values, onChange, labels, error }: { title: string; values: string[]; onChange: (next: string[]) => void; labels: Labels; error?: ReactNode }) {
  const r = useRows(values, onChange, '');
  return (
    <Shell title={title} labels={labels} count={values.length} add={r.add} box={r.box} error={error}>
      {values.map((v, i) => (
        <div className="admin__row" key={i}>
          <input className="control" type="text" maxLength={120} value={v} aria-label={`${title} ${i + 1}`} onKeyDown={r.onEnter} onChange={(e) => onChange(values.map((x, n) => (n === i ? e.target.value : x)))} />
          <IconButton aria-label={labels.remove} onClick={() => r.remove(i)}><CloseIcon size={14} /></IconButton>
        </div>
      ))}
    </Shell>
  );
}

type PairLike = { label: string; value: string };

/** "Нэр — утга" мөрүүд (материал) */
export function PairRows<T extends PairLike>({ title, rows, onChange, blank, labels, holders, error }: {
  title?: string; rows: T[]; onChange: (next: T[]) => void; blank: T; labels: Labels; holders: readonly [string, string]; error?: ReactNode;
}) {
  const r = useRows(rows, onChange, blank);
  const set = (i: number, patch: Partial<PairLike>) => onChange(rows.map((x, n) => (n === i ? { ...x, ...patch } : x)));
  return (
    <Shell title={title} labels={labels} count={rows.length} add={r.add} box={r.box} error={error}>
      {rows.map((x, i) => (
        <div className="admin__row" key={i}>
          <input className="control" type="text" maxLength={60} placeholder={holders[0]} value={x.label} aria-label={holders[0]} onChange={(e) => set(i, { label: e.target.value })} />
          <input className="control" type="text" maxLength={120} placeholder={holders[1]} value={x.value} aria-label={holders[1]} onKeyDown={r.onEnter} onChange={(e) => set(i, { value: e.target.value })} />
          <IconButton aria-label={labels.remove} onClick={() => r.remove(i)}><CloseIcon size={14} /></IconButton>
        </div>
      ))}
    </Shell>
  );
}

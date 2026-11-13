import { useEffect, useRef, useState } from 'react';

export type SelectOption = { value: string; label: string; count?: number; disabled?: boolean };

type Props = {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  /** Товчны өмнөх шошго (жишээ: "Ангилал") */
  label: string;
};

/**
 * Glass dropdown сонголт. Гараас: ↑/↓ зөөх, Enter сонгох, Esc хаах. Гадна дарахад хаагдана.
 * Нэмэлт `count` өгвөл сонголт бүрийн баруун талд тоо гарна.
 */
export function Select({ value, options, onChange, label }: Props) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    addEventListener('pointerdown', onDown);
    return () => removeEventListener('pointerdown', onDown);
  }, [open]);

  const openMenu = () => {
    setHi(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const pick = (o: SelectOption) => {
    if (o.disabled) return;
    onChange(o.value);
    setOpen(false);
  };
  const move = (dir: 1 | -1) => {
    let i = hi;
    for (let n = 0; n < options.length; n++) {
      i = (i + dir + options.length) % options.length;
      if (!options[i].disabled) break;
    }
    setHi(i);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return setOpen(false);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return openMenu();
      return move(e.key === 'ArrowDown' ? 1 : -1);
    }
    if ((e.key === 'Enter' || e.key === ' ') && open) {
      e.preventDefault();
      pick(options[hi]);
    }
  };

  return (
    <div className="select" ref={root} onKeyDown={onKeyDown}>
      <button
        type="button"
        className="control select__btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openMenu())}
      >
        <span className="select__label">{label}</span>
        <b className="select__value">{current?.label}</b>
        <svg className="select__chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul className="select__menu glass" role="listbox" aria-label={label}>
          {options.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              aria-disabled={o.disabled}
              className={`select__opt${o.value === value ? ' on' : ''}${i === hi ? ' hi' : ''}${o.disabled ? ' off' : ''}`}
              onPointerEnter={() => !o.disabled && setHi(i)}
              onClick={() => pick(o)}
            >
              <span>{o.label}</span>
              {o.count !== undefined && <em>{o.count}</em>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

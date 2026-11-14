import type { ReactNode } from 'react';
import type { EnForm, Pair, ProductForm } from './types';

export const EMPTY_EN: EnForm = { name: '', summary: '', description: '', highlights: [''], care: [''], materials: [{ label: '', value: '' }], colors: {} };

/** Монгол мөрүүд нэмэгдэж/хасагдахад англи мөрүүд индексээр хамт хөдөлнө (дундаас хасвал тэр индексийг хасна) */
export function follow<T>(en: T[], before: unknown[], after: unknown[], blank: T): T[] {
  const cur = before.map((_, i) => en[i] ?? blank);
  if (after.length > before.length) return [...cur, ...after.slice(before.length).map(() => blank)];
  if (after.length === before.length) return cur;
  const at = after.findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(before[i]));
  return cur.filter((_, i) => i !== (at < 0 ? after.length : at));
}

/** Формын англи хувилбарыг барааны одоогийн мөрүүдтэй тааруулна (засвар нээхэд) */
export const fitEn = (f: { highlights: string[]; care: string[]; materials: Pair[] }, en: Partial<EnForm> = {}): EnForm => ({
  ...EMPTY_EN, ...en,
  highlights: f.highlights.map((_, i) => en.highlights?.[i] ?? ''),
  care: f.care.map((_, i) => en.care?.[i] ?? ''),
  materials: f.materials.map((_, i) => en.materials?.[i] ?? { label: '', value: '' }),
  colors: en.colors ?? {},
});

type Props = {
  form: ProductForm;
  onChange: (en: EnForm) => void;
  labels: { name: string; summary: string; description: string; highlights: string; care: string; materials: string; color: string };
  error?: ReactNode;
};

const Line = ({ value, hint, max, onChange, label }: { value: string; hint: string; max: number; onChange: (v: string) => void; label: string }) => (
  <input className="control" type="text" maxLength={max} value={value} placeholder={hint} aria-label={label} onChange={(e) => onChange(e.target.value)} />
);

/** Барааны англи хувилбарын талбарууд: монгол хувилбартай ижил байрлал, мөр бүрийн placeholder нь монгол текст */
export function EnFields({ form, onChange, labels, error }: Props) {
  const en = form.en;
  const patch = (p: Partial<EnForm>) => onChange({ ...en, ...p });
  const at = <T,>(list: T[], i: number, v: T) => list.map((x, n) => (n === i ? v : x));
  const rows = (key: 'highlights' | 'care', title: string) => (
    <div className="admin__rows">
      <h3 className="panel__title">{title}</h3>
      {form[key].map((mn, i) => (
        <Line key={i} value={en[key][i] ?? ''} hint={mn} max={120} label={`${title} ${i + 1}`} onChange={(v) => patch({ [key]: at(form[key].map((_, n) => en[key][n] ?? ''), i, v) })} />
      ))}
    </div>
  );
  const area = (key: 'summary' | 'description', title: string, max: number, rowsN: number) => (
    <label className="field">
      <span className="field__label">{title}</span>
      <span className="area control">
        <textarea className="area__text" rows={rowsN} maxLength={max} value={en[key]} placeholder={form[key]} onChange={(e) => patch({ [key]: e.target.value })} />
        <span className="area__count">{en[key].length} / {max}</span>
      </span>
    </label>
  );
  return (
    <div className="group glass about">
      <div>
        <label className="field">
          <span className="field__label">{labels.name}</span>
          <Line value={en.name} hint={form.name} max={80} label={labels.name} onChange={(v) => patch({ name: v })} />
        </label>
        {area('summary', labels.summary, 160, 2)}
        {area('description', labels.description, 1000, 5)}
        {error}
      </div>
      <div>
        {rows('highlights', labels.highlights)}
        {rows('care', labels.care)}
        <div className="admin__rows">
          <h3 className="panel__title">{labels.materials}</h3>
          {form.materials.map((m, i) => {
            const cur = en.materials[i] ?? { label: '', value: '' };
            const set = (p: Partial<Pair>) => patch({ materials: at(form.materials.map((_, n) => en.materials[n] ?? { label: '', value: '' }), i, { ...cur, ...p }) });
            return (
              <div className="admin__row" key={i}>
                <Line value={cur.label} hint={m.label} max={60} label={labels.materials} onChange={(v) => set({ label: v })} />
                <Line value={cur.value} hint={m.value} max={120} label={labels.materials} onChange={(v) => set({ value: v })} />
              </div>
            );
          })}
        </div>
        {form.colors.length > 0 && (
          <div className="admin__rows">
            <h3 className="panel__title">{labels.color}</h3>
            {form.colors.map((c) => (
              <Line key={c.id} value={en.colors[c.id] ?? ''} hint={c.name} max={30} label={c.name} onChange={(v) => patch({ colors: { ...en.colors, [c.id]: v } })} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

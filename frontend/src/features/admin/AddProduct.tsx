import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react';
import { usePrefs } from '@/shared/prefs';
import { paths } from '@/shared/router';
import { readPhoto } from '@/shared/image';
import { ApiError } from '@/shared/api';
import { CloseIcon, IconButton, ImageIcon } from '@/shared/ui';
import { getToken } from '@/features/auth';
import { customProducts, getCategories, getColors, productDiagram, productImage, setCustomProducts, useCatalog, type CustomProduct } from '@/features/catalog';
import { adminApi } from './api';
import { Photos } from './Photos';
import { EMPTY_EN, EnFields, fitEn, follow } from './EnFields';
import { PairRows, TextRows } from './Rows';
import type { ColorPick, Pair, ProductForm, ProductFormErrors } from './types';

type TextKey = 'name' | 'price' | 'oldPrice' | 'weight' | 'leadMin' | 'leadMax';
type ErrorKey = keyof ProductFormErrors;

const EMPTY: ProductForm = {
  name: '', category: '', price: '', oldPrice: '', summary: '', description: '', highlights: [''], care: [''],
  materials: [{ label: '', value: '' }], weight: '', leadMin: '', leadMax: '', colors: [], photos: [], diagram: '', en: EMPTY_EN,
};
const BLANK_PAIR: Pair = { label: '', value: '' };
const MAX_PHOTOS = 9; // үндсэн + 8 нэмэлт (backend-тэй ижил)

/** Tab сольж буцаж ирэхэд бөглөсөн мэдээлэл алдагдахгүй (санах ойд л) */
let draft: ProductForm | null = null;

const num = (v: string) => Number(v.replace(/\s/g, ''));

/**
 * Засах: барааны одоогийн мэдээллээр форм бөглөнө. Хуучин зургууд серверийн URL-аар харагдана;
 * илгээхдээ toKeep() тэдгээрийг 'keep:N' / 'keep' болгоно (backend хуучин зургийг хадгална).
 */
function formFromProduct(c: CustomProduct): ProductForm {
  const str = (n: number | undefined) => (n === undefined ? '' : String(n));
  return {
    name: c.name, category: c.category, price: str(c.price), oldPrice: str(c.oldPrice), summary: c.summary, description: c.description,
    highlights: c.highlights.length ? c.highlights : [''], care: c.care.length ? c.care : [''],
    materials: c.materials.length ? c.materials : [{ label: '', value: '' }],
    weight: str(c.weight),
    leadMin: str(c.lead.min), leadMax: str(c.lead.max), colors: c.colors,
    photos: Array.from({ length: c.photos + 1 }, (_, i) => productImage(c.id, i, c.updatedAt)),
    diagram: c.diagram ? productDiagram(c.id, c.updatedAt) : '',
    en: fitEn(
      { highlights: c.highlights.length ? c.highlights : [''], care: c.care.length ? c.care : [''], materials: c.materials.length ? c.materials : [BLANK_PAIR] },
      { ...c.en, colors: Object.fromEntries(c.colors.map((x, i) => [x.id, c.en?.colors[i] ?? ''])) },
    ),
  };
}

function toKeep(f: ProductForm, c: CustomProduct): ProductForm {
  const old = Array.from({ length: c.photos + 1 }, (_, i) => productImage(c.id, i, c.updatedAt));
  return {
    ...f,
    photos: f.photos.map((p) => (p.startsWith('data:') ? p : `keep:${old.indexOf(p)}`)),
    diagram: f.diagram && !f.diagram.startsWith('data:') ? 'keep' : f.diagram,
  };
}

/**
 * Бараа нэмэх: үйлчлүүлэгчийн харах барааны хуудастай ижил байрлалтай.
 * Дээд хэсэг — зураг, ангилал, нэр, үнэ, товч тайлбар, өнгө, бэлэн болох хоног;
 * доор — "Тодорхойлолт" ба "Хэмжээ ба материал" tab-ын агуулга. `product` өгвөл тэр барааг засна.
 */
export function AddProduct({ onDone, product: editing }: { onDone: (id: string) => void; product?: CustomProduct }) {
  const { t, l } = usePrefs();
  const a = t.admin.form;
  const p = t.product;
  const codes = a.errors as Record<string, string>;
  useCatalog();
  const categories = getCategories();
  const blank = () => (editing ? formFromProduct(editing) : { ...EMPTY, category: categories[0]?.id ?? '' });
  const [form, setForm] = useState<ProductForm>(() => (editing ? formFromProduct(editing) : draft ?? blank()));
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [status, setStatus] = useState<'idle' | 'saving' | 'failed' | 'invalid'>('idle');
  const [translating, setTranslating] = useState<'idle' | 'busy' | 'failed'>('idle');
  const [custom, setCustom] = useState<{ open: boolean; name: string; hex: string }>({ open: false, name: '', hex: '#b8603e' });
  const root = useRef<HTMLFormElement>(null);
  const diagramInput = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!editing) draft = form; }, [form, editing]);
  // Ангилал хожуу ачаалагдсан эсвэл сонгосон нь устсан бол эхнийхийг сонгоно
  useEffect(() => {
    if (categories.length && !categories.some((c) => c.id === form.category)) setForm((f) => ({ ...f, category: categories[0].id }));
  }, [categories, form.category]);

  const set = <K extends keyof ProductForm>(key: K, value: ProductForm[K], errKey: ErrorKey = key as ErrorKey) => {
    setForm((f) => {
      const next = { ...f, [key]: value };
      // Монгол мөр нэмэх/хасахад англи мөрүүд хамт хөдөлнө
      const k: string = key;
      if (k === 'highlights' || k === 'care') next.en = { ...f.en, [k]: follow(f.en[k], f[k], value as string[], '') };
      if (k === 'materials') next.en = { ...f.en, materials: follow(f.en.materials, f.materials, value as Pair[], BLANK_PAIR) };
      return next;
    });
    setErrors((e) => ({ ...e, [errKey]: undefined }));
    setStatus('idle');
  };
  const fail = (key: ErrorKey) => setErrors((x) => ({ ...x, [key]: 'invalid' }));

  const pickDiagram = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try { set('diagram', await readPhoto(f)); } catch { fail('diagram'); }
  };

  const has = (id: string) => form.colors.some((c) => c.id === id);
  const toggleColor = (c: ColorPick) => set('colors', has(c.id) ? form.colors.filter((x) => x.id !== c.id) : [...form.colors, c]);
  const addCustom = () => {
    const name = custom.name.trim();
    if (!name) return;
    const pick = { id: `hex-${custom.hex.slice(1).toLowerCase()}`, name, hex: custom.hex.toLowerCase() };
    if (!has(pick.id)) set('colors', [...form.colors, pick]);
    setCustom((c) => ({ ...c, open: false, name: '' }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'saving') return;
    setStatus('saving');
    setErrors({});
    try {
      if (editing) {
        const { product } = await adminApi.updateProduct(getToken(), editing.id, toKeep(form, editing));
        setCustomProducts(customProducts().map((x) => (x.id === product.id ? product : x)));
        onDone(product.id);
      } else {
        const { product } = await adminApi.addProduct(getToken(), form);
        setCustomProducts([...customProducts(), product]);
        draft = null;
        onDone(product.id);
      }
    } catch (err) {
      const fields = (err instanceof ApiError ? (err.errors ?? {}) : {}) as ProductFormErrors;
      setErrors(fields);
      setStatus(Object.keys(fields).length ? 'invalid' : 'failed');
      requestAnimationFrame(() => root.current?.querySelector('[aria-invalid="true"], .field__error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    }
  };

  /** Монгол талбаруудыг англи руу орчуулж англи талбаруудыг бөглөнө (дараа нь гараар засаж болно) */
  const translate = async () => {
    const en = form.en;
    const src = [form.name, form.summary, form.description, ...form.highlights, ...form.care, ...form.materials.flatMap((m) => [m.label, m.value]), ...form.colors.map((c) => c.name)];
    const todo = src.map((s, i) => [s.trim(), i] as const).filter(([s]) => s);
    setTranslating('busy');
    try {
      const out = new Array<string>(src.length).fill('');
      for (let i = 0; i < todo.length; i += 40) {
        const part = todo.slice(i, i + 40);
        const { texts } = await adminApi.translate(getToken(), part.map(([s]) => s));
        part.forEach(([, at], n) => { out[at] = texts[n] ?? ''; });
      }
      let k = 0;
      const next = () => out[k++];
      const name = next(); const summary = next(); const description = next();
      const highlights = form.highlights.map(next); const care = form.care.map(next);
      const materials = form.materials.map(() => ({ label: next(), value: next() }));
      const colors = Object.fromEntries(form.colors.map((c) => [c.id, next()]));
      // Орчуулга авч чадаагүй (хоосон) талбар дээр гараар бичсэнийг хэвээр үлдээнэ
      const keep = (v: string, old: string) => v || old;
      setForm((f) => ({
        ...f,
        en: {
          name: keep(name, en.name), summary: keep(summary, en.summary), description: keep(description, en.description),
          highlights: highlights.map((v, i) => keep(v, en.highlights[i] ?? '')), care: care.map((v, i) => keep(v, en.care[i] ?? '')),
          materials: materials.map((m, i) => ({ label: keep(m.label, en.materials[i]?.label ?? ''), value: keep(m.value, en.materials[i]?.value ?? '') })),
          colors: Object.fromEntries(Object.entries(colors).map(([id, v]) => [id, keep(v, en.colors[id] ?? '')])),
        },
      }));
      setTranslating('idle');
    } catch {
      setTranslating('failed');
    }
  };

  const reset = () => { setForm(blank()); setErrors({}); setStatus('idle'); };

  // Enter товч формыг санамсаргүй илгээхгүй (textarea, товчнууд хэвийн)
  const onKey = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
  };

  const error = (key: ErrorKey) => errors[key] && <span className="field__error" role="alert">{codes[errors[key]!] ?? a.failed}</span>;

  const input = (key: TextKey, label: string, errKey: ErrorKey = key as ErrorKey, numeric = false) => (
    <label className="field">
      <span className="field__label">{label}</span>
      <input
        className="control" type="text" inputMode={numeric ? 'numeric' : undefined} value={form[key]} aria-invalid={errors[errKey] ? true : undefined}
        onChange={(e) => set(key, e.target.value, errKey)}
      />
      {errKey === key && error(errKey)}
    </label>
  );

  const area = (key: 'summary' | 'description', label: string, max: number, rows: number) => (
    <label className="field">
      <span className="field__label">{label}</span>
      <span className="area control" aria-invalid={errors[key] ? true : undefined}>
        <textarea className="area__text" rows={rows} maxLength={max} value={form[key]} onChange={(e) => set(key, e.target.value)} />
        <span className="area__count">{form[key].length} / {max}</span>
      </span>
      {error(key)}
    </label>
  );

  const rowLabels = { add: a.addRow, remove: a.removeRow };
  const price = num(form.price);
  const old = num(form.oldPrice);
  const discount = price > 0 && old > price ? Math.round((1 - price / old) * 100) : 0;
  const palette = getColors().map((c) => ({ id: c.id, name: l(c.name), hex: c.hex }));
  const own = form.colors.filter((c) => !palette.some((x) => x.id === c.id));

  return (
    <form className="admin-editor" ref={root} onSubmit={submit} onKeyDown={onKey} noValidate>
      <div className="product__main">
        <Photos
          photos={form.photos} max={MAX_PHOTOS} onChange={(v) => set('photos', v)} onError={() => fail('photos')}
          labels={{ add: a.addPhotos, main: a.main, makeMain: a.makeMain, remove: a.removeImage }}
          error={error('photos') || error('image')}
        />

        <div className="product__info">
          <label className="field">
            <span className="field__label">{a.category}</span>
            {categories.length ? (
              <select className="control" value={form.category} onChange={(e) => set('category', e.target.value)}>
                {categories.map((c) => <option key={c.id} value={c.id}>{l(c.name)}</option>)}
              </select>
            ) : (
              <a className="pill pill--dashed" href={paths.adminCategories}>+ {t.admin.categories.none}</a>
            )}
            {error('category')}
          </label>
          {input('name', a.name)}

          <div className="admin__pair">
            {input('price', a.price, 'price', true)}
            {input('oldPrice', a.oldPrice, 'oldPrice', true)}
          </div>
          {discount > 0 && <span className="brand product__badge">−{discount}%</span>}

          {area('summary', a.summary, 160, 2)}

          <div className="field">
            <span className="field__label">{p.color}</span>
            <div className="swatches" role="group" aria-label={p.color}>
              {[...palette, ...own].map((c) => (
                <button
                  key={c.id} type="button" className={has(c.id) ? 'on' : ''} style={{ '--swatch': c.hex } as CSSProperties}
                  aria-label={c.name} aria-pressed={has(c.id)} title={c.name} onClick={() => toggleColor(c)}
                />
              ))}
              <button type="button" className={custom.open ? 'admin__plus on' : 'admin__plus'} aria-label={a.customColor} title={a.customColor} aria-expanded={custom.open} onClick={() => setCustom((c) => ({ ...c, open: !c.open }))}>+</button>
            </div>
            {custom.open && (
              <div className="admin__row">
                <input type="color" className="admin__hex" value={custom.hex} aria-label={a.customColor} onChange={(e) => setCustom((c) => ({ ...c, hex: e.target.value }))} />
                <input
                  className="control" type="text" maxLength={30} placeholder={a.colorName} value={custom.name} autoFocus
                  onChange={(e) => setCustom((c) => ({ ...c, name: e.target.value }))} onKeyDown={(e) => { if (e.key === 'Enter') addCustom(); }}
                />
                <button type="button" className="pill pill--sm pill--filled" onClick={addCustom}>{a.addColor}</button>
              </div>
            )}
            {error('colors')}
          </div>

          <div className="field">
            <span className="field__label">{a.lead}</span>
            <div className="admin__range">
              <input className="control" type="text" inputMode="numeric" aria-label={`${a.lead} min`} value={form.leadMin} aria-invalid={errors.lead ? true : undefined} onChange={(e) => set('leadMin', e.target.value, 'lead')} />
              <span>–</span>
              <input className="control" type="text" inputMode="numeric" aria-label={`${a.lead} max`} value={form.leadMax} aria-invalid={errors.lead ? true : undefined} onChange={(e) => set('leadMax', e.target.value, 'lead')} />
            </div>
            {error('lead')}
          </div>
        </div>
      </div>

      <section className="admin__section">
        <header className="group__head"><span className="group__idx">01</span><h2 className="group__name">{p.tabs.about}</h2><span className="group__line" /></header>
        <div className="group glass about">
          <div>
            {area('description', a.description, 1000, 5)}
            <TextRows title={p.highlights} values={form.highlights} onChange={(v) => set('highlights', v)} labels={rowLabels} error={error('highlights')} />
          </div>
          <TextRows title={p.care} values={form.care} onChange={(v) => set('care', v)} labels={rowLabels} error={error('care')} />
        </div>
      </section>

      <section className="admin__section">
        <header className="group__head"><span className="group__idx">02</span><h2 className="group__name">{p.tabs.specs}</h2><span className="group__line" /></header>
        <div className="group glass specs">
          <div>
            <h3 className="panel__title">{p.dimensions}</h3>
            <input ref={diagramInput} type="file" accept="image/*" hidden onChange={pickDiagram} />
            <figure className="tile dimfig admin__dimfig" aria-invalid={errors.diagram ? true : undefined}>
              {form.diagram ? (
                <>
                  <img className="dimfig__photo" src={form.diagram} alt={p.dimensions} />
                  <div className="admin__over"><IconButton aria-label={a.removeImage} onClick={() => set('diagram', '')}><CloseIcon size={14} /></IconButton></div>
                </>
              ) : (
                <button type="button" className="admin__drop admin__drop--dim" onClick={() => diagramInput.current?.click()}><ImageIcon size={30} />{a.addDiagram}</button>
              )}
            </figure>
            {error('diagram')}
            <div className="admin__weight">{input('weight', `${p.weight} (${p.kg})`, 'weight', true)}</div>
          </div>
          <PairRows title={p.materials} rows={form.materials} onChange={(v) => set('materials', v)} blank={BLANK_PAIR} labels={rowLabels} holders={a.materialHolder} error={error('materials')} />
        </div>
      </section>

      <section className="admin__section">
        <header className="group__head">
          <span className="group__idx">03</span><h2 className="group__name">{a.english}</h2><span className="group__line" />
          <button type="button" className="pill pill--sm" disabled={translating === 'busy' || !form.name.trim()} onClick={() => void translate()}>{a.translate}</button>
        </header>
        {translating === 'failed' && <p className="profile-form__note is-error" role="alert">{a.translateFailed}</p>}
        <EnFields
          form={form} onChange={(en) => set('en', en, 'nameEn')} error={error('nameEn')}
          labels={{ name: a.name, summary: a.summary, description: a.description, highlights: p.highlights, care: p.care, materials: p.materials, color: p.color }}
        />
      </section>

      <div className="admin__actions">
        {status === 'failed' && <p className="profile-form__note is-error" role="alert">{a.failed}</p>}
        {status === 'invalid' && <p className="profile-form__note is-error" role="alert">{a.fix}</p>}
        <button type="button" className="pill pill--sm" onClick={reset}>{editing ? a.revert : t.catalog.clear}</button>
        <button type="submit" className="pill pill--filled" disabled={status === 'saving'}>{status === 'saving' ? a.saving : editing ? a.save : a.submit}</button>
      </div>
    </form>
  );
}

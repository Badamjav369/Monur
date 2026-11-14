import { useState, type KeyboardEvent } from 'react';
import { usePrefs } from '@/shared/prefs';
import { ApiError } from '@/shared/api';
import { ArrowIcon, IconButton, TrashIcon } from '@/shared/ui';
import { getToken } from '@/features/auth';
import { customCategories, customProducts, setCustomCategories, useCatalog } from '@/features/catalog';
import { adminApi } from './api';

/**
 * Ангилал удирдах: нэмэх, нэр солих (Enter эсвэл талбараас гарахад хадгална), дээш/доош зөөх, устгах.
 * Бараатай ангиллыг устгахгүй — эхлээд бараагаа өөр ангилалд шилжүүлнэ.
 */
export function Categories() {
  const { t } = usePrefs();
  const a = t.admin.categories;
  const codes = t.admin.form.errors as Record<string, string>;
  useCatalog();
  const cats = customCategories();
  const count = (id: string) => customProducts().filter((p) => p.category === id).length;
  const [names, setNames] = useState<Record<string, string>>({});
  const [namesEn, setNamesEn] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [fresh, setFresh] = useState('');
  const [armed, setArmed] = useState('');

  const fail = (key: string, e: unknown) => {
    const code = e instanceof ApiError ? (e.errors?.name ?? '') : '';
    setErrors((x) => ({ ...x, [key]: code === 'taken' ? a.taken : codes[code] ?? a.failed }));
  };
  const clear = (key: string) => setErrors((x) => ({ ...x, [key]: '' }));

  const add = async () => {
    const name = fresh.trim();
    if (!name) return;
    try {
      const { category } = await adminApi.addCategory(getToken(), name);
      setCustomCategories([...customCategories(), category]);
      setFresh('');
      clear('new');
    } catch (e) { fail('new', e); }
  };

  const rename = async (id: string) => {
    const cur = cats.find((c) => c.id === id);
    if (!cur) return;
    const name = (names[id] ?? cur.name).trim();
    const en = namesEn[id]?.trim();
    const enChanged = en !== undefined && en !== cur.nameEn;
    if (name === cur.name && !enChanged) return;
    try {
      // Англи нэрийг гараар засаагүй бол сервер шинэ нэрийг автоматаар орчуулна
      const { category } = await adminApi.renameCategory(getToken(), id, name, enChanged ? en : '');
      setCustomCategories(customCategories().map((c) => (c.id === id ? category : c)));
      setNames(({ [id]: _, ...rest }) => rest);
      setNamesEn(({ [id]: _, ...rest }) => rest);
      clear(id);
    } catch (e) { fail(id, e); }
  };

  const move = async (i: number, dir: -1 | 1) => {
    const ids = cats.map((c) => c.id);
    [ids[i], ids[i + dir]] = [ids[i + dir], ids[i]];
    try { setCustomCategories((await adminApi.orderCategories(getToken(), ids)).categories); } catch (e) { fail(ids[i], e); }
  };

  const remove = async (id: string) => {
    if (armed !== id) { setArmed(id); return; }
    setArmed('');
    try {
      await adminApi.removeCategory(getToken(), id);
      setCustomCategories(customCategories().filter((c) => c.id !== id));
    } catch (e) { fail(id, e); }
  };

  const onEnter = (fn: () => void) => (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); fn(); } };

  return (
    <div className="admin__rows categories">
      {cats.length === 0 && <p className="admin__note">{a.empty}</p>}
      {cats.map((c, i) => {
        const n = count(c.id);
        return (
          <div className="categories__item" key={c.id}>
            <div className="admin__row">
              <span className="group__idx">{String(i + 1).padStart(2, '0')}</span>
              <input
                className="control" type="text" maxLength={40} value={names[c.id] ?? c.name} aria-label={a.name} aria-invalid={errors[c.id] ? true : undefined}
                onChange={(e) => { setNames((x) => ({ ...x, [c.id]: e.target.value })); clear(c.id); }}
                onBlur={() => void rename(c.id)} onKeyDown={onEnter(() => void rename(c.id))}
              />
              <input
                className="control" type="text" maxLength={40} value={namesEn[c.id] ?? c.nameEn} placeholder={a.english} aria-label={a.english}
                onChange={(e) => { setNamesEn((x) => ({ ...x, [c.id]: e.target.value })); clear(c.id); }}
                onBlur={() => void rename(c.id)} onKeyDown={onEnter(() => void rename(c.id))}
              />
              <span className="categories__count">{n} {t.catalog.items}</span>
              <IconButton aria-label={a.up} disabled={i === 0} onClick={() => void move(i, -1)} className="categories__up"><ArrowIcon size={14} /></IconButton>
              <IconButton aria-label={a.down} disabled={i === cats.length - 1} onClick={() => void move(i, 1)} className="categories__down"><ArrowIcon size={14} /></IconButton>
              <button
                type="button" className={armed === c.id ? 'pill pill--sm on' : 'pill pill--sm pill--dashed'} disabled={n > 0}
                title={n > 0 ? a.notEmpty : undefined} onClick={() => void remove(c.id)} onBlur={() => setArmed('')}
              >
                <TrashIcon size={14} />{armed === c.id ? t.admin.products.confirm : t.admin.products.remove}
              </button>
            </div>
            {errors[c.id] && <span className="field__error" role="alert">{errors[c.id]}</span>}
          </div>
        );
      })}

      <div className="admin__row categories__new">
        <input
          className="control" type="text" maxLength={40} placeholder={a.placeholder} value={fresh} aria-label={a.add}
          onChange={(e) => { setFresh(e.target.value); clear('new'); }} onKeyDown={onEnter(() => void add())}
        />
        <button type="button" className="pill pill--filled" disabled={!fresh.trim()} onClick={() => void add()}>+ {a.add}</button>
      </div>
      {errors.new && <span className="field__error" role="alert">{errors.new}</span>}
    </div>
  );
}

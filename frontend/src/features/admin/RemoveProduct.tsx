import { useState } from 'react';
import { usePrefs } from '@/shared/prefs';
import { EditIcon, TrashIcon } from '@/shared/ui';
import { navigate, paths } from '@/shared/router';
import { getToken, useAuth } from '@/features/auth';
import { customProducts, setCustomProducts, useCatalog } from '@/features/catalog';
import { adminApi } from './api';

/** Барааны хуудсан дээр админд л харагдана: засах, устгах (дахин дарж баталгаажуулна). */
export function RemoveProduct({ id }: { id: string }) {
  const { t } = usePrefs();
  const { user } = useAuth();
  useCatalog();
  const a = t.admin.products;
  const [armed, setArmed] = useState(false);
  const [failed, setFailed] = useState(false);

  if (user?.role !== 'admin' || !customProducts().some((p) => p.id === id)) return null;

  const remove = async () => {
    if (!armed) { setArmed(true); setFailed(false); return; }
    try {
      await adminApi.removeProduct(getToken(), id);
      navigate(paths.section('catalog'));
      setCustomProducts(customProducts().filter((p) => p.id !== id));
    } catch {
      setFailed(true);
    }
  };

  return (
    <div className="tabs tabs--tools" role="group" aria-label={a.edit}>
      <a className="tab tab--icon" href={paths.adminEdit(id)}><EditIcon size={15} />{a.edit}</a>
      <button type="button" className={armed || failed ? 'tab tab--icon is-armed' : 'tab tab--icon'} onClick={() => void remove()} onBlur={() => setArmed(false)}>
        <TrashIcon size={15} />{failed ? a.failed : armed ? a.confirm : a.remove}
      </button>
    </div>
  );
}

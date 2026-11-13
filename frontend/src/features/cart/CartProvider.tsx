import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { STORAGE_KEYS } from '@/shared/config';
import { catalogSynced, getProduct, useCatalog } from '@/features/catalog';
import { lineKey, type CartLine } from './types';

const MAX_QTY = 99;

type Cart = {
  lines: CartLine[];
  /** Нийт тоо ширхэг */
  count: number;
  add: (id: string, opts?: { color?: string; qty?: number }) => void;
  /** key = lineKey(line) */
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  open: boolean;
  openCart: () => void;
  closeCart: () => void;
  /** Сүүлд нэмсэн бараа (мэдэгдэл харуулахад). n нь нэмэх бүрт өсөнө */
  added: { id: string; color?: string; n: number } | null;
  dismissAdded: () => void;
};

const CartContext = createContext<Cart | null>(null);

function load(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.cart) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (x): x is CartLine => typeof x?.id === 'string' && Number.isInteger(x.qty) && x.qty > 0 && x.qty <= MAX_QTY && (x.color === undefined || typeof x.color === 'string'),
    );
  } catch {
    return [];
  }
}

/** Захиалгын жагсаалтын төлөв (localStorage-д хадгална) + drawer нээлттэй эсэх. */
export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(load);
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<Cart['added']>(null);

  // Каталогоос устсан барааг сагснаас хасна
  const catalogVersion = useCatalog();
  useEffect(() => {
    if (!catalogSynced()) return;
    setLines((cur) => (cur.some((l) => !getProduct(l.id)) ? cur.filter((l) => getProduct(l.id)) : cur));
  }, [catalogVersion]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(lines)); } catch { /* ignore */ }
  }, [lines]);

  const add = useCallback((id: string, opts: { color?: string; qty?: number } = {}) => {
    const key = lineKey({ id, color: opts.color });
    const qty = opts.qty ?? 1;
    setLines((cur) =>
      cur.some((l) => lineKey(l) === key)
        ? cur.map((l) => (lineKey(l) === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l))
        : [...cur, { id, qty, ...(opts.color ? { color: opts.color } : {}) }],
    );
    setAdded((a) => ({ id, color: opts.color, n: (a?.n ?? 0) + 1 }));
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setLines((cur) =>
      qty <= 0 ? cur.filter((l) => lineKey(l) !== key) : cur.map((l) => (lineKey(l) === key ? { ...l, qty: Math.min(MAX_QTY, qty) } : l)),
    );
  }, []);

  const remove = useCallback((key: string) => setLines((cur) => cur.filter((l) => lineKey(l) !== key)), []);
  const clear = useCallback(() => setLines([]), []);
  const openCart = useCallback(() => { setOpen(true); setAdded(null); }, []);
  const dismissAdded = useCallback(() => setAdded(null), []);
  const closeCart = useCallback(() => setOpen(false), []);

  const value = useMemo<Cart>(
    () => ({
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      add, setQty, remove, clear, open, openCart, closeCart, added, dismissAdded,
    }),
    [lines, add, setQty, remove, clear, open, openCart, closeCart, added, dismissAdded],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): Cart {
  const v = useContext(CartContext);
  if (!v) throw new Error('useCart: CartProvider дотор ашиглана уу');
  return v;
}

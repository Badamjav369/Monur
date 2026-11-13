/** Сагсанд хадгалагдах мөр: бүтээгдэхүүний id + тоо хэмжээ (+ сонгосон өнгө) */
export type CartLine = { id: string; qty: number; color?: string };

/** Нэг бүтээгдэхүүний өөр өөр өнгө тусдаа мөр болно */
export const lineKey = (l: { id: string; color?: string }) => (l.color ? `${l.id}:${l.color}` : l.id);

/** Сервер рүү илгээх захиалга (захиалагч нь нэвтэрсэн хэрэглэгч — сервер токеноор нь таньна) */
export type OrderRequest = { lines: CartLine[] };

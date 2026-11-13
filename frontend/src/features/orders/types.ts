/** Захиалгын мөр (backend/src/types.ts-ийн OrderLine-тай ижил): захиалах үеийн бүтээгдэхүүний хуулбар */
export type OrderLine = { id: string; name: string; price: number; qty: number; color?: string };

export type OrderStatus = 'new' | 'done';

export type Order = {
  id: string;
  userId: string;
  customer: { name: string; email: string; phone: string; address: string };
  lines: OrderLine[];
  total: number;
  status: OrderStatus;
  createdAt: string;
};

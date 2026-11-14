import type { D1 } from './db.ts';

/** Хэрэглэгчийн засварлах боломжтой хувийн мэдээлэл */
export type Profile = {
  name: string;
  email: string;
  phone: string;
  address: string;
};

/** customer — үйлчлүүлэгч, admin — захиалга хүлээн авагч (имэйл/нууц үгийг Env-ээс тохируулна) */
export type Role = 'customer' | 'admin';

export type User = Profile & {
  id: string;
  role: Role;
  /** И-мэйл баталгаажсан эсэх (захиалга, үнэлгээнд шаардлагатай) */
  verified: boolean;
  createdAt: string;
  updatedAt: string;
};

/** Нууц үгийн PBKDF2 хэш (нууц үгийг өөрийг нь хадгалахгүй) */
export type Credential = { salt: string; hash: string };

/** Бараанд сонгосон өнгө (frontend-ийн суурь өнгө эсвэл админы нэмсэн өөр өнгө) */
export type ProductColor = { id: string; name: string; hex: string };

/** Барааны англи хувилбар. Массивууд монгол хувилбартайгаа индексээр таарна; хоосон = монголоор харуулна */
export type ProductEn = {
  name: string;
  summary: string;
  description: string;
  highlights: string[];
  care: string[];
  materials: { label: string; value: string }[];
  /** өнгөний нэр (colors-той ижил дарааллаар) */
  colors: string[];
};

/** Админы нэмсэн бараа. Зургууд тусдаа хадгалагдана (/api/products/:id/image[/:n], /diagram) */
export type Product = {
  id: string;
  /** categories.id */
  category: string;
  name: string;
  /** ₮ */
  price: number;
  /** Хямдралтай бол өмнөх үнэ */
  oldPrice?: number;
  summary: string;
  description: string;
  highlights: string[];
  care: string[];
  materials: { label: string; value: string }[];
  /** кг, заавал биш */
  weight?: number;
  /** Захиалгаар бэлэн болох хоног */
  lead: { min: number; max: number };
  colors: ProductColor[];
  /** Үндсэн зургаас гадна нэмэлт зургийн тоо (/image/1 ... /image/N) */
  photos: number;
  /** Хэмжээг харуулсан зураг байгаа эсэх (/diagram) */
  diagram: boolean;
  /** Үнэлгээний товч (жагсаалтад): дундаж ба тоо */
  rating: { average: number; count: number };
  /** Англи хувилбар (заавал биш) */
  en?: ProductEn;
  createdAt: string;
  /** Засварласан хугацаа (зургийн кэшийг шинэчлэхэд) */
  updatedAt: string;
};

/** Захиалгын мөр: захиалах үеийн бүтээгдэхүүний хуулбар (нэр, үнэ) */
export type OrderLine = { id: string; name: string; price: number; qty: number; color?: string };

export type OrderStatus = 'new' | 'done';

/** Үйлчлүүлэгчийн захиалгын хүсэлт. customer нь захиалах үеийн профайлын хуулбар */
export type Order = {
  id: string;
  userId: string;
  customer: Profile;
  lines: OrderLine[];
  total: number;
  status: OrderStatus;
  createdAt: string;
};

export type Env = {
  /** D1 өгөгдлийн сан (wrangler.jsonc-ийн d1_databases, binding "DB") */
  DB?: D1;
  /** Token гарын үсгийн нууц үг. Үйлдвэрлэлд заавал `wrangler secret put AUTH_SECRET` */
  AUTH_SECRET?: string;
  /** Админы имэйл ба нууц үг. Хоёулаа байвал энэ имэйлээр нэвтэрсэн хэрэглэгч admin болно. Үйлдвэрлэлд: `wrangler secret put` */
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
  /** Google-ээр нэвтрэх: OAuth client ID (frontend-ийн VITE_GOOGLE_CLIENT_ID-тай ижил). Байхгүй бол Google нэвтрэлт идэвхгүй */
  GOOGLE_CLIENT_ID?: string;
  /** Нууц үг сэргээх и-мэйл (Resend): API key ба илгээгч ("monur <no-reply@domain>") */
  RESEND_API_KEY?: string;
  MAIL_FROM?: string;
  /** Frontend-ийн хаяг (сэргээх холбоосонд). Байхгүй бол хүсэлтийн Origin */
  APP_URL?: string;
  /** "1" бол и-мэйл тохируулаагүй үед сэргээх/баталгаажуулах холбоосыг хариунд буцаана (ЗӨВХӨН хөгжүүлэлтэд) */
  DEV_MAIL_LINKS?: string;
  /** "0" бол и-мэйл баталгаажуулалт шаардахгүй (домайн байхгүй үед түр). Байхгүй бол шаардана */
  REQUIRE_VERIFY?: string;
  /** Шинэ захиалгын мэдэгдэл очих и-мэйл (админ) */
  ORDER_NOTIFY_EMAIL?: string;
  /** CORS: frontend-ийн origin. Байхгүй бол "*" (сайт ба API нэг домайнд бол хэрэггүй) */
  ALLOWED_ORIGIN?: string;
  /** Сайтын файлууд (wrangler.jsonc-ийн assets → frontend/dist) */
  ASSETS?: { fetch(request: Request): Promise<Response> };
  /** Cloudflare Workers AI (орчуулга). Байхгүй бол англи хувилбарыг админ гараар бөглөнө */
  AI?: { run(model: string, input: Record<string, unknown>): Promise<unknown> };
};

/** Сайтын нийтийн мэдээлэл (footer): админ профайлаасаа засна */
export type SiteInfo = { phone: string; email: string; address: string; facebook: string; instagram: string };

/** Хэрэглэгчийн санал хүсэлт (нэвтрээгүй ч илгээж болно) */
export type Feedback = { id: string; message: string; page: string; author: string; createdAt: string };

/** Барааны ангилал (админ удирдана) */
export type Category = { id: string; name: string; nameEn: string; position: number };

/** Үнэлгээ, сэтгэгдэл. image: зураг байгаа эсэх (/api/reviews/:id/image) */
export type Review = { id: string; productId: string; name: string; rating: number; text: string; image: boolean; createdAt: string; updatedAt: string };

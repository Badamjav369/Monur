import type { D1, D1Statement } from './db.ts';
import type { Category, Credential, Feedback, Order, OrderStatus, Product, ProductEn, Review, SiteInfo, User } from './types.ts';

/**
 * Өгөгдлийн сангийн цорын ганц давхарга (хүснэгтүүд: migrations/0001_init.sql).
 * index.ts зөвхөн эндээс уншиж/бичнэ.
 */
type Row = Record<string, unknown>;
export type Img = { mime: string; data: string };

const s = (v: unknown) => (v === null || v === undefined ? '' : String(v));
const n = (v: unknown) => Number(v);
const parseEn = (json: string): ProductEn | undefined => { try { return JSON.parse(json) as ProductEn; } catch { return undefined; } };
const CHILDREN = ['product_colors', 'product_texts', 'product_specs', 'product_images'];

const USER_COLS = 'id, role, name, email, phone, address, email_verified_at, tokens_after, created_at, updated_at';
const toUser = (r: Row): User => ({
  id: s(r.id), role: r.role === 'admin' ? 'admin' : 'customer', name: s(r.name), email: s(r.email),
  phone: s(r.phone), address: s(r.address), verified: !!r.email_verified_at, createdAt: s(r.created_at), updatedAt: s(r.updated_at),
});

const toOrder = (r: Row): Order => ({
  id: s(r.id), userId: s(r.user_id),
  customer: { name: s(r.customer_name), email: s(r.customer_email), phone: s(r.customer_phone), address: s(r.customer_address) },
  lines: [], total: n(r.total), status: r.status === 'done' ? 'done' : 'new', createdAt: s(r.created_at),
});

export class Repo {
  private db: D1;

  constructor(db: D1) {
    this.db = db;
  }

  private q(sql: string, ...values: unknown[]): D1Statement {
    return this.db.prepare(sql).bind(...values.map((v) => (v === undefined ? null : v)));
  }

  private async rows(sql: string, ...values: unknown[]): Promise<Row[]> {
    return (await this.q(sql, ...values).all<Row>()).results;
  }

  /* ---------- Хэрэглэгч ---------- */

  async userById(id: string): Promise<User | null> {
    return (await this.session(id))?.user ?? null;
  }

  /** Хэрэглэгч + үүнээс өмнө олгосон token хүчингүй байх хугацаа (unix сек) */
  async session(id: string): Promise<{ user: User; tokensAfter: number } | null> {
    const r = await this.q(`SELECT ${USER_COLS} FROM users WHERE id = ?`, id).first<Row>();
    return r ? { user: toUser(r), tokensAfter: n(r.tokens_after) } : null;
  }

  async userByEmail(email: string): Promise<User | null> {
    const r = await this.q(`SELECT ${USER_COLS} FROM users WHERE email = ?`, email.trim().toLowerCase()).first<Row>();
    return r ? toUser(r) : null;
  }

  /**
   * Шинэ бол үүсгэнэ, байгаа бол профайлыг шинэчилнэ (нууц үг хөндөгдөхгүй).
   * u.verified true бол баталгаажсан болгоно (false нь өмнөх баталгаажуулалтыг арилгахгүй). terms — нөхцөл зөвшөөрсөн.
   */
  async saveUser(u: User, terms = false): Promise<void> {
    const now = new Date().toISOString();
    await this.q(
      `INSERT INTO users (id, role, name, email, phone, address, email_verified_at, terms_accepted_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET role = excluded.role, name = excluded.name, email = excluded.email,
         phone = excluded.phone, address = excluded.address, updated_at = excluded.updated_at,
         email_verified_at = COALESCE(users.email_verified_at, excluded.email_verified_at),
         terms_accepted_at = COALESCE(users.terms_accepted_at, excluded.terms_accepted_at)`,
      u.id, u.role, u.name, u.email.toLowerCase(), u.phone, u.address, u.verified ? now : null, terms ? now : null, u.createdAt, u.updatedAt,
    ).run();
  }

  async markVerified(userId: string): Promise<void> {
    await this.q('UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?', new Date().toISOString(), userId).run();
  }

  async credential(userId: string): Promise<Credential | null> {
    const r = await this.q('SELECT password_hash, password_salt FROM users WHERE id = ?', userId).first<Row>();
    return r?.password_hash ? { hash: s(r.password_hash), salt: s(r.password_salt) } : null;
  }

  /** Нууц үг солиход өмнө олгосон бүх token хүчингүй болно (tokens_after) */
  async setCredential(userId: string, cred: Credential): Promise<void> {
    await this.q(
      'UPDATE users SET password_hash = ?, password_salt = ?, tokens_after = ?, updated_at = ? WHERE id = ?',
      cred.hash, cred.salt, Math.floor(Date.now() / 1000), new Date().toISOString(), userId,
    ).run();
  }

  /* ---------- Нэг удаагийн холбоос: нууц үг сэргээх, и-мэйл баталгаажуулах ---------- */

  /** Хэрэглэгчийн өмнөх холбоосууд хүчингүй болно */
  async createLink(table: 'password_resets' | 'email_verifications', tokenHash: string, userId: string, expiresAt: string): Promise<void> {
    await this.db.batch([
      this.q(`DELETE FROM ${table} WHERE user_id = ?`, userId),
      this.q(`INSERT INTO ${table} (token_hash, user_id, expires_at) VALUES (?, ?, ?)`, tokenHash, userId, expiresAt),
    ]);
  }

  /** Хүчинтэй бол хэрэглэгчийн id. Нэг удаа: шалгасны дараа устгана */
  async takeLink(table: 'password_resets' | 'email_verifications', tokenHash: string): Promise<string | null> {
    const r = await this.q(`SELECT user_id, expires_at FROM ${table} WHERE token_hash = ?`, tokenHash).first<Row>();
    if (!r) return null;
    await this.q(`DELETE FROM ${table} WHERE user_id = ?`, s(r.user_id)).run();
    return s(r.expires_at) > new Date().toISOString() ? s(r.user_id) : null;
  }

  /* ---------- Давтамжийн хязгаар ---------- */

  /** key-ээр windowSec хугацаанд limit-ээс олон бол false. Хуучирсан мөрийг үе үе цэвэрлэнэ */
  async allow(key: string, limit: number, windowSec: number): Promise<boolean> {
    const now = Math.floor(Date.now() / 1000);
    const r = await this.q(
      `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN rate_limits.reset_at > ? THEN rate_limits.count + 1 ELSE 1 END,
         reset_at = CASE WHEN rate_limits.reset_at > ? THEN rate_limits.reset_at ELSE excluded.reset_at END
       RETURNING count`,
      key, now + windowSec, now, now,
    ).first<Row>();
    if (Math.random() < 0.02) await this.q('DELETE FROM rate_limits WHERE reset_at <= ?', now).run();
    return n(r?.count) <= limit;
  }

  /* ---------- Ангилал ---------- */

  async categories(): Promise<Category[]> {
    const rows = await this.rows('SELECT id, name, name_en, position FROM categories ORDER BY position, created_at');
    return rows.map((r) => ({ id: s(r.id), name: s(r.name), nameEn: s(r.name_en), position: n(r.position) }));
  }

  async category(id: string): Promise<Category | null> {
    return (await this.categories()).find((c) => c.id === id) ?? null;
  }

  async addCategory(id: string, name: string, nameEn = ''): Promise<Category> {
    const r = await this.q('SELECT COALESCE(MAX(position), -1) + 1 AS next FROM categories').first<Row>();
    const c = { id, name, nameEn, position: n(r?.next) };
    await this.q('INSERT INTO categories (id, name, name_en, position, created_at) VALUES (?, ?, ?, ?, ?)', c.id, c.name, c.nameEn, c.position, new Date().toISOString()).run();
    return c;
  }

  async renameCategory(id: string, name: string, nameEn = ''): Promise<void> {
    await this.q('UPDATE categories SET name = ?, name_en = ? WHERE id = ?', name, nameEn, id).run();
  }

  /** ids-ийн дарааллаар байрлал онооно */
  async orderCategories(ids: string[]): Promise<void> {
    await this.db.batch(ids.map((id, i) => this.q('UPDATE categories SET position = ? WHERE id = ?', i, id)));
  }

  async categoryUsed(id: string): Promise<boolean> {
    return !!(await this.q('SELECT 1 FROM products WHERE category = ? LIMIT 1', id).first());
  }

  async deleteCategory(id: string): Promise<void> {
    await this.q('DELETE FROM categories WHERE id = ?', id).run();
  }

  /* ---------- Бараа ---------- */

  /** Хуучнаас шинэ рүү. id өгвөл зөвхөн тэр бараа */
  async products(id?: string): Promise<Product[]> {
    const where = id ? ' WHERE product_id = ?' : '';
    const args = id ? [id] : [];
    const [base, colors, texts, specs, images, ratings] = await Promise.all([
      this.rows(`SELECT * FROM products${id ? ' WHERE id = ?' : ''} ORDER BY created_at, rowid`, ...args),
      this.rows(`SELECT * FROM product_colors${where} ORDER BY position`, ...args),
      this.rows(`SELECT * FROM product_texts${where} ORDER BY position`, ...args),
      this.rows(`SELECT * FROM product_specs${where} ORDER BY position`, ...args),
      this.rows(`SELECT product_id, kind, COUNT(*) AS count FROM product_images${where} GROUP BY product_id, kind`, ...args),
      this.rows(`SELECT product_id, COUNT(*) AS count, AVG(rating) AS average FROM reviews${where} GROUP BY product_id`, ...args),
    ]);
    const map = new Map<string, Product>();
    for (const r of base) {
      map.set(s(r.id), {
        id: s(r.id), category: s(r.category), name: s(r.name), price: n(r.price),
        ...(r.old_price !== null && r.old_price !== undefined ? { oldPrice: n(r.old_price) } : {}),
        summary: s(r.summary), description: s(r.description), highlights: [], care: [], materials: [],
        ...(r.weight !== null && r.weight !== undefined ? { weight: n(r.weight) } : {}),
        lead: { min: n(r.lead_min), max: n(r.lead_max) }, colors: [], photos: 0, diagram: false, rating: { average: 0, count: 0 },
        ...(r.en ? { en: parseEn(s(r.en)) } : {}),
        createdAt: s(r.created_at), updatedAt: s(r.updated_at),
      });
    }
    for (const r of colors) map.get(s(r.product_id))?.colors.push({ id: s(r.color_id), name: s(r.name), hex: s(r.hex) });
    for (const r of texts) map.get(s(r.product_id))?.[r.kind === 'care' ? 'care' : 'highlights'].push(s(r.text));
    for (const r of specs) {
      const p = map.get(s(r.product_id));
      if (!p) continue;
      if (r.kind === 'material') p.materials.push({ label: s(r.label), value: s(r.value) });
    }
    for (const r of images) {
      const p = map.get(s(r.product_id));
      if (!p) continue;
      if (r.kind === 'diagram') p.diagram = n(r.count) > 0;
      else p.photos = Math.max(0, n(r.count) - 1);
    }
    for (const r of ratings) {
      const p = map.get(s(r.product_id));
      if (p) p.rating = { average: Math.round(n(r.average) * 10) / 10, count: n(r.count) };
    }
    return [...map.values()];
  }

  async product(id: string): Promise<Product | null> {
    return (await this.products(id))[0] ?? null;
  }

  /** Бүх мэдээлэл + зургийг нэг transaction-оор (шинэ эсвэл засвар: хуучин мөрүүдийг сольно) */
  async saveProduct(p: Product, photos: Img[], diagram: Img | null): Promise<void> {
    const id = p.id;
    const img = 'INSERT INTO product_images (product_id, kind, position, mime, data) VALUES (?, ?, ?, ?, ?)';
    const text = 'INSERT INTO product_texts (product_id, kind, position, text) VALUES (?, ?, ?, ?)';
    const spec = 'INSERT INTO product_specs (product_id, kind, position, label, value, unit) VALUES (?, ?, ?, ?, ?, ?)';
    await this.db.batch([
      this.q(
        `INSERT INTO products (id, category, name, price, old_price, summary, description, weight, en, lead_min, lead_max, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET category = excluded.category, name = excluded.name, price = excluded.price, old_price = excluded.old_price,
           summary = excluded.summary, description = excluded.description, weight = excluded.weight, en = excluded.en,
           lead_min = excluded.lead_min, lead_max = excluded.lead_max, updated_at = excluded.updated_at`,
        id, p.category, p.name, p.price, p.oldPrice ?? null, p.summary, p.description, p.weight ?? null, p.en ? JSON.stringify(p.en) : '',
        p.lead.min, p.lead.max, p.createdAt, p.updatedAt,
      ),
      ...CHILDREN.map((t) => this.q(`DELETE FROM ${t} WHERE product_id = ?`, id)),
      ...p.colors.map((c, i) => this.q('INSERT INTO product_colors (product_id, position, color_id, name, hex) VALUES (?, ?, ?, ?, ?)', id, i, c.id, c.name, c.hex)),
      ...p.highlights.map((t, i) => this.q(text, id, 'highlight', i, t)),
      ...p.care.map((t, i) => this.q(text, id, 'care', i, t)),
      ...p.materials.map((m, i) => this.q(spec, id, 'material', i, m.label, m.value, '')),
      ...photos.map((x, i) => this.q(img, id, 'photo', i, x.mime, x.data)),
      ...(diagram ? [this.q(img, id, 'diagram', 0, diagram.mime, diagram.data)] : []),
    ]);
  }

  async setProductEn(id: string, en: ProductEn): Promise<void> {
    await this.q('UPDATE products SET en = ? WHERE id = ?', JSON.stringify(en), id).run();
  }

  async setCategoryEn(id: string, nameEn: string): Promise<void> {
    await this.q('UPDATE categories SET name_en = ? WHERE id = ?', nameEn, id).run();
  }

  async deleteProduct(id: string): Promise<boolean> {
    if (!(await this.q('SELECT 1 FROM products WHERE id = ?', id).first())) return false;
    await this.db.batch([...CHILDREN.map((t) => this.q(`DELETE FROM ${t} WHERE product_id = ?`, id)), this.q('DELETE FROM products WHERE id = ?', id)]);
    return true;
  }

  async image(productId: string, kind: 'photo' | 'diagram', position: number): Promise<Img | null> {
    const r = await this.q('SELECT mime, data FROM product_images WHERE product_id = ? AND kind = ? AND position = ?', productId, kind, position).first<Row>();
    return r ? { mime: s(r.mime), data: s(r.data) } : null;
  }

  /** Засварт хуучин зургийг дахин ашиглахад: 'keep:N' (зураг), 'keep' (хэмжээний зураг) */
  async imagesOf(productId: string): Promise<Map<string, Img>> {
    const rows = await this.rows('SELECT kind, position, mime, data FROM product_images WHERE product_id = ?', productId);
    return new Map(rows.map((r) => [r.kind === 'diagram' ? 'keep' : `keep:${n(r.position)}`, { mime: s(r.mime), data: s(r.data) }]));
  }

  /* ---------- Захиалга ---------- */

  async saveOrder(o: Order): Promise<void> {
    await this.db.batch([
      this.q(
        `INSERT INTO orders (id, user_id, customer_name, customer_email, customer_phone, customer_address, total, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        o.id, o.userId, o.customer.name, o.customer.email, o.customer.phone, o.customer.address, o.total, o.status, o.createdAt,
      ),
      ...o.lines.map((l, i) => this.q(
        'INSERT INTO order_lines (order_id, position, product_id, name, price, qty, color) VALUES (?, ?, ?, ?, ?, ?, ?)',
        o.id, i, l.id, l.name, l.price, l.qty, l.color ?? null,
      )),
    ]);
  }

  /** Шинэ нь эхэнд. userId өгвөл зөвхөн тэр хэрэглэгчийнх, orderId өгвөл ганцыг */
  async orders(filter: { userId?: string; orderId?: string } = {}): Promise<Order[]> {
    const [col, val] = filter.orderId ? ['id', filter.orderId] : filter.userId ? ['user_id', filter.userId] : ['', ''];
    const where = col ? ` WHERE ${col} = ?` : '';
    const args = col ? [val] : [];
    const [heads, lines] = await Promise.all([
      this.rows(`SELECT * FROM orders${where} ORDER BY created_at DESC, rowid DESC`, ...args),
      this.rows(`SELECT * FROM order_lines WHERE order_id IN (SELECT id FROM orders${where}) ORDER BY position`, ...args),
    ]);
    const map = new Map(heads.map((r) => [s(r.id), toOrder(r)]));
    for (const l of lines) {
      map.get(s(l.order_id))?.lines.push({ id: s(l.product_id), name: s(l.name), price: n(l.price), qty: n(l.qty), ...(l.color ? { color: s(l.color) } : {}) });
    }
    return [...map.values()];
  }

  async setOrderStatus(id: string, status: OrderStatus): Promise<Order | null> {
    await this.q('UPDATE orders SET status = ? WHERE id = ?', status, id).run();
    return (await this.orders({ orderId: id }))[0] ?? null;
  }

  /* ---------- Үнэлгээ ---------- */

  /** Барааны үнэлгээ, шинэ нь эхэнд. userId — тухайн хэрэглэгчийнх эсэхийг тэмдэглэнэ */
  async reviews(productId: string): Promise<(Review & { userId: string })[]> {
    const rows = await this.rows(
      'SELECT id, product_id, user_id, name, rating, text, image_mime, created_at, updated_at FROM reviews WHERE product_id = ? ORDER BY created_at DESC, rowid DESC',
      productId,
    );
    return rows.map((r) => ({
      id: s(r.id), productId: s(r.product_id), userId: s(r.user_id), name: s(r.name), rating: n(r.rating), text: s(r.text),
      image: !!r.image_mime, createdAt: s(r.created_at), updatedAt: s(r.updated_at),
    }));
  }

  /** Хэрэглэгчийн тухайн бараанд бичсэн үнэлгээ (засварт хуучин зураг) */
  async ownReview(productId: string, userId: string): Promise<{ id: string; createdAt: string; image: Img | null } | null> {
    const r = await this.q('SELECT id, created_at, image_mime, image_data FROM reviews WHERE product_id = ? AND user_id = ?', productId, userId).first<Row>();
    return r ? { id: s(r.id), createdAt: s(r.created_at), image: r.image_mime ? { mime: s(r.image_mime), data: s(r.image_data) } : null } : null;
  }

  async saveReview(r: Review, userId: string, image: Img | null): Promise<void> {
    await this.q(
      `INSERT INTO reviews (id, product_id, user_id, name, rating, text, image_mime, image_data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (product_id, user_id) DO UPDATE SET name = excluded.name, rating = excluded.rating, text = excluded.text,
         image_mime = excluded.image_mime, image_data = excluded.image_data, updated_at = excluded.updated_at`,
      r.id, r.productId, userId, r.name, r.rating, r.text, image?.mime ?? null, image?.data ?? null, r.createdAt, r.updatedAt,
    ).run();
  }

  /** userId өгвөл зөвхөн өөрийнхийг */
  async deleteReview(id: string, userId?: string): Promise<boolean> {
    const own = userId ? ' AND user_id = ?' : '';
    const args = userId ? [id, userId] : [id];
    if (!(await this.q(`SELECT 1 FROM reviews WHERE id = ?${own}`, ...args).first())) return false;
    await this.q(`DELETE FROM reviews WHERE id = ?${own}`, ...args).run();
    return true;
  }

  async reviewImage(id: string): Promise<Img | null> {
    const r = await this.q('SELECT image_mime, image_data FROM reviews WHERE id = ?', id).first<Row>();
    return r?.image_mime ? { mime: s(r.image_mime), data: s(r.image_data) } : null;
  }

  /** Тухайн барааг захиалсан эсэх (үнэлгээ бичих эрх) */
  async hasOrdered(userId: string, productId: string): Promise<boolean> {
    return !!(await this.q('SELECT 1 FROM order_lines l JOIN orders o ON o.id = l.order_id WHERE o.user_id = ? AND l.product_id = ? LIMIT 1', userId, productId).first());
  }

  /* ---------- Санал хүсэлт ---------- */

  async addFeedback(f: Feedback, userId: string | null): Promise<void> {
    await this.q('INSERT INTO feedback (id, user_id, author, message, page, created_at) VALUES (?, ?, ?, ?, ?, ?)', f.id, userId, f.author, f.message, f.page, f.createdAt).run();
  }

  async feedback(): Promise<Feedback[]> {
    const rows = await this.rows('SELECT id, author, message, page, created_at FROM feedback ORDER BY created_at DESC, rowid DESC');
    return rows.map((r) => ({ id: s(r.id), author: s(r.author), message: s(r.message), page: s(r.page), createdAt: s(r.created_at) }));
  }

  async deleteFeedback(id: string): Promise<boolean> {
    if (!(await this.q('SELECT 1 FROM feedback WHERE id = ?', id).first())) return false;
    await this.q('DELETE FROM feedback WHERE id = ?', id).run();
    return true;
  }

  /* ---------- Сайтын мэдээлэл ---------- */

  async site(): Promise<SiteInfo> {
    const r = await this.q('SELECT phone, email, address, facebook, instagram FROM site_info WHERE id = 1').first<Row>();
    return { phone: s(r?.phone), email: s(r?.email), address: s(r?.address), facebook: s(r?.facebook), instagram: s(r?.instagram) };
  }

  async saveSite(v: SiteInfo): Promise<void> {
    await this.q(
      `INSERT INTO site_info (id, phone, email, address, facebook, instagram, updated_at) VALUES (1, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET phone = excluded.phone, email = excluded.email, address = excluded.address,
         facebook = excluded.facebook, instagram = excluded.instagram, updated_at = excluded.updated_at`,
      v.phone, v.email, v.address, v.facebook, v.instagram, new Date().toISOString(),
    ).run();
  }
}

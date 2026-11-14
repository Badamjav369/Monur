/** Cloudflare D1-ийн ашиглах хэсэг (workers-types нэмэхгүйн тулд өөрсдөө тодорхойлов) */
export interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

export interface D1 {
  prepare(sql: string): D1Statement;
  /** Нэг transaction дотор дараалан */
  batch(statements: D1Statement[]): Promise<unknown[]>;
}

/** migrations/0001_init.sql-тэй ижил (тэр файлыг засахад энд хуулна). Бүх хүснэгт IF NOT EXISTS тул дахин ажиллуулахад аюулгүй. */
export const SCHEMA = `-- monur өгөгдлийн сан (Cloudflare D1 / SQLite). Worker анх ажиллахад автоматаар үүсгэнэ (src/db.ts).

-- Хэрэглэгч: үйлчлүүлэгч ба админ. Нууц үг PBKDF2 хэш (Google хэрэглэгч нууц үггүй байж болно)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  password_hash TEXT,
  password_salt TEXT,
  -- И-мэйл баталгаажсан хугацаа (NULL бол баталгаажаагүй: захиалга, үнэлгээ өгөхгүй)
  email_verified_at TEXT,
  -- Үйлчилгээний нөхцөл, нууцлалын бодлогыг зөвшөөрсөн хугацаа
  terms_accepted_at TEXT,
  -- Үүнээс өмнө (unix сек) олгосон token хүчингүй (нууц үг солиход бүх төхөөрөмжөөс гаргана)
  tokens_after INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Нууц үг сэргээх: token-ийн SHA-256 хэш (token өөрөө зөвхөн и-мэйлд), 1 цаг хүчинтэй, нэг удаа
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS password_resets_user ON password_resets (user_id);

-- И-мэйл баталгаажуулах: token-ийн SHA-256 хэш, 24 цаг хүчинтэй, нэг удаа
CREATE TABLE IF NOT EXISTS email_verifications (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS email_verifications_user ON email_verifications (user_id);

-- Хүсэлтийн давтамжийн хязгаар (нэвтрэх, бүртгэл г.м.): түлхүүр бүрт цонхны тоолуур
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);

-- Барааны ангилал: админ нэмж, нэр солих, дараалал өөрчлөх, хоосон бол устгана
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

-- Бараа (админ нэмнэ). category → categories.id
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL REFERENCES categories (id),
  name TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0),
  old_price INTEGER,
  summary TEXT NOT NULL,
  description TEXT NOT NULL,
  weight REAL,
  en TEXT NOT NULL DEFAULT '',
  lead_min INTEGER NOT NULL,
  lead_max INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS products_category ON products (category);

-- Барааны өнгө (суурь палитрын id эсвэл админы нэмсэн hex-…)
CREATE TABLE IF NOT EXISTS product_colors (
  product_id TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  color_id TEXT NOT NULL,
  name TEXT NOT NULL,
  hex TEXT NOT NULL,
  PRIMARY KEY (product_id, position)
);

-- Онцлог ба арчилгааны мөрүүд
CREATE TABLE IF NOT EXISTS product_texts (
  product_id TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('highlight', 'care')),
  position INTEGER NOT NULL,
  text TEXT NOT NULL,
  PRIMARY KEY (product_id, kind, position)
);

-- Материал (нэр — утга)
CREATE TABLE IF NOT EXISTS product_specs (
  product_id TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('material', 'extra')),
  position INTEGER NOT NULL,
  label TEXT NOT NULL,
  value TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT '' CHECK (unit IN ('', 'cm', 'kg')),
  PRIMARY KEY (product_id, kind, position)
);

-- Зураг: photo 0 = үндсэн, 1.. нэмэлт; diagram = хэмжээний зураг. data нь base64
CREATE TABLE IF NOT EXISTS product_images (
  product_id TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('photo', 'diagram')),
  position INTEGER NOT NULL,
  mime TEXT NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (product_id, kind, position)
);

-- Захиалга: үйлчлүүлэгчийн мэдээлэл захиалах үеийн хуулбар
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id),
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_address TEXT NOT NULL,
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'done')),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_user ON orders (user_id, created_at);
CREATE INDEX IF NOT EXISTS orders_status ON orders (status);

-- Захиалгын мөр: барааны нэр, үнэ захиалах үеийн хуулбар (бараа устсан ч захиалга хэвээр тул product_id FK биш)
CREATE TABLE IF NOT EXISTS order_lines (
  order_id TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  product_id TEXT NOT NULL,
  name TEXT NOT NULL,
  price INTEGER NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0),
  color TEXT,
  PRIMARY KEY (order_id, position)
);

-- Үнэлгээ, сэтгэгдэл: тухайн барааг захиалсан, и-мэйлээ баталгаажуулсан хэрэглэгч нэг бараанд нэг удаа (засаж болно)
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text TEXT NOT NULL,
  image_mime TEXT,
  image_data TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (product_id, user_id)
);
CREATE INDEX IF NOT EXISTS reviews_product ON reviews (product_id, created_at);

-- Санал хүсэлт (нэвтрээгүй хүн ч илгээнэ)
CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users (id) ON DELETE SET NULL,
  author TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  page TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS feedback_created ON feedback (created_at);

-- Сайтын нийтийн мэдээлэл (ганц мөр)
CREATE TABLE IF NOT EXISTS site_info (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  facebook TEXT NOT NULL DEFAULT '',
  instagram TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
`;

const ready = new WeakSet<D1>();

/** Worker-ийн instance бүрт нэг удаа хүснэгтүүдийг баталгаажуулна (migration ажиллуулаагүй байсан ч) */
export async function ensureSchema(db: D1): Promise<void> {
  if (ready.has(db)) return;
  const statements = SCHEMA.replace(/--.*$/gm, '').split(';').map((s) => s.trim()).filter(Boolean);
  await db.batch(statements.map((s) => db.prepare(s)));
  await upgrade(db);
  ready.add(db);
}

const cols = async (db: D1, table: string) => (await db.prepare(`PRAGMA table_info(${table})`).all<{ name: string }>()).results.map((c) => c.name);

/**
 * Хөгжүүлэлтийн хуучин өгөгдлийн санг одоогийн бүтэц рүү (production шинээр 0001-ээр үүснэ):
 * бараа — урт/өргөн/өндөр → жин; хэрэглэгч — баталгаажуулалт, нөхцөл, token; ангилалгүй бараанд ангилал үүсгэнэ.
 */
async function upgrade(db: D1): Promise<void> {
  const product = await cols(db, 'products');
  if (product.includes('length')) {
    const drop = ['length', 'width', 'height'].map((c) => db.prepare(`ALTER TABLE products DROP COLUMN ${c}`));
    await db.batch([...(product.includes('weight') ? [] : [db.prepare('ALTER TABLE products ADD COLUMN weight REAL')]), ...drop, db.prepare("DELETE FROM product_specs WHERE kind = 'extra'")]);
  }
  if (!product.includes('en')) await db.prepare("ALTER TABLE products ADD COLUMN en TEXT NOT NULL DEFAULT ''").run();
  if (!(await cols(db, 'categories')).includes('name_en')) await db.prepare("ALTER TABLE categories ADD COLUMN name_en TEXT NOT NULL DEFAULT ''").run();
  const user = await cols(db, 'users');
  if (!user.includes('tokens_after')) {
    const now = new Date().toISOString();
    await db.batch([
      db.prepare('ALTER TABLE users ADD COLUMN email_verified_at TEXT'),
      db.prepare('ALTER TABLE users ADD COLUMN terms_accepted_at TEXT'),
      db.prepare('ALTER TABLE users ADD COLUMN tokens_after INTEGER NOT NULL DEFAULT 0'),
      // Өмнө бүртгүүлсэн хэрэглэгчдийг баталгаажсан гэж үзнэ
      db.prepare('UPDATE users SET email_verified_at = ?').bind(now),
    ]);
  }
  await db.prepare(
    `INSERT OR IGNORE INTO categories (id, name, position, created_at)
     SELECT DISTINCT category, category, 0, ? FROM products WHERE category NOT IN (SELECT id FROM categories)`,
  ).bind(new Date().toISOString()).run();
}

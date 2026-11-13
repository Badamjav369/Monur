# monur — backend

Cloudflare Worker, TypeScript, ажиллах үеийн хамаарал байхгүй (зөвхөн Web API: `fetch`, `crypto.subtle`).

```bash
npm install
npm run dev        # http://127.0.0.1:8787
npm run typecheck
npm test           # node --test (Node 22+), Worker ажиллуулах шаардлагагүй
npm run db:migrate # production D1-д хүснэгт үүсгэх
npm run deploy     # root-оос `npm run deploy` (frontend build + энэ)
```

```
src/
├─ index.ts      # Маршрут: handle(request, env) — бүх endpoint энд
├─ validate.ts   # Оролтын шалгалт; алдаа нь код ('required' | 'too_long' | 'too_short' | 'invalid' | 'taken'), текстийг frontend орчуулна
├─ auth.ts       # HMAC-SHA256 гарын үсэгтэй token (30 хоног) + нууц үгийн PBKDF2 хэш
├─ db.ts         # D1 интерфэйс + хүснэгтүүдийг автоматаар үүсгэх
├─ repo.ts       # өгөгдлийн сангийн цорын ганц давхарга (SQL энд л)
├─ mail.ts       # и-мэйл (Resend): нууц үг сэргээх, баталгаажуулах, шинэ захиалгын мэдэгдэл
├─ http.ts       # JSON хариу + CORS
└─ types.ts      # Profile, User, Product, Category, Review, Order, Env
test/api.test.ts
```

Тохиргоо: `wrangler.jsonc` (D1, assets, нууц биш `vars`) ба нууцууд (`wrangler secret put`) — дэлгэрэнгүйг `../DEPLOY.md`. Хөгжүүлэлтэд `.dev.vars` (git-д орохгүй).

Сайт ба API нэг Worker: `/api/*`, `/sitemap.xml` → `src/index.ts`, бусад зам → `../frontend/dist` (SPA).

## API

| Хүсэлт | Тайлбар |
|---|---|
| `POST /api/auth/register` `{ name, email, password, phone, address, accept }` | Бүртгэл (нөхцөл зөвшөөрөх `accept: true` заавал) → баталгаажуулах и-мэйл |
| `POST /api/auth/verify` `{ token }` · `POST /api/me/verify` | И-мэйл баталгаажуулах · холбоосыг дахин илгээх |
| `POST /api/auth/login` · `POST /api/auth/google` `{ accessToken, accept? }` | Нэвтрэх (админ ч мөн, `ADMIN_EMAIL`/`ADMIN_PASSWORD`) |
| `POST /api/auth/forgot` · `POST /api/auth/reset` | Нууц үг сэргээх (1 цаг, нэг удаа) |
| `GET /api/catalog` | `{ categories, products }` (барааны үнэлгээний товчтой) |
| `GET /api/products/:id/image[/:n]` · `/diagram` | Барааны зураг |
| `GET\|PUT\|DELETE /api/products/:id/reviews` · `GET /api/reviews/:id/image` | Үнэлгээ. Бичих: барааг захиалсан, и-мэйл баталгаажсан үйлчлүүлэгч, нэг бараанд нэг (засаж болно) |
| `POST /api/orders` `{ lines: [{ id, qty, color? }] }` | Захиалга (баталгаажсан хэрэглэгч). Нэр, үнийг сервер DB-ээс авна; `ORDER_NOTIFY_EMAIL` руу мэдэгдэл |
| `GET /api/me/orders` · `GET\|PUT /api/me` · `PUT /api/me/password` | Хэрэглэгч. Нууц үг солиход бусад төхөөрөмж дээрх нэвтрэлт хүчингүй |
| `GET /api/site` · `POST /api/feedback` · `GET /sitemap.xml` | Нийтэд |
| `/api/admin/*` | Бараа (`POST`, `PUT\|DELETE :id`), ангилал (`POST`, `PUT` дараалал, `PUT\|DELETE :id`), захиалга, үнэлгээ устгах, санал, сайтын мэдээлэл |

Аюулгүй байдал: давтамжийн хязгаар (нэвтрэх 10/15 мин, бүртгэл 10/цаг/IP, сэргээх 3/цаг/и-мэйл, захиалга 10/цаг ... → `429`), и-мэйл баталгаажуулалт, PBKDF2 нууц үг, HMAC token (30 хоног, нууц үг солиход хүчингүй), үнийг серверт тооцох, биеийн хэмжээний хязгаар, `AUTH_SECRET`-гүй production ажиллахгүй, и-мэйлд HTML escape.

## Өгөгдлийн сан (D1)

Хүснэгтүүд `migrations/0001_init.sql`-д (Worker анх ажиллахад `CREATE TABLE IF NOT EXISTS`-ээр автоматаар үүснэ; хөгжүүлэлтийн хуучин бүтэцтэй өгөгдлийн санг `db.ts`-ийн `upgrade()` шинэчилнэ):

| Хүснэгт | Агуулга |
|---|---|
| `users` | үйлчлүүлэгч ба админ, нууц үгийн хэш, и-мэйл баталгаажсан, нөхцөл зөвшөөрсөн огноо |
| `password_resets`, `email_verifications` | нэг удаагийн холбоосын token-ийн хэш |
| `rate_limits` | давтамжийн хязгаарын тоолуур |
| `categories` | ангилал (нэр, дараалал) |
| `products` + `product_colors`, `product_texts`, `product_specs`, `product_images` | бараа, өнгө, онцлог/арчилгаа, материал, зураг (base64) |
| `reviews` | үнэлгээ, сэтгэгдэл, зураг (бараа, хэрэглэгч тус бүрт нэг) |
| `orders`, `order_lines` | захиалга ба мөрүүд (захиалах үеийн хуулбар) |
| `feedback`, `site_info` | санал хүсэлт; footer-ийн холбоо барих, social |

- Хөгжүүлэлт: `npm run dev` — локал D1 `.wrangler/state`-д хадгалагдана.
- Тест: `npm test` — Node-ийн `node:sqlite` (санах ой).
- И-мэйл: `RESEND_API_KEY`, `MAIL_FROM`. Хөгжүүлэлтэд `DEV_MAIL_LINKS=1` бол сэргээх/баталгаажуулах холбоос хариунд ирж дэлгэцэнд харагдана.

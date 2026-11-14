# Байршуулалт (Cloudflare)

Сайт (frontend/dist) ба API (backend) нэг Worker-т байрлана: `/api/*`, `/sitemap.xml` → Worker, бусад бүх зам → сайтын файлууд.
Тохиргоо: `backend/wrangler.jsonc`. Доорх командуудыг `D:\Websites\Monor`-оос ажиллуулна.

## 1. Нэг удаагийн бэлтгэл

```bash
npm run setup
cd backend
npx wrangler login
npx wrangler d1 create monur          # гарсан database_id-г wrangler.jsonc-ийн d1_databases-д тавина
cd ..
npm run db:migrate                     # production D1-д хүснэгтүүдийг үүсгэнэ
```

## 2. Нууцууд (`cd backend` дотор, тус бүрийг асуухад утгыг нь оруулна)

| Нэр | Утга |
|---|---|
| `AUTH_SECRET` | Урт санамсаргүй мөр (жишээ нь `node -e "console.log(crypto.randomBytes(48).toString('base64url'))"`). Үүнгүйгээр API ажиллахгүй |
| `ADMIN_EMAIL` | Админы и-мэйл |
| `ADMIN_PASSWORD` | Админы анхны нууц үг (хүчтэй; нэвтэрсний дараа профайлаас солино). Dev-ийн `12345678`-ыг бүү ашигла |
| `RESEND_API_KEY` | resend.com → API Keys |
| `GOOGLE_CLIENT_ID` | (заавал биш) Google-ээр нэвтрэх |

```bash
npx wrangler secret put AUTH_SECRET
npx wrangler secret put ADMIN_EMAIL
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put RESEND_API_KEY
```

`DEV_MAIL_LINKS`-ийг production-д **хэзээ ч** тавихгүй.

## 3. И-мэйл (Resend)

- `wrangler.jsonc`-ийн `vars`: `ORDER_NOTIFY_EMAIL` (шинэ захиалгын мэдэгдэл очих — одоо `gonchigsureneg@gmail.com`), `MAIL_FROM`.
- Домайнгүй үед Resend зөвхөн `onboarding@resend.dev`-ээс, зөвхөн Resend бүртгэлийн эзний и-мэйл рүү илгээдэг. Тиймээс Resend-д `gonchigsureneg@gmail.com`-оор бүртгүүлж, `MAIL_FROM`-ыг `monur <onboarding@resend.dev>` болговол захиалгын мэдэгдэл шууд ажиллана.
- Үйлчлүүлэгчид баталгаажуулах, нууц үг сэргээх и-мэйл очихын тулд **өөрийн домайныг Resend-д баталгаажуулж** (DNS бичлэг), `MAIL_FROM`-ыг `monur <no-reply@<домайн>>` болгоно. Үгүй бол үйлчлүүлэгч и-мэйлээ баталгаажуулж чадахгүй тул захиалга өгөх боломжгүй.

## 4. Google-ээр нэвтрэх (заавал биш)

Google Cloud Console → OAuth client ID (Web) → Authorized JavaScript origins-д сайтын домайн. `frontend/.env.production`-д `VITE_GOOGLE_CLIENT_ID=...`, backend-д `GOOGLE_CLIENT_ID` secret (ижил утга).

## 5. Deploy

```bash
npm run deploy      # frontend build (tsc + vite) → backend typecheck + тест → wrangler deploy
```

Анх `https://monur.<account>.workers.dev` хаягтай болно. Өөрийн домайн: Cloudflare dashboard → Workers → monur → Settings → Domains & Routes → Custom domain. Дараа нь:
- `wrangler.jsonc`-ийн `APP_URL`-д `https://<домайн>` (и-мэйлийн холбоосонд) → дахин deploy
- `frontend/public/robots.txt`-ийн `Sitemap:` мөрийг идэвхжүүлнэ

## 6. Deploy-ийн дараа шалгах

1. `https://<домайн>/api/health` → `{"ok":true}`
2. Админаар нэвтэрч ангилал, бараа нэмнэ
3. Шинэ хэрэглэгчээр бүртгүүлж, и-мэйлийн холбоосоор баталгаажуулж, захиалга өгнө → `ORDER_NOTIFY_EMAIL` руу мэдэгдэл ирнэ
4. Cloudflare dashboard → Workers → monur → Logs (observability асаалттай)

## Нэмэлт хамгаалалт (dashboard-аас)

- Security → WAF → Rate limiting rule: `/api/auth/*`-д IP тутамд минутад 20 хүсэлт (Worker-ийн өөрийн хязгаарын дээр)
- D1 → monur → Time Travel: өгөгдлийг сүүлийн 30 хоногийн аль ч мөч рүү сэргээх боломжтой (автоматаар асаалттай)

## GitHub-аас автомат deploy (Workers Builds)

1. Cloudflare → Workers & Pages → Create → Import a repository → GitHub `Badamjav369/Monur`, branch `main`.
2. Worker-ийн нэр `monur` (backend/wrangler.jsonc-ийн `name`-тэй ижил байх ёстой). Root directory: `/`.
3. Build command: `npm run setup && npm run build`
4. Deploy command: `npm run deploy:ci --prefix backend`
5. Нууцуудыг (AUTH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, RESEND_API_KEY) Worker → Settings → Variables and Secrets-д оруулна (GitHub-д хийхгүй).
6. DB-ийн хүснэгтийн өөрчлөлт: `npm run db:migrate` (локалаас, Cloudflare-д нэвтэрсэн байхад).

## И-мэйл баталгаажуулалт (REQUIRE_VERIFY)

`backend/wrangler.jsonc` дахь `REQUIRE_VERIFY: "0"` үед баталгаажуулалт шаардахгүй (домайн/Resend байхгүй үед түр). Өмнө бүртгүүлсэн хэрэглэгчид дараагийн хүсэлтээр автоматаар баталгаажна.
Домайнаа Resend-д баталгаажуулж `MAIL_FROM`, `APP_URL`-г тохируулсны дараа `"1"` болгож deploy хийнэ.

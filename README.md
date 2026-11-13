# monur

Тавилга, гэр ахуйн барааны захиалгын сайт. Frontend ба backend нь тусдаа хавтас; хоорондоо зөвхөн HTTP API-аар (`/api/...`) холбогдоно. Нэг Worker-ээр хамт deploy хийгдэнэ.

```
Monor/
├─ frontend/   # Vite + React 19 + TypeScript + GSAP → Cloudflare (static assets)
└─ backend/    # Cloudflare Worker (TypeScript, хамаарал багатай) — API
```

## Эхлүүлэх

```bash
npm run setup      # нэг удаа: backend ба frontend-ийн сангуудыг суулгана
npm run dev        # хоёуланг нэг терминалд зэрэг асаана (Ctrl+C-ээр хоёулаа зогсоно)
```

- frontend: http://localhost:5173 · backend: http://127.0.0.1:8787 (`/api` хүсэлтийг vite proxy-гоор дамжуулна)
- Бусад: `npm run typecheck` · `npm test` (backend) · `npm run build` (frontend)
- Тусад нь ажиллуулах бол `cd frontend && npm run dev`, `cd backend && npm run dev`.

| | frontend | backend |
|---|---|---|
| Шалгалт | `npm run typecheck` | `npm run typecheck` · `npm test` |
| Deploy | root: `npm run deploy` | |

## API ба өгөгдлийн сан

`backend/README.md`-ээс.

## Deploy

Сайт ба API нэг Cloudflare Worker-т (нэг домайн). Алхмууд: `DEPLOY.md`.

```bash
npm run db:migrate   # нэг удаа (D1 үүсгэсний дараа)
npm run deploy       # frontend build → Worker deploy
```

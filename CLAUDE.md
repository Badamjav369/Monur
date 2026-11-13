# AI-д зориулсан заавар

Төсөл хоёр хэсэгтэй: `frontend/` (UI) ба `backend/` (API). Ажиллахаасаа өмнө `README.md`-г, дараа нь тухайн хэсгийн заавар/README-г уншина (`frontend/CLAUDE.md`, `frontend/README.md`, `backend/README.md`).

- Frontend backend-ийн кодыг import хийхгүй, backend frontend-ийг import хийхгүй. Хоорондын гэрээ нь HTTP API (README-ийн хүснэгт). API өөрчлөхөд хоёр талыг зэрэг шинэчилнэ (`frontend/src/features/auth/types.ts` ↔ `backend/src/types.ts`).
- Шалгалт: frontend `npx tsc --noEmit`, backend `npm run typecheck && npm test`.

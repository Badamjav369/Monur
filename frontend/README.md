# monur — frontend

Сайтын харагдах хэсэг (бүх өгөгдөл `../backend`-ээс). Vite + React 19 + TypeScript + GSAP. `npm run build` → `dist/`-ийг backend Worker хамт үйлчилнэ (`../DEPLOY.md`).

```bash
npm run dev       # хөгжүүлэлт (/api → http://127.0.0.1:8787, backend асаасан байх)
npm run build     # tsc шалгалт + build → dist/
npm run build     # dist/ (deploy: root-оос `npm run deploy`)
```

## Бүтэц

```
src/
├─ main.tsx              # Эхлэх цэг: GSAP бүртгэл, глобал стиль, <App/>
├─ app/                  # Апп-ыг угсрах давхарга
│  ├─ App.tsx            #   Provider-ууд + layout + хуудас
│  ├─ useRoute.ts        #   Одоогийн хуудас (shared/router), нүүр хуудас нуугдахдаа устахгүй
│  └─ useAppMotion.ts    #   Сайт даяарх хөдөлгөөн (data-hero, data-reveal, data-pal, .btn)
├─ pages/                # Хуудас бүр: section-уудыг дараалуулна
│  ├─ HomePage.tsx
│  ├─ ProductPage.tsx    #   /product/<id>
│  └─ ProfilePage.tsx    #   /profile — хувийн мэдээлэл засах
├─ layout/               # Бүх хуудсанд байдаг хэсгүүд
│  ├─ Header/  Footer/
│  └─ Backdrop/          #   Дэвсгэр (palette.ts = өнгө, Backdrop.tsx = зураг)
├─ sections/             # Зөвхөн харагдах, бизнес логикгүй блокууд (Hero, Cta)
├─ features/             # Бизнес логиктой модулиуд — өсөх гол хэсэг
│  └─ catalog/
│     ├─ index.ts        #   Гадагш харах цорын ганц цэг
│     ├─ api.ts          #   Өгөгдөлд хандах (дараа нь backend-тэй холбох газар)
│     ├─ types.ts
│     ├─ data/           #   Өнгөний палитр, хүргэлт/баталгааны текст (бараа, ангилал backend-ээс)
│     └─ *.tsx
├─ shared/               # Аль ч модулиас хамааралгүй, дахин ашиглагдах зүйлс
│  ├─ api/               #   Backend-тэй ярих ганц цэг (request, ApiError)
│  ├─ router/            #   Path чиглүүлэлт: paths, navigate, goBack (/product/<id>, /profile)
│  ├─ seo/               #   usePageMeta — хуудас бүрийн title, description, canonical, og
│  ├─ config/            #   Сайтын нэр, localStorage түлхүүр
│  ├─ i18n/              #   mn.ts / en.ts толь, Lang, L10n
│  ├─ prefs/             #   Хэл + dark/light горим (PrefsProvider, usePrefs)
│  └─ ui/                #   Button, Chip, Logo, icons
└─ styles/               # Бүх CSS энд (модул дотор CSS байхгүй)
   ├─ app.css            #   Орох цэг + бүх стиль: base, layout, components, features (catalog, cart)
   ├─ tokens-primitive.css  # 1. Түүхий утга (өнгө, зай, үсэг, хурд)
   ├─ tokens-brand.css      # 2. Брэнд (terracotta градиент, сүүдэр)
   ├─ tokens-semantic.css   # 3. Утгат нэр (--text, --surface-card ...), light + dark
public/
├─ logo.png  favicon.svg
├─ theme.js  robots.txt  llms.txt  _headers  # theme/фонт ачаалах, SEO, AI agent, security/cache header
.env.example             # VITE_GOOGLE_CLIENT_ID (Google нэвтрэлт)
Images/                  # Эх зургууд (build-д орохгүй)
```

## Дүрэм

1. **Хамаарлын чиглэл:** `app → pages → layout/sections/features → shared`. Доод давхарга дээд давхаргаас import хийхгүй. `shared` юунаас ч хамаарахгүй. Feature хоорондын холбоог `pages/` хийнэ (жишээ: `<Catalog onAdd={cart.add}/>`); нэг feature нөгөөгийн `index.ts`-ээс зөвхөн нэг чиглэлд хамаарч болно (`cart → catalog`, эсрэгээр хэзээ ч үгүй).
2. **Модул бүр өөрийн хавтастай:** `Component.tsx` + `index.ts`. Гаднаас зөвхөн `index.ts`-ээр import (`@/features/catalog`).
3. **Import зам:** `@/…` alias (`src/…`). Модулийн доторх файлууд хоорондоо `./`.
4. **Export:** нэртэй export (`export function Hero`), default export ашиглахгүй.
5. **Текст:** UI текстийг кодонд бичихгүй — `shared/i18n/mn.ts` ба `en.ts`-д ижил түлхүүрээр нэмээд `t.xxx`-ээр авна. Өгөгдлийн текст `L10n` (`{ mn, en }`) хэлбэртэй, `l(x)`-ээр харуулна.
6. **CSS:** шууд өнгө/px бичихгүй, token хэрэглэнэ. Шинэ түүхий утгыг `tokens-primitive.css`-д, утгат нэрийг `tokens-semantic.css`-д (light + dark хоёуланд) нэмнэ. Nested бичнэ, дотроо **3 давхраас хэтрэхгүй**. Шинэ стиль `app.css`-ийн тохирох давхаргад (`@layer features` гэх мэт) нэмэгдэнэ — шинэ CSS файл үүсгэхгүй, нийт 4 файл.
7. **Хөдөлгөөн:** элементэд `data-reveal` / `data-hero` өгөхөд л хангалттай. Шинэ section-д `data-pal` өгвөл `layout/Backdrop/palette.ts`-д өнгийг нь нэмнэ.

8. **CSS дараалал:** `@layer primitives, brand, semantic, base, components, layout, features` — дараагийн давхарга өмнөхөө дарна. Import-ын дараалал хамаагүй.
9. **CSS дахин ашиглалт:** шинэ хэсэг бичихээсээ өмнө `components` давхаргын суурь классуудыг ашиглана — `.pill` (+`--filled`, `--dashed`, `--sm`, `.on`), `.control`, `.tile`, `.brand`, `.plain`, `.page`, `.group`/`.group__head`, `.grid` (+`--rail`), `.glass`, `.btn`, `.icon-btn`. Өөрийн классд зөвхөн ялгаатай шинжийг бичнэ (жишээ: `className="pill pill--filled back"`).

## Шинэ модул нэмэх (жишээ нь `features/cart/`)

```
src/features/cart/
├─ index.ts           # гаднаас харагдах зүйлс: CartProvider, useCart, CartDrawer
├─ CartProvider.tsx   # төлөв + localStorage ('monur-cart')
├─ CartDrawer.tsx       # стиль нь styles/app.css (@layer features)-д
└─ types.ts
```
Backend-тэй ярих бол `features/<нэр>/api.ts`-ээс `shared/api`-ийн `request()`-ийг дуудна.
Provider-ыг `app/App.tsx`-д нэмнэ, бусад хэсэгтэй `pages/`-д холбоно.

import { useState } from 'react';

/**
 * `images` өгөгдвөл (админы оруулсан олон талын зураг) тэдгээрийг харуулна.
 * Үгүй бол нэг зургаас хэд хэдэн "өнцөг" гаргана (өөр хэсгийг ойртуулсан харагдац).
 */
const VIEWS = [
  { x: 50, y: 50, s: 1 },
  { x: 22, y: 30, s: 1.9 },
  { x: 78, y: 72, s: 1.9 },
  { x: 50, y: 62, s: 1.45 },
  { x: 28, y: 74, s: 2.2 },
];

const style = (v: (typeof VIEWS)[number]) => ({ transformOrigin: `${v.x}% ${v.y}%`, scale: v.s });

export function Gallery({ src, alt, images }: { src: string; alt: string; images?: string[] }) {
  const [active, setActive] = useState(0);
  const shots = images && images.length > 1 ? images.map((url) => ({ url, view: undefined })) : VIEWS.map((view) => ({ url: src, view }));
  const current = shots[Math.min(active, shots.length - 1)];
  return (
    <div className="gallery">
      <div className="gallery__main glass">
        <img key={active} src={current.url} width={1000} height={1000} alt={alt} style={current.view && style(current.view)} />
      </div>
      <div className="gallery__thumbs">
        {shots.map((s, n) => (
          <button key={n} type="button" className={n === active ? 'tile on' : 'tile'} aria-label={`${alt} ${n + 1}`} aria-current={n === active} onClick={() => setActive(n)}>
            <img src={s.url} width={480} height={480} alt="" loading="lazy" decoding="async" style={s.view && style(s.view)} />
          </button>
        ))}
      </div>
    </div>
  );
}

import { useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from 'react';
import { readPhoto } from '@/shared/image';
import { CloseIcon, IconButton, ImageIcon } from '@/shared/ui';

type Labels = { add: string; main: string; makeMain: string; remove: string };

/** Барааны хуудасны зургийн цуглуулгатай ижил харагдац: том зураг + жижиг зургууд. Эхний зураг үндсэн. Чирж оруулж болно. */
export function Photos({ photos, max, onChange, onError, labels, error }: {
  photos: string[]; max: number; onChange: (next: string[]) => void; onError: () => void; labels: Labels; error?: ReactNode;
}) {
  const [active, setActive] = useState(0);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const cur = Math.min(active, Math.max(0, photos.length - 1));

  const add = async (files: File[]) => {
    const room = files.filter((f) => f.type.startsWith('image/')).slice(0, max - photos.length);
    if (room.length < files.length && files.some((f) => !f.type.startsWith('image/'))) onError();
    if (!room.length) return;
    try {
      onChange([...photos, ...(await Promise.all(room.map(readPhoto)))]);
      setActive(photos.length);
    } catch { onError(); }
  };
  const pick = (e: ChangeEvent<HTMLInputElement>) => { const files = [...(e.target.files ?? [])]; e.target.value = ''; void add(files); };
  const drop = (e: DragEvent) => { e.preventDefault(); setDrag(false); void add([...e.dataTransfer.files]); };
  const remove = (i: number) => { onChange(photos.filter((_, n) => n !== i)); setActive(Math.max(0, i - 1)); };
  const makeMain = (i: number) => { onChange([photos[i], ...photos.filter((_, n) => n !== i)]); setActive(0); };
  const open = () => input.current?.click();

  return (
    <div className={drag ? 'gallery admin__gallery is-drag' : 'gallery admin__gallery'} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={drop}>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={pick} />
      <div className="gallery__main glass">
        {photos.length ? (
          <>
            <img key={cur} src={photos[cur]} alt="" />
            <div className="admin__over">
              {cur > 0 && <button type="button" className="pill pill--sm pill--filled" onClick={() => makeMain(cur)}>{labels.makeMain}</button>}
              <IconButton aria-label={labels.remove} onClick={() => remove(cur)}><CloseIcon size={14} /></IconButton>
            </div>
          </>
        ) : (
          <button type="button" className="admin__drop" aria-invalid={error ? true : undefined} onClick={open}><ImageIcon size={30} />{labels.add}</button>
        )}
      </div>
      {photos.length > 0 && (
        <div className="gallery__thumbs">
          {photos.map((src, n) => (
            <button key={n} type="button" className={n === cur ? 'tile on' : 'tile'} aria-label={`${n + 1}`} aria-current={n === cur} onClick={() => setActive(n)}>
              <img src={src} alt="" />
              {n === 0 && <span className="brand product__badge admin__main">{labels.main}</span>}
            </button>
          ))}
          {photos.length < max && <button type="button" className="tile admin__more" aria-label={labels.add} onClick={open}>+</button>}
        </div>
      )}
      {error}
    </div>
  );
}

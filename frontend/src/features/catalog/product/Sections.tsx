import { usePrefs } from '@/shared/prefs';
import { DELIVERY, WARRANTY, type Info } from '../data/policy';
import type { ProductDetails } from '../types';

/** "Тодорхойлолт": бүтэн тайлбар, онцлог, арчилгаа */
export function About({ details }: { details: ProductDetails }) {
  const { t, l } = usePrefs();
  return (
    <div className="about">
      <div>
        <p className="about__text">{l(details.description)}</p>
        {details.highlights.length > 0 && <>
          <h2 className="panel__title">{t.product.highlights}</h2>
          <ul className="plain ticks">{details.highlights.map((h, i) => <li key={i}>{l(h)}</li>)}</ul>
        </>}
      </div>
      {details.care.length > 0 && (
        <div>
          <h2 className="panel__title">{t.product.care}</h2>
          <ul className="plain ticks">{details.care.map((c, i) => <li key={i}>{l(c)}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

/** "Хэмжээ ба материал": админы оруулсан хэмжээний зураг, жин, материал */
export function Specs({ details }: { details: ProductDetails }) {
  const { t, l } = usePrefs();
  const size = details.diagram || details.weight;

  return (
    <div className="specs">
      {size && (
        <div>
          <h2 className="panel__title">{t.product.dimensions}</h2>
          {details.diagram && (
            <figure className="tile dimfig">
              <img className="dimfig__photo" src={details.diagram} alt={t.product.dimensions} loading="lazy" decoding="async" />
            </figure>
          )}
          {details.weight && <dl className="rows rows--after"><div><dt>{t.product.weight}</dt><dd>{details.weight} {t.product.kg}</dd></div></dl>}
        </div>
      )}
      <div>
        <h2 className="panel__title">{t.product.materials}</h2>
        <dl className="rows">
          {details.materials.map((m, i) => (
            <div key={i}><dt>{l(m.label)}</dt><dd>{l(m.value)}</dd></div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function Cards({ items }: { items: Info[] }) {
  const { l } = usePrefs();
  return (
    <div className="infos">
      {items.map((it, i) => (
        <div className="tile info" key={i}>
          <b>{l(it.title)}</b>
          <p>{l(it.text)}</p>
        </div>
      ))}
    </div>
  );
}

/** "Хүргэлт ба баталгаа" */
export function Policy() {
  const { t } = usePrefs();
  return (
    <div className="policy">
      <h2 className="panel__title">{t.product.delivery}</h2>
      <Cards items={DELIVERY} />
      <h2 className="panel__title">{t.product.warranty}</h2>
      <Cards items={WARRANTY} />
    </div>
  );
}

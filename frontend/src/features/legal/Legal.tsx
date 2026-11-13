import { usePrefs } from '@/shared/prefs';
import { formatDate } from '@/features/catalog';
import { PRIVACY, TERMS, UPDATED, type Doc } from './content';

function Section({ doc, idx, id }: { doc: Doc; idx: string; id: string }) {
  const { l } = usePrefs();
  return (
    <section className="legal__doc" id={id}>
      <header className="group__head"><span className="group__idx">{idx}</span><h2 className="group__name">{l(doc.title)}</h2><span className="group__line" /></header>
      <div className="group glass legal">
        {doc.sections.map((s, i) => (
          <div key={i}>
            <h3 className="panel__title">{i + 1}. {l(s.title)}</h3>
            {s.body.map((p, n) => <p key={n}>{l(p)}</p>)}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Үйлчилгээний нөхцөл, нууцлалын бодлого (/terms) — бүртгүүлэх үед зөвшөөрнө */
export function Legal() {
  const { t, lang } = usePrefs();
  return (
    <>
      <p className="legal__updated">{t.legal.updated}: {formatDate(UPDATED, lang)}</p>
      <Section doc={TERMS} idx="01" id="terms" />
      <Section doc={PRIVACY} idx="02" id="privacy" />
    </>
  );
}

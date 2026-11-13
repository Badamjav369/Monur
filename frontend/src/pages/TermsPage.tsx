import { usePrefs } from '@/shared/prefs';
import { goBack, paths } from '@/shared/router';
import { usePageMeta } from '@/shared/seo';
import { ArrowIcon } from '@/shared/ui';
import { Legal } from '@/features/legal';

/** /terms — үйлчилгээний нөхцөл, нууцлалын бодлого */
export function TermsPage() {
  const { t } = usePrefs();
  usePageMeta({ title: t.legal.title });
  return (
    <section className="page wrap">
      <button type="button" className="pill pill--filled back" onClick={() => goBack(paths.home)}><ArrowIcon size={16} weight={2.2} />{t.product.back}</button>
      <h1 className="h2">{t.legal.title}</h1>
      <Legal />
    </section>
  );
}

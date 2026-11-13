import type { ReactNode } from 'react';

/** Хуудасны төгсгөлийн нарийн мөр. Агуулгыг (сагс руу орох карт) pages давхарга slot-оор өгнө (children). */
export function Cta({ children }: { children: ReactNode }) {
  return (
    <section className="cta" id="contact" data-pal="cta">
      <div className="wrap">
        <div className="cta__panel glass" data-reveal>{children}</div>
      </div>
    </section>
  );
}

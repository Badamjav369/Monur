import { SITE } from '@/shared/config';

/** public/logo.png-ийг mask болгож брэндийн orange өнгөөр будна. */
export function Logo({ href, size = 22 }: { href?: string; size?: number }) {
  const style = { height: size };
  return href ? (
    <a className="logo" href={href} style={style}>{SITE.name}</a>
  ) : (
    <span className="logo" style={style}>{SITE.name}</span>
  );
}

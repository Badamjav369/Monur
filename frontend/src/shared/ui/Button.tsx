import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { ArrowIcon } from './icons';

type Common = { /** Дугуй доторх дүрс (анхдагч: сум) */ icon?: ReactNode };
type Props = Common &
  ((AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) | (ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined }));

/**
 * Үндсэн terracotta товч (glass дугуйтай). href өгвөл холбоос, үгүй бол button.
 * Хулганад татагдах нь app/useAppMotion-д.
 */
export function Button({ children, className = '', icon = <ArrowIcon size={18} weight={2.4} />, ...rest }: Props) {
  const content = (
    <>
      {children}
      <span className="btn__dot"><span>{icon}</span></span>
    </>
  );
  const cls = `btn ${className}`.trim();
  if (rest.href !== undefined) {
    return <a className={cls} {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}>{content}</a>;
  }
  return <button type="button" className={cls} {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}>{content}</button>;
}

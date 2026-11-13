import type { HTMLAttributes } from 'react';

/** Цэгтэй жижиг glass шошго */
export function Chip({ children, className = '', ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={`chip glass ${className}`.trim()} {...rest}>
      <i />
      {children}
    </span>
  );
}

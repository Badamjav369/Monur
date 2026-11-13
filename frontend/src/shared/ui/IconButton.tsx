import type { ButtonHTMLAttributes } from 'react';

/** Дугуй, хүрээтэй icon товч (theme, хаах гэх мэт). aria-label заавал өгнө. */
export function IconButton({ className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { 'aria-label': string }) {
  return <button type="button" className={`icon-btn ${className}`.trim()} {...rest} />;
}

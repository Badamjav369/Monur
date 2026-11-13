import { ChairIcon } from '@/shared/ui';

const FIVE = [0, 1, 2, 3, 4];

/** 0–5 хоорондох утгыг (бутархай ч болно) сандлын дүрсээр харуулна (хуучин од: StarIcon) */
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="stars" role="img" aria-label={`${value} / 5`}>
      <span className="stars__base">{FIVE.map((i) => <ChairIcon key={i} size={size} />)}</span>
      <span className="stars__fill" style={{ width: `${(value / 5) * 100}%` }}>{FIVE.map((i) => <ChairIcon key={i} size={size} />)}</span>
    </span>
  );
}

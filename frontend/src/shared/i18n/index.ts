import { mn, type Dict } from './mn';
import { en } from './en';
import type { Lang } from './types';

export * from './types';
export type { Dict };

export const dictionaries: Record<Lang, Dict> = { mn, en };

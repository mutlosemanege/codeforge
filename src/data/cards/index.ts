import type { Flashcard, LanguageId } from '../../types/domain';
import { CSS_CARDS } from './css';
import { HTML_CARDS } from './html';
import { JAVASCRIPT_CARDS } from './javascript';
import { REACT_CARDS } from './react';
import { TYPESCRIPT_CARDS } from './typescript';

export {
  CSS_CARDS,
  HTML_CARDS,
  JAVASCRIPT_CARDS,
  REACT_CARDS,
  TYPESCRIPT_CARDS,
};

export const SEED_CARDS: readonly Flashcard[] = [
  ...JAVASCRIPT_CARDS,
  ...HTML_CARDS,
  ...CSS_CARDS,
  ...REACT_CARDS,
  ...TYPESCRIPT_CARDS,
];

export function getSeedCardsByLanguage(language: LanguageId): Flashcard[] {
  return SEED_CARDS.filter((card) => card.language === language);
}

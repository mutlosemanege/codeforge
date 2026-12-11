import type { CodeChallenge, LanguageId } from '../../types/domain';
import { CSS_CHALLENGES } from './css';
import { HTML_CHALLENGES } from './html';
import { JAVASCRIPT_CHALLENGES } from './javascript';
import { REACT_CHALLENGES } from './react';
import { TYPESCRIPT_CHALLENGES } from './typescript';

export {
  CSS_CHALLENGES,
  HTML_CHALLENGES,
  JAVASCRIPT_CHALLENGES,
  REACT_CHALLENGES,
  TYPESCRIPT_CHALLENGES,
};

export const ALL_CHALLENGES: readonly CodeChallenge[] = [
  ...JAVASCRIPT_CHALLENGES,
  ...HTML_CHALLENGES,
  ...CSS_CHALLENGES,
  ...REACT_CHALLENGES,
  ...TYPESCRIPT_CHALLENGES,
];

export function getChallengesByLanguage(language: LanguageId): CodeChallenge[] {
  return ALL_CHALLENGES.filter((challenge) => challenge.language === language);
}

export function getChallengeById(id: string): CodeChallenge | undefined {
  return ALL_CHALLENGES.find((challenge) => challenge.id === id);
}

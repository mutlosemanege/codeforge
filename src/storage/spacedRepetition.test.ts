import { describe, expect, it } from 'vitest';
import {
  INITIAL_EASE_FACTOR,
  MIN_EASE_FACTOR,
  MS_PER_DAY,
  applyReviewQuality,
  createReviewItem,
  isDueForReview,
  qualityFromAttempt,
  sortDueReviews,
} from '@/storage/spacedRepetition';

describe('SM-2 Spaced Repetition (spacedRepetition.ts)', () => {
  const baseDate = new Date('2026-12-03T10:00:00.000Z');

  it('erstellt einen neuen Eintrag mit SM-2-Standardwerten', () => {
    const item = createReviewItem({
      conceptTag: 'html:headings',
      courseId: 'html',
      lessonId: 'html-02',
      taskId: 't-1',
      now: baseDate,
    });

    expect(item.id).toBe('html-02:t-1');
    expect(item.easeFactor).toBe(INITIAL_EASE_FACTOR);
    expect(item.intervalDays).toBe(0);
    expect(item.repetitions).toBe(0);
    expect(item.errorCount).toBe(0);
    expect(item.lastReviewedAt).toBeNull();
    expect(item.nextReviewAt).toBe(baseDate.toISOString());
  });

  it('mappt Aufgabenversuche konsistent auf SM-2-Qualitätsstufen (0–5)', () => {
    expect(qualityFromAttempt({ passed: false, attemptCount: 1, hintsUsed: 0 })).toBe(2);
    expect(qualityFromAttempt({ passed: false, attemptCount: 3, hintsUsed: 1 })).toBe(1);
    expect(qualityFromAttempt({ passed: true, attemptCount: 1, hintsUsed: 0 })).toBe(5);
    expect(qualityFromAttempt({ passed: true, attemptCount: 1, hintsUsed: 1 })).toBe(4);
    expect(qualityFromAttempt({ passed: true, attemptCount: 2, hintsUsed: 0 })).toBe(4);
    expect(qualityFromAttempt({ passed: true, attemptCount: 3, hintsUsed: 0 })).toBe(3);
  });

  it('steigert Intervalle über 1 Tag -> 6 Tage -> gerundetes Produkt mit easeFactor', () => {
    const initial = createReviewItem({
      id: 'css-01:t-1',
      conceptTag: 'css:selectors',
      courseId: 'css',
      lessonId: 'css-01',
      taskId: 't-1',
      now: baseDate,
    });

    const first = applyReviewQuality(initial, 5, baseDate);
    expect(first.repetitions).toBe(1);
    expect(first.intervalDays).toBe(1);
    expect(first.easeFactor).toBe(2.6);
    expect(first.errorCount).toBe(0);
    expect(first.lastReviewedAt).toBe(baseDate.toISOString());
    expect(first.nextReviewAt).toBe(new Date(baseDate.getTime() + 1 * MS_PER_DAY).toISOString());

    const day2 = new Date(baseDate.getTime() + 1 * MS_PER_DAY);
    const second = applyReviewQuality(first, 5, day2);
    expect(second.repetitions).toBe(2);
    expect(second.intervalDays).toBe(6);
    expect(second.easeFactor).toBe(2.7);
    expect(second.nextReviewAt).toBe(new Date(day2.getTime() + 6 * MS_PER_DAY).toISOString());

    const day8 = new Date(day2.getTime() + 6 * MS_PER_DAY);
    const third = applyReviewQuality(second, 4, day8);
    expect(third.repetitions).toBe(3);
    expect(third.easeFactor).toBe(2.7);
    expect(third.intervalDays).toBe(Math.round(6 * 2.7));
  });

  it('setzt repetitions bei quality < 3 zurück, erhöht errorCount und unterschreitet nie 1.3', () => {
    let item = createReviewItem({
      conceptTag: 'css:flexbox',
      courseId: 'css',
      lessonId: 'css-10',
      taskId: 't-2',
      now: baseDate,
    });

    item = applyReviewQuality(item, 5, baseDate);
    item = applyReviewQuality(item, 5, baseDate);
    expect(item.repetitions).toBe(2);
    expect(item.intervalDays).toBe(6);

    const failed = applyReviewQuality(item, 1, baseDate);
    expect(failed.repetitions).toBe(0);
    expect(failed.intervalDays).toBe(1);
    expect(failed.errorCount).toBe(1);

    // Mehrfache Totalausfälle dürfen easeFactor nicht unter MIN_EASE_FACTOR (1.3) drücken.
    let low = failed;
    for (let i = 0; i < 10; i += 1) {
      low = applyReviewQuality(low, 0, baseDate);
    }
    expect(low.easeFactor).toBe(MIN_EASE_FACTOR);
    expect(low.errorCount).toBe(11);
  });

  it('filtert und sortiert fällige Wiederholungen (überfälligste zuerst, dann höhere errorCount)', () => {
    const overdueEarly = {
      ...createReviewItem({
        id: 'a',
        conceptTag: 'html:tags',
        courseId: 'html',
        lessonId: 'html-01',
        taskId: 't-1',
        now: new Date('2026-12-01T10:00:00.000Z'),
      }),
      errorCount: 1,
    };
    const dueSameTimeLowError = {
      ...createReviewItem({
        id: 'b',
        conceptTag: 'html:links',
        courseId: 'html',
        lessonId: 'html-08',
        taskId: 't-1',
        now: baseDate,
      }),
      errorCount: 1,
    };
    const dueSameTimeHighError = {
      ...createReviewItem({
        id: 'c',
        conceptTag: 'css:grid',
        courseId: 'css',
        lessonId: 'css-14',
        taskId: 't-1',
        now: baseDate,
      }),
      errorCount: 4,
    };
    const futureItem = createReviewItem({
      id: 'd',
      conceptTag: 'css:colors',
      courseId: 'css',
      lessonId: 'css-02',
      taskId: 't-1',
      now: new Date('2026-12-05T10:00:00.000Z'),
    });

    expect(isDueForReview(overdueEarly, baseDate)).toBe(true);
    expect(isDueForReview(futureItem, baseDate)).toBe(false);

    const sorted = sortDueReviews(
      [futureItem, dueSameTimeLowError, dueSameTimeHighError, overdueEarly],
      baseDate,
    );

    expect(sorted.map((entry) => entry.id)).toEqual(['a', 'c', 'b']);
  });
});

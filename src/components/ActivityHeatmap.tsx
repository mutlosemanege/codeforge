import { useMemo, useState } from 'react';
import { parseLocalDateKey, type HeatmapDay } from '../domain/streakEngine';

const MONTH_LABELS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const WEEKDAY_LABELS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

export interface HeatmapCellLayout {
  day: HeatmapDay;
  column: number;
  row: number;
  label: string;
  formattedLongDate: string;
}

export interface HeatmapLayout {
  cells: HeatmapCellLayout[];
  months: { column: number; label: string }[];
  columns: number;
}

/** Ordnet die 84 Tage in Wochenspalten (Montag oben) und setzt Monats-Labels. */
export function buildHeatmapLayout(days: readonly HeatmapDay[]): HeatmapLayout {
  const first = days[0];
  if (!first) {
    return { cells: [], months: [], columns: 0 };
  }

  const offset = (parseLocalDateKey(first.dateKey).getDay() + 6) % 7;
  const months: { column: number; label: string; partial: boolean }[] = [];

  const cells = days.map((day, index) => {
    const position = offset + index;
    const column = Math.floor(position / 7) + 1;
    const row = (position % 7) + 1;
    const date = parseLocalDateKey(day.dateKey);

    const label = MONTH_LABELS[date.getMonth()] ?? '';
    if (index === 0 && date.getDate() <= 20) {
      months.push({ column, label, partial: true });
    } else if (date.getDate() === 1) {
      const previous = months[months.length - 1];
      if (previous?.partial && column - previous.column < 3) {
        months.pop();
      }
      const last = months[months.length - 1];
      if (!last || column - last.column >= 3) {
        months.push({ column, label, partial: false });
      }
    }

    const formattedDate = date.toLocaleDateString('de-DE', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    const formattedLongDate = date.toLocaleDateString('de-DE', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const pathTasksSolved = day.pathTasksSolved ?? 0;
    const parts = [
      `${day.cardsReviewed} ${plural(day.cardsReviewed, 'Karte', 'Karten')}`,
      `${day.testsPassed} ${plural(day.testsPassed, 'Test', 'Tests')}`,
      ...(pathTasksSolved > 0
        ? [`${pathTasksSolved} ${plural(pathTasksSolved, 'Pfad-Aufgabe', 'Pfad-Aufgaben')}`]
        : []),
    ];
    const cellLabel = `${formattedDate}: ${parts.join(', ')}${day.goalMet ? ' · Tagesziel erreicht' : ''}`;

    return { day, column, row, label: cellLabel, formattedLongDate };
  });

  return {
    cells,
    months: months.map(({ column, label }) => ({ column, label })),
    columns: Math.ceil((offset + days.length) / 7),
  };
}

export interface ActivityHeatmapProps {
  days: readonly HeatmapDay[];
  /** Erlaubt das Anklicken einzelner Kalendertage zur Detailansicht (z. B. im Streak-Fenster). */
  interactive?: boolean;
}

export function ActivityHeatmap({ days, interactive = false }: ActivityHeatmapProps) {
  const heatmap = useMemo(() => buildHeatmapLayout(days), [days]);
  const activeDays = useMemo(() => days.filter((day) => day.count > 0).length, [days]);
  const goalDays = useMemo(() => days.filter((day) => day.goalMet).length, [days]);
  const todayKey = days[days.length - 1]?.dateKey ?? '';

  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  const selectedCell = useMemo(() => {
    if (!interactive || heatmap.cells.length === 0) {
      return null;
    }
    return (
      heatmap.cells.find((cell) => cell.day.dateKey === selectedDateKey) ??
      heatmap.cells[heatmap.cells.length - 1] ??
      null
    );
  }, [heatmap.cells, interactive, selectedDateKey]);

  return (
    <div className="heatmap-block">
      <div className="heatmap-figure">
        <div
          className="heatmap-months"
          aria-hidden="true"
          style={{ gridTemplateColumns: `repeat(${heatmap.columns}, var(--cell))` }}
        >
          {heatmap.months.map((month) => (
            <span key={`${month.column}-${month.label}`} style={{ gridColumn: month.column }}>
              {month.label}
            </span>
          ))}
        </div>

        <div className="heatmap-weekdays" aria-hidden="true">
          {WEEKDAY_LABELS.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>

        {interactive ? (
          <div
            className="heatmap-grid"
            role="group"
            aria-label={`Wählbare Aktivitäts-Heatmap der letzten 84 Tage: ${activeDays} aktive Tage, Tagesziel an ${goalDays} Tagen erreicht`}
          >
            {heatmap.cells.map(({ day, column, row, label }) => {
              const isToday = day.dateKey === todayKey;
              const isSelected = selectedCell?.day.dateKey === day.dateKey;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  className={`heatmap-cell heatmap-cell-btn${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`}
                  data-level={day.level}
                  aria-label={label}
                  aria-pressed={isSelected}
                  title={label}
                  style={{ gridColumn: column, gridRow: row }}
                  onClick={() => setSelectedDateKey(day.dateKey)}
                />
              );
            })}
          </div>
        ) : (
          <div
            className="heatmap-grid"
            role="img"
            aria-label={`Aktivitäts-Heatmap der letzten 84 Tage: ${activeDays} aktive Tage, Tagesziel an ${goalDays} Tagen erreicht`}
          >
            {heatmap.cells.map(({ day, column, row, label }) => (
              <span
                key={day.dateKey}
                className={`heatmap-cell${day.dateKey === todayKey ? ' is-today' : ''}`}
                data-level={day.level}
                title={label}
                style={{ gridColumn: column, gridRow: row }}
              />
            ))}
          </div>
        )}
      </div>

      <div className="heatmap-legend">
        <span>{interactive ? 'Tag anklicken für Details · Heute umrandet' : 'Heute umrandet'}</span>
        <div className="heatmap-legend-scale" aria-hidden="true">
          <span>Weniger</span>
          <span className="heatmap-cell" data-level={0} />
          <span className="heatmap-cell" data-level={1} />
          <span className="heatmap-cell" data-level={2} />
          <span className="heatmap-cell" data-level={3} />
          <span className="heatmap-cell" data-level={4} />
          <span>Mehr</span>
        </div>
      </div>

      {interactive && selectedCell && (
        <div className="heatmap-selected-detail" role="status" aria-live="polite">
          <div className="heatmap-selected-date">
            <span>{selectedCell.formattedLongDate}</span>
            {selectedCell.day.dateKey === todayKey && (
              <span className="badge">Heute</span>
            )}
            {selectedCell.day.goalMet && (
              <span className="badge badge-success">Tagesziel erreicht</span>
            )}
          </div>
          <div className="heatmap-selected-counts">
            <span>
              <strong>{selectedCell.day.cardsReviewed}</strong>{' '}
              {plural(selectedCell.day.cardsReviewed, 'Karte', 'Karten')} gelernt
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong>{selectedCell.day.testsPassed}</strong>{' '}
              {plural(selectedCell.day.testsPassed, 'Code-Test', 'Code-Tests')} bestanden
            </span>
            {(selectedCell.day.pathTasksSolved ?? 0) > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  <strong>{selectedCell.day.pathTasksSolved}</strong>{' '}
                  {plural(selectedCell.day.pathTasksSolved ?? 0, 'Pfad-Aufgabe', 'Pfad-Aufgaben')}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>
              <strong>{selectedCell.day.count}</strong>{' '}
              {plural(selectedCell.day.count, 'Einheit', 'Einheiten')} gesamt
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

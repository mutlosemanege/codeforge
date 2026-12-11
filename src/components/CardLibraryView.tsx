import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Award,
  BookOpen,
  Download,
  Edit3,
  ExternalLink,
  Lightbulb,
  Plus,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  LANGUAGES,
  MASTERY_LEVELS,
  type Flashcard,
  type LanguageId,
  type MasteryLevel,
} from '../types/domain';
import { CardEditorDialog } from './CardEditorDialog';
import { IdeCodeBlock } from './IdeCodeBlock';

const SYNTAX_FILENAMES: Record<LanguageId, string> = {
  javascript: 'syntax.js',
  html: 'syntax.html',
  css: 'syntax.css',
  react: 'syntax.tsx',
  typescript: 'syntax.ts',
};

interface CardDetailDialogProps {
  card: Flashcard | null;
  onClose: () => void;
  onEdit?: (card: Flashcard) => void;
}

export function CardDetailDialog({ card, onClose, onEdit }: CardDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (card && !dialog.open) {
      dialog.returnValue = '';
      dialog.showModal();
    } else if (!card && dialog.open) {
      dialog.returnValue = '';
      dialog.close();
    }
  }, [card]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
      if (dialog.open) {
        dialog.close();
      }
    }
    onClose();
  };

  const langInfo = card ? LANGUAGES.find((l) => l.id === card.language) : undefined;
  const levelInfo = card ? MASTERY_LEVELS.find((m) => m.id === card.level) : undefined;

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="card-detail-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
    >
      {card && (
        <>
          <div className="dialog-header">
            <div className="stack-sm" style={{ gap: 'var(--space-1)' }}>
              <div className="row-wrap">
                {langInfo && (
                  <span className="badge">
                    <span
                      className="lang-dot"
                      style={{ backgroundColor: langInfo.accentColor }}
                      aria-hidden="true"
                    />
                    {langInfo.label}
                  </span>
                )}
                {levelInfo && (
                  <span className="badge badge-rank">
                    <Award size={13} aria-hidden="true" />
                    {levelInfo.label}
                  </span>
                )}
                <span className="badge">{card.topic}</span>
              </div>
              <h2 id="card-detail-title" style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>
                {card.title}
              </h2>
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label="Detailansicht schließen"
              onClick={handleClose}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="dialog-body">
            <div className="stack-sm">
              <div className="field-label">Frage</div>
              <p style={{ fontWeight: 600 }}>{card.prompt}</p>
            </div>

            {card.syntax && (
              <div className="stack-sm">
                <div className="field-label">Exakte Syntax</div>
                <IdeCodeBlock
                  code={card.syntax}
                  language={card.language}
                  filename={SYNTAX_FILENAMES[card.language]}
                  showLineNumbers={false}
                  compact
                />
              </div>
            )}

            {card.readAloud && (
              <div className="read-aloud-box stack-sm">
                <div className="row-wrap" style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>
                  <Volume2 size={16} aria-hidden="true" />
                  <span>So liest du es auf Deutsch</span>
                </div>
                <p>{card.readAloud}</p>
              </div>
            )}

            <div className="stack-sm">
              <div className="field-label">Antwort</div>
              <p>{card.answer}</p>
            </div>

            {card.whyItMatters && (
              <div className="why-box stack-sm">
                <div className="row-wrap" style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>
                  <Lightbulb size={16} aria-hidden="true" />
                  <span>Warum brauchst du das?</span>
                </div>
                <p>{card.whyItMatters}</p>
              </div>
            )}

            {card.codeExample && (
              <div className="stack-sm">
                <div className="field-label">Code-Beispiel</div>
                <IdeCodeBlock
                  code={card.codeExample}
                  language={card.language}
                  specLabel={card.specVersion}
                />
              </div>
            )}

            {card.pitfalls.length > 0 && (
              <div className="stack-sm">
                <div className="field-label">Stolperfallen</div>
                <ul className="pitfalls-list">
                  {card.pitfalls.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="row-between">
              <span className="text-muted">Spec: {card.specVersion}</span>
              {card.docUrl && (
                <a
                  href={card.docUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm"
                >
                  <BookOpen size={14} aria-hidden="true" />
                  Offizielle Doku
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <div className="dialog-footer">
            {onEdit && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const current = card;
                  handleClose();
                  onEdit(current);
                }}
              >
                <Edit3 size={15} aria-hidden="true" />
                Bearbeiten
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={handleClose}>
              Schließen
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}

interface CardLibraryViewProps {
  cards: readonly Flashcard[];
  onSaveCard: (card: Flashcard) => Promise<Flashcard>;
  onDeleteCard: (cardId: string, cardTitle?: string) => Promise<void>;
  onExportCardsJson: () => string;
  onExportBackupJson: () => Promise<string>;
  onImportJson: (rawJson: string) => Promise<{ kind: 'backup' | 'cards'; count: number }>;
}

export function CardLibraryView({
  cards,
  onSaveCard,
  onDeleteCard,
  onExportCardsJson,
  onExportBackupJson,
  onImportJson,
}: CardLibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState<LanguageId | 'all'>('all');
  const [levelFilter, setLevelFilter] = useState<MasteryLevel | 'all'>('all');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [customOnly, setCustomOnly] = useState(false);

  const [detailCard, setDetailCard] = useState<Flashcard | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Flashcard | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const deleteDialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;

    if (deleteTarget && !dialog.open) {
      dialog.returnValue = '';
      dialog.showModal();
    } else if (!deleteTarget && dialog.open) {
      dialog.returnValue = '';
      dialog.close();
    }
  }, [deleteTarget]);

  const closeDeleteDialog = () => {
    const dialog = deleteDialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
      if (dialog.open) {
        dialog.close();
      }
    }
    setDeleteTarget(null);
  };

  const availableTopics = useMemo(() => {
    const set = new Set<string>();
    for (const card of cards) {
      if (languageFilter === 'all' || card.language === languageFilter) {
        set.add(card.topic);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'de'));
  }, [cards, languageFilter]);

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cards.filter((card) => {
      if (card.is_deleted) return false;
      if (languageFilter !== 'all' && card.language !== languageFilter) return false;
      if (levelFilter !== 'all' && card.level !== levelFilter) return false;
      if (topicFilter !== 'all' && card.topic !== topicFilter) return false;
      if (customOnly && !card.isCustom) return false;
      if (!q) return true;

      return (
        card.title.toLowerCase().includes(q) ||
        card.topic.toLowerCase().includes(q) ||
        card.prompt.toLowerCase().includes(q) ||
        card.answer.toLowerCase().includes(q) ||
        card.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [cards, searchQuery, languageFilter, levelFilter, topicFilter, customOnly]);

  const triggerDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCards = () => {
    const json = onExportCardsJson();
    triggerDownload(`codeforge-karten-${new Date().toISOString().slice(0, 10)}.json`, json);
    setStatusFeedback({
      type: 'success',
      text: `${cards.length} Karteikarten als JSON exportiert.`,
    });
  };

  const handleExportBackup = async () => {
    const json = await onExportBackupJson();
    triggerDownload(`codeforge-backup-${new Date().toISOString().slice(0, 10)}.json`, json);
    setStatusFeedback({
      type: 'success',
      text: 'Vollständiges Lernstand-Backup als JSON exportiert.',
    });
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = await onImportJson(text);
      setStatusFeedback({
        type: 'success',
        text:
          result.kind === 'backup'
            ? 'Vollständiges Backup erfolgreich wiederhergestellt.'
            : `${result.count} Karteikarten erfolgreich importiert.`,
      });
    } catch (err) {
      setStatusFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Import fehlgeschlagen.',
      });
    }
  };

  return (
    <div className="stack-md">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Kartenbibliothek</h1>
          <p className="page-subtitle" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {filteredCards.length} von {cards.length} Karteikarten angezeigt
          </p>
        </div>

        <div className="row-wrap">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingCard(null);
              setEditorOpen(true);
            }}
          >
            <Plus size={16} aria-hidden="true" />
            Neue Karte
          </button>

          <button type="button" className="btn" onClick={handleExportCards}>
            <Download size={16} aria-hidden="true" />
            Karten-JSON
          </button>

          <button type="button" className="btn" onClick={() => void handleExportBackup()}>
            <Download size={16} aria-hidden="true" />
            Backup-JSON
          </button>

          <button
            type="button"
            className="btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={16} aria-hidden="true" />
            JSON-Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="JSON-Datei für Import auswählen"
            onChange={(e) => void handleImportFile(e)}
          />
        </div>
      </div>

      {statusFeedback && (
        <div
          className={`panel ${statusFeedback.type === 'error' ? 'badge-danger' : 'badge-success'}`}
          role="status"
          style={{ padding: 'var(--space-3) var(--space-4)' }}
        >
          {statusFeedback.text}
        </div>
      )}

      {/* Filter */}
      <section className="panel" aria-label="Bibliotheksfilter">
        <div className="filter-bar" style={{ marginBottom: 0 }}>
          <div className="field-group">
            <label className="field-label" htmlFor="lib-search">
              Suche
            </label>
            <input
              id="lib-search"
              className="input"
              type="search"
              placeholder="Titel, Syntax, Tag..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="lib-lang">
              Sprache
            </label>
            <select
              id="lib-lang"
              className="select"
              value={languageFilter}
              onChange={(e) => {
                setLanguageFilter(e.target.value as LanguageId | 'all');
                setTopicFilter('all');
              }}
            >
              <option value="all">Alle Sprachen</option>
              {LANGUAGES.map((lang) => (
                <option key={lang.id} value={lang.id}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="lib-level">
              Rang / Stufe
            </label>
            <select
              id="lib-level"
              className="select"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as MasteryLevel | 'all')}
            >
              <option value="all">Alle Stufen</option>
              {MASTERY_LEVELS.map((lvl) => (
                <option key={lvl.id} value={lvl.id}>
                  {lvl.rank}. {lvl.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="lib-topic">
              Kategorie
            </label>
            <select
              id="lib-topic"
              className="select"
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
            >
              <option value="all">Alle Kategorien</option>
              {availableTopics.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          </div>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={customOnly}
              onChange={(e) => setCustomOnly(e.target.checked)}
            />
            <span>Nur eigene</span>
          </label>
        </div>
      </section>

      {/* Kartenliste */}
      {filteredCards.length === 0 ? (
        <section className="panel" style={{ textAlign: 'center', paddingBlock: 'var(--space-8)' }}>
          <p className="text-muted">Keine passenden Karteikarten gefunden.</p>
        </section>
      ) : (
        <div className="card-grid">
          {filteredCards.map((card) => {
            const langInfo = LANGUAGES.find((l) => l.id === card.language);
            const levelInfo = MASTERY_LEVELS.find((m) => m.id === card.level);

            return (
              <article key={card.id} className="panel library-card">
                <div className="row-wrap">
                  {langInfo && (
                    <span className="badge">
                      <span
                        className="lang-dot"
                        style={{ backgroundColor: langInfo.accentColor }}
                        aria-hidden="true"
                      />
                      {langInfo.shortLabel}
                    </span>
                  )}
                  {levelInfo && <span className="badge badge-rank">{levelInfo.label}</span>}
                  {card.isCustom && <span className="badge badge-success">Eigene</span>}
                </div>

                <div className="stack-sm">
                  <div className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
                    {card.topic}
                  </div>
                  <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>{card.title}</h2>
                  <p className="text-muted">{card.prompt}</p>
                </div>

                <div className="row-wrap" style={{ marginTop: 'auto', paddingTop: 'var(--space-2)' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setDetailCard(card)}
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setEditingCard(card);
                      setEditorOpen(true);
                    }}
                  >
                    <Edit3 size={14} aria-hidden="true" />
                    Bearbeiten
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    aria-label={`Karte ${card.title} löschen`}
                    onClick={() => setDeleteTarget(card)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Löschen
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail-Dialog */}
      <CardDetailDialog
        card={detailCard}
        onClose={() => setDetailCard(null)}
        onEdit={(card) => {
          setEditingCard(card);
          setEditorOpen(true);
        }}
      />

      {/* Editor-Dialog */}
      <CardEditorDialog
        open={editorOpen}
        cardToEdit={editingCard}
        onClose={() => {
          setEditorOpen(false);
          setEditingCard(null);
        }}
        onSave={async (card) => {
          await onSaveCard(card);
          setStatusFeedback({
            type: 'success',
            text: `Karte „${card.title}“ gespeichert.`,
          });
        }}
      />

      {/* Lösch-Bestätigungs-Dialog */}
      <dialog
        ref={deleteDialogRef}
        className="app-dialog"
        aria-labelledby="delete-confirm-title"
        onCancel={(e) => {
          e.preventDefault();
          closeDeleteDialog();
        }}
      >
        {deleteTarget && (
          <>
            <div className="dialog-header">
              <h2 id="delete-confirm-title" style={{ fontSize: 'var(--text-lg)', fontWeight: 600 }}>
                Karte löschen?
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label="Schließen"
                onClick={closeDeleteDialog}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="dialog-body">
              <p>
                Möchtest du die Karte <strong>„{deleteTarget.title}“</strong> wirklich entfernen?
                {!deleteTarget.isCustom &&
                  ' (Standardkarten werden ausgeblendet und können per Backup wiederhergestellt werden.)'}
              </p>
            </div>
            <div className="dialog-footer">
              <button type="button" className="btn" onClick={closeDeleteDialog}>
                Abbrechen
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  const target = deleteTarget;
                  closeDeleteDialog();
                  void onDeleteCard(target.id, target.title);
                }}
              >
                Endgültig löschen
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}

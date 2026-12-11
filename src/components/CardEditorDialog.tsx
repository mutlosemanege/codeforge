import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { X } from 'lucide-react';
import { LOCAL_USER_ID } from '../repositories/LocalStorageRepository';
import {
  LANGUAGES,
  MASTERY_LEVELS,
  type Flashcard,
  type LanguageId,
  type MasteryLevel,
} from '../types/domain';

interface CardEditorDialogProps {
  open: boolean;
  cardToEdit: Flashcard | null;
  onClose: () => void;
  onSave: (card: Flashcard) => Promise<void>;
}

interface FormState {
  language: LanguageId;
  level: MasteryLevel;
  topic: string;
  title: string;
  prompt: string;
  syntax: string;
  readAloud: string;
  answer: string;
  whyItMatters: string;
  codeExample: string;
  pitfallsText: string;
  tagsText: string;
  difficulty: 1 | 2 | 3;
  specVersion: string;
  docUrl: string;
}

function buildInitialState(card: Flashcard | null): FormState {
  if (card) {
    return {
      language: card.language,
      level: card.level,
      topic: card.topic,
      title: card.title,
      prompt: card.prompt,
      syntax: card.syntax,
      readAloud: card.readAloud,
      answer: card.answer,
      whyItMatters: card.whyItMatters,
      codeExample: card.codeExample,
      pitfallsText: card.pitfalls.join('\n'),
      tagsText: card.tags.join(', '),
      difficulty: card.difficulty,
      specVersion: card.specVersion,
      docUrl: card.docUrl,
    };
  }
  return {
    language: 'javascript',
    level: 'aspirant',
    topic: '',
    title: '',
    prompt: '',
    syntax: '',
    readAloud: '',
    answer: '',
    whyItMatters: '',
    codeExample: '',
    pitfallsText: '',
    tagsText: '',
    difficulty: 1,
    specVersion: 'Eigene Karte',
    docUrl: 'https://developer.mozilla.org/de/',
  };
}

export function CardEditorDialog({
  open,
  cardToEdit,
  onClose,
  onSave,
}: CardEditorDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pointerDownBackdropRef = useRef(false);
  const [form, setForm] = useState<FormState>(() => buildInitialState(cardToEdit));
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setForm(buildInitialState(cardToEdit));
    setErrorMsg('');
  }, [cardToEdit, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.returnValue = '';
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (!open && dialog.open) {
      dialog.returnValue = '';
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
      if (dialog.open) {
        if (typeof dialog.close === 'function') {
          dialog.close();
        } else {
          dialog.removeAttribute('open');
        }
      }
    }
    onClose();
  };

  const handleDialogMouseDown = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || event.target !== dialog) {
      pointerDownBackdropRef.current = false;
      return;
    }
    const rect = dialog.getBoundingClientRect();
    const insideBox =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    pointerDownBackdropRef.current = !insideBox;
  };

  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }
    if (event.target !== dialog || !pointerDownBackdropRef.current) {
      return;
    }
    const rect = dialog.getBoundingClientRect();
    const insideBox =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!insideBox) {
      handleClose();
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.prompt.trim() || !form.answer.trim()) {
      setErrorMsg('Bitte fülle mindestens Titel, Frage und Antwort aus.');
      return;
    }

    setIsSaving(true);
    setErrorMsg('');
    try {
      const now = new Date().toISOString();
      const defaultDocUrl =
        LANGUAGES.find((l) => l.id === form.language)?.docUrl ??
        'https://developer.mozilla.org/de/';

      const card: Flashcard = {
        id:
          cardToEdit?.id ??
          `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        language: form.language,
        level: form.level,
        topic: form.topic.trim() || 'Allgemein',
        title: form.title.trim(),
        prompt: form.prompt.trim(),
        readAloud: form.readAloud.trim(),
        whyItMatters: form.whyItMatters.trim(),
        syntax: form.syntax.trim(),
        answer: form.answer.trim(),
        codeExample: form.codeExample,
        pitfalls: form.pitfallsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        tags: form.tagsText
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        difficulty: form.difficulty,
        docUrl: form.docUrl.trim() || defaultDocUrl,
        specVersion: form.specVersion.trim() || 'Eigene Notiz',
        verified: true,
        relatedChallengeId: cardToEdit?.relatedChallengeId,
        isCustom: cardToEdit ? cardToEdit.isCustom : true,
        user_id: cardToEdit?.user_id ?? LOCAL_USER_ID,
        created_at: cardToEdit?.created_at ?? now,
        updated_at: now,
        is_deleted: false,
      };

      await onSave(card);
      handleClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Speichern fehlgeschlagen.');
    } finally {
      setIsSaving(false);
    }
  };

  const closedByAttr = { closedby: 'any' } as Record<string, string>;

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="card-editor-title"
      {...closedByAttr}
      onMouseDown={handleDialogMouseDown}
      onClick={handleDialogClick}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onClose={() => {
        if (open) {
          onClose();
        }
      }}
    >
      <div className="dialog-header">
        <h2 id="card-editor-title" style={{ fontSize: 'var(--text-lg)', fontWeight: 800 }}>
          {cardToEdit ? 'Karteikarte bearbeiten' : 'Neue Karteikarte erstellen'}
        </h2>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-label="Dialog schließen"
          onClick={handleClose}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="stack-md" style={{ display: 'contents' }}>
        <div className="dialog-body">
          {errorMsg && (
            <div className="badge badge-danger" style={{ borderRadius: 'var(--radius-md)', padding: 'var(--space-3)', whiteSpace: 'normal' }}>
              {errorMsg}
            </div>
          )}

          <div className="filter-bar" style={{ marginBottom: 0 }}>
            <div className="field-group">
              <label className="field-label" htmlFor="edit-lang">
                Sprache
              </label>
              <select
                id="edit-lang"
                className="select"
                value={form.language}
                onChange={(e) =>
                  setForm((f) => ({ ...f, language: e.target.value as LanguageId }))
                }
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="edit-level">
                Wissensstufe
              </label>
              <select
                id="edit-level"
                className="select"
                value={form.level}
                onChange={(e) =>
                  setForm((f) => ({ ...f, level: e.target.value as MasteryLevel }))
                }
              >
                {MASTERY_LEVELS.map((lvl) => (
                  <option key={lvl.id} value={lvl.id}>
                    {lvl.rank}. {lvl.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="edit-difficulty">
                Schwierigkeit
              </label>
              <select
                id="edit-difficulty"
                className="select"
                value={form.difficulty}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    difficulty: Number(e.target.value) as 1 | 2 | 3,
                  }))
                }
              >
                <option value={1}>1 – Einstieg</option>
                <option value={2}>2 – Fortgeschritten</option>
                <option value={3}>3 – Vertiefung</option>
              </select>
            </div>
          </div>

          <div className="filter-bar" style={{ marginBottom: 0 }}>
            <div className="field-group">
              <label className="field-label" htmlFor="edit-title">
                Titel *
              </label>
              <input
                id="edit-title"
                className="input"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="z. B. Nullish Coalescing (??)"
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="edit-topic">
                Kategorie / Thema
              </label>
              <input
                id="edit-topic"
                className="input"
                type="text"
                value={form.topic}
                onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}
                placeholder="z. B. Operatoren"
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="edit-prompt">
              Frage (Vorderseite) *
            </label>
            <textarea
              id="edit-prompt"
              className="textarea"
              required
              value={form.prompt}
              onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))}
              placeholder="Was soll abgefragt werden?"
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="edit-syntax">
              Exakte Syntax
            </label>
            <input
              id="edit-syntax"
              className="input text-mono"
              type="text"
              value={form.syntax}
              onChange={(e) => setForm((f) => ({ ...f, syntax: e.target.value }))}
              placeholder="const result = value ?? fallback;"
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="edit-read-aloud">
              So liest du es auf Deutsch
            </label>
            <input
              id="edit-read-aloud"
              className="input"
              type="text"
              value={form.readAloud}
              onChange={(e) => setForm((f) => ({ ...f, readAloud: e.target.value }))}
              placeholder="Nimm value – und nur falls es null oder undefined ist, nimm fallback."
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="edit-answer">
              Antwort &amp; Erklärung *
            </label>
            <textarea
              id="edit-answer"
              className="textarea"
              required
              value={form.answer}
              onChange={(e) => setForm((f) => ({ ...f, answer: e.target.value }))}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="edit-why">
              Warum brauchst du das?
            </label>
            <textarea
              id="edit-why"
              className="textarea"
              style={{ minHeight: '4.5rem' }}
              value={form.whyItMatters}
              onChange={(e) => setForm((f) => ({ ...f, whyItMatters: e.target.value }))}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="edit-example">
              Code-Beispiel
            </label>
            <textarea
              id="edit-example"
              className="textarea text-mono"
              value={form.codeExample}
              onChange={(e) => setForm((f) => ({ ...f, codeExample: e.target.value }))}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="edit-pitfalls">
              Stolperfallen (eine pro Zeile)
            </label>
            <textarea
              id="edit-pitfalls"
              className="textarea"
              style={{ minHeight: '4.5rem' }}
              value={form.pitfallsText}
              onChange={(e) => setForm((f) => ({ ...f, pitfallsText: e.target.value }))}
            />
          </div>

          <div className="filter-bar" style={{ marginBottom: 0 }}>
            <div className="field-group">
              <label className="field-label" htmlFor="edit-tags">
                Tags (kommagetrennt)
              </label>
              <input
                id="edit-tags"
                className="input"
                type="text"
                value={form.tagsText}
                onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))}
                placeholder="operator, es2020, fallback"
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="edit-spec">
                Spec-Version
              </label>
              <input
                id="edit-spec"
                className="input"
                type="text"
                value={form.specVersion}
                onChange={(e) => setForm((f) => ({ ...f, specVersion: e.target.value }))}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="edit-doc-url">
                Offizielle Doku-URL
              </label>
              <input
                id="edit-doc-url"
                className="input"
                type="url"
                value={form.docUrl}
                onChange={(e) => setForm((f) => ({ ...f, docUrl: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <div className="dialog-footer">
          <button type="button" className="btn" onClick={handleClose}>
            Abbrechen
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? 'Speichern...' : 'Karte speichern'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

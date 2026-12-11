import { useEffect, useRef } from 'react';
import * as monaco from 'monaco-editor';
import type { DiagnosticItem } from '@/types/runner';
import {
  analyzeHtmlCssDiagnostics,
  translateGenericDiagnostic,
  type HtmlCssLanguage,
} from '@/engine/errorTranslator/htmlCss';
import { translateTypeScriptDiagnostic } from '@/engine/errorTranslator/typescript';
import { ensureMonacoSetup, getMonacoThemeName } from './monacoSetup';

/**
 * Alle Programmiersprachen, die unser lokaler Monaco-Editor unterstützt.
 */
export type EditorLanguage =
  | 'html'
  | 'css'
  | 'typescript'
  | 'javascript'
  | 'python'
  | 'sql';

export interface CodeEditorProps {
  /** Aktueller Quelltext im Editor (kontrollierte React-Prop). */
  value: string;
  /** Aktive Sprache für Syntax-Highlighting und Sprachprüfung. */
  language: EditorLanguage;
  /** Wird bei jeder Benutzereingabe im Editor aufgerufen. */
  onChange?: (value: string) => void;
  /** Wenn `true`, ist der Code nur lesbar (z. B. für Musterlösungen). */
  readOnly?: boolean;
  /** Farbmodus des Editors (Standard: `'light'`). */
  theme?: 'light' | 'dark';
  /** CSS-Höhe des Editor-Containers (Standard: `'100%'`). */
  height?: string;
  /** Liefert übersetzte, anfängerfreundliche Diagnose-Hinweise zurück. */
  onDiagnosticsChange?: (items: DiagnosticItem[]) => void;
  /** Wird beim Tastenkürzel Cmd+Enter (macOS) bzw. Strg+Enter (Windows/Linux) ausgelöst. */
  onRunShortcut?: () => void;
  /** Barrierefreie Beschreibung des Editors für Screenreader. */
  ariaLabel?: string;
  /** Optionaler virtueller Dateiname für eigene Undo-Historie & Diagnose-Meldungen (z. B. `'index.html'`). */
  fileName?: string;
}

/**
 * Fortlaufender Zähler für eindeutige interne Monaco-Model-Namensräume (`inmemory://...`).
 * Verhindert URI-Kollisionen, wenn mehrere Editoren gleichzeitig offen sind
 * oder React im StrictMode doppelt mountet.
 */
let nextEditorInstanceId = 1;

/** Standard-Dateiendung pro Sprache, damit Monaco-Sprachworker Dateien sauber zuordnen. */
const DEFAULT_EXTENSION_BY_LANGUAGE: Record<EditorLanguage, string> = {
  html: 'html',
  css: 'css',
  typescript: 'ts',
  javascript: 'js',
  python: 'py',
  sql: 'sql',
};

function isHtmlOrCss(language: EditorLanguage): language is HtmlCssLanguage {
  return language === 'html' || language === 'css';
}

function buildModelUri(
  instanceId: number,
  language: EditorLanguage,
  fileName?: string,
): monaco.Uri {
  const safeName =
    fileName && fileName.trim().length > 0
      ? encodeURIComponent(fileName.trim())
      : `file.${DEFAULT_EXTENSION_BY_LANGUAGE[language]}`;
  return monaco.Uri.parse(`inmemory://codepfad/editor-${instanceId}/${safeName}`);
}

/**
 * Wiederverwendbare React-Wrapper-Komponente rund um `monaco-editor`.
 *
 * Architekturentscheidungen:
 * 1. Wir binden `monaco-editor` direkt (ohne `@monaco-editor/react`) an,
 *    damit niemals versehentlich ein externer CDN-Loader geladen wird.
 * 2. Pro `fileName` verwaltet die Komponente ein eigenes Monaco-TextModel
 *    (`monaco.editor.getModel(uri) ?? monaco.editor.createModel(...)`) samt ViewState.
 *    So bleibt beim Tab-Wechsel zwischen `index.html` und `styles.css` der gesamte
 *    `⌘+Z`-Undo-Verlauf und die Cursor-Position jeder Datei erhalten!
 */
export function CodeEditor({
  value,
  language,
  onChange,
  readOnly = false,
  theme = 'light',
  height = '100%',
  onDiagnosticsChange,
  onRunShortcut,
  ariaLabel = 'Code-Editor',
  fileName,
}: CodeEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const activeModelRef = useRef<monaco.editor.ITextModel | null>(null);
  const instanceIdRef = useRef<number | null>(null);

  /** Alle von dieser Editor-Instanz erzeugten Models + ViewStates (pro URI), für sauberes Aufräumen. */
  const ownedModelsRef = useRef<Map<string, monaco.editor.ITextModel>>(new Map());
  const viewStatesRef = useRef<Map<string, monaco.editor.ICodeEditorViewState>>(new Map());

  /**
   * Callbacks und aktuelle Werte in Refs halten:
   * So muss die Monaco-Instanz nicht bei jedem Re-Render neu aufgebaut werden,
   * selbst wenn die Elternkomponente Inline-Funktionen übergibt.
   */
  const onChangeRef = useRef(onChange);
  const onDiagnosticsChangeRef = useRef(onDiagnosticsChange);
  const onRunShortcutRef = useRef(onRunShortcut);
  const languageRef = useRef<EditorLanguage>(language);
  const fileNameRef = useRef<string | undefined>(fileName);
  const valueRef = useRef<string>(value);

  // Verhindert Endlosschleifen, wenn `value` von außen (z. B. Tab-Wechsel/Reset) gesetzt wird
  const isApplyingExternalValueRef = useRef(false);
  const diagnosticsTimerRef = useRef<number | null>(null);

  onChangeRef.current = onChange;
  onDiagnosticsChangeRef.current = onDiagnosticsChange;
  onRunShortcutRef.current = onRunShortcut;
  languageRef.current = language;
  fileNameRef.current = fileName;
  valueRef.current = value;

  /**
   * Liest optional die aktuellen Monaco-Marker für das aktive Model aus, übersetzt sie
   * (und kombiniert sie bei HTML/CSS mit unseren statischen Anfänger-Prüfungen)
   * und meldet das Ergebnis an `onDiagnosticsChange`.
   *
   * `includeMonacoMarkers = false` wird direkt nach einem externen `setValue` oder
   * Sprachwechsel genutzt, damit keine veralteten Worker-Marker aus dem vorherigen
   * Code kurz aufblitzen – frische Worker-Marker treffen kurz darauf über
   * `onDidChangeMarkers` ein.
   */
  const emitDiagnostics = useRef(
    (model: monaco.editor.ITextModel, includeMonacoMarkers = true) => {
      const callback = onDiagnosticsChangeRef.current;
      if (!callback || model.isDisposed()) {
        return;
      }

      const currentLanguage = languageRef.current;
      const currentFile = fileNameRef.current;
      const markers = includeMonacoMarkers
        ? monaco.editor.getModelMarkers({ resource: model.uri })
        : [];

      if (isHtmlOrCss(currentLanguage)) {
        const diagnostics = analyzeHtmlCssDiagnostics({
          code: model.getValue(),
          language: currentLanguage,
          markers,
          file: currentFile,
        });
        callback(diagnostics);
        return;
      }

      if (currentLanguage === 'typescript' || currentLanguage === 'javascript') {
        const tsDiagnostics = markers.map((marker) =>
          translateTypeScriptDiagnostic(marker, currentFile),
        );
        callback(tsDiagnostics);
        return;
      }

      const fallbackDiagnostics = markers.map((marker) =>
        translateGenericDiagnostic(marker, currentLanguage, currentFile),
      );
      callback(fallbackDiagnostics);
    },
  );

  /**
   * Holt das bestehende Monaco-Model für eine virtuelle Datei oder legt es neu an.
   */
  const getOrCreateModel = useRef(
    (
      instanceId: number,
      targetLanguage: EditorLanguage,
      targetFileName: string | undefined,
      initialContent: string,
    ): monaco.editor.ITextModel => {
      const uri = buildModelUri(instanceId, targetLanguage, targetFileName);
      const uriKey = uri.toString();

      let model = monaco.editor.getModel(uri);
      if (!model || model.isDisposed()) {
        model = monaco.editor.createModel(initialContent, targetLanguage, uri);
      } else if (model.getLanguageId() !== targetLanguage) {
        monaco.editor.setModelLanguage(model, targetLanguage);
      }

      ownedModelsRef.current.set(uriKey, model);
      return model;
    },
  );

  // 1. Editor und initiales Model einmalig beim Mounten erstellen und beim Unmount sauber aufräumen
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    ensureMonacoSetup();

    const instanceId = nextEditorInstanceId;
    nextEditorInstanceId += 1;
    instanceIdRef.current = instanceId;

    const initialModel = getOrCreateModel.current(
      instanceId,
      languageRef.current,
      fileNameRef.current,
      valueRef.current,
    );
    activeModelRef.current = initialModel;

    const editor = monaco.editor.create(container, {
      model: initialModel,
      theme: getMonacoThemeName(theme),
      readOnly,
      ariaLabel,
      // Passt sich automatisch an Größenänderungen im SplitPane an
      automaticLayout: true,
      // Ruhige, anfängerfreundliche Grundeinstellungen
      fontSize: 14,
      lineHeight: 22,
      fontFamily: '"SF Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, monospace',
      tabSize: 2,
      insertSpaces: true,
      wordWrap: 'on',
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      smoothScrolling: true,
      renderLineHighlight: 'line',
      padding: { top: 12, bottom: 12 },
      overviewRulerLanes: 2,
      quickSuggestions: true,
      suggestOnTriggerCharacters: true,
      // Deutsche typografische Anführungszeichen/Apostrophe („…“, ’) nicht mit gelber Warnbox markieren
      unicodeHighlight: {
        ambiguousCharacters: false,
      },
    });
    editorRef.current = editor;

    // Tastenkürzel Cmd+Enter (macOS) bzw. Strg+Enter (Windows/Linux) zum Ausführen
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      onRunShortcutRef.current?.();
    });

    // Benutzereingaben nach außen melden + statische HTML/CSS-Prüfungen leicht verzögert aktualisieren
    const contentDisposable = editor.onDidChangeModelContent(() => {
      if (isApplyingExternalValueRef.current) {
        return;
      }

      const currentModel = editor.getModel();
      if (!currentModel || currentModel.isDisposed()) {
        return;
      }

      const nextValue = currentModel.getValue();
      onChangeRef.current?.(nextValue);

      if (diagnosticsTimerRef.current !== null) {
        window.clearTimeout(diagnosticsTimerRef.current);
      }
      diagnosticsTimerRef.current = window.setTimeout(() => {
        diagnosticsTimerRef.current = null;
        if (activeModelRef.current && !activeModelRef.current.isDisposed()) {
          emitDiagnostics.current(activeModelRef.current);
        }
      }, 250);
    });

    // Auf Sprach-Diagnosen (Fehler/Warnungen) von Monacos lokalen Web-Workern reagieren
    const markerDisposable = monaco.editor.onDidChangeMarkers((changedUris) => {
      const currentModel = activeModelRef.current;
      if (!currentModel || currentModel.isDisposed()) {
        return;
      }
      const targetUri = currentModel.uri.toString();
      if (changedUris.some((uri) => uri.toString() === targetUri)) {
        emitDiagnostics.current(currentModel);
      }
    });

    // Initiale statische Diagnose auslösen (z. B. wenn Startcode bewusst einen Debug-Fehler enthält)
    emitDiagnostics.current(initialModel);

    const ownedModels = ownedModelsRef.current;
    const viewStates = viewStatesRef.current;

    return () => {
      if (diagnosticsTimerRef.current !== null) {
        window.clearTimeout(diagnosticsTimerRef.current);
        diagnosticsTimerRef.current = null;
      }
      contentDisposable.dispose();
      markerDisposable.dispose();
      editor.dispose();
      for (const model of ownedModels.values()) {
        if (!model.isDisposed()) {
          model.dispose();
        }
      }
      ownedModels.clear();
      viewStates.clear();
      editorRef.current = null;
      activeModelRef.current = null;
      instanceIdRef.current = null;
    };
    // Bewusst nur beim Mount/Unmount – Prop-Änderungen werden in den gezielten Effekten unten synchronisiert
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Datei- oder Sprachwechsel (z. B. zwischen `index.html` und `styles.css`):
  //    Wechselt auf das jeweilige Datei-Model, sodass `⌘+Z` Undo-Verlauf & Cursor erhalten bleiben!
  useEffect(() => {
    const editor = editorRef.current;
    const instanceId = instanceIdRef.current;
    if (!editor || instanceId === null) {
      return;
    }

    const previousModel = editor.getModel();
    const targetModel = getOrCreateModel.current(instanceId, language, fileName, valueRef.current);
    const modelSwitched = previousModel?.uri.toString() !== targetModel.uri.toString();

    if (modelSwitched) {
      if (diagnosticsTimerRef.current !== null) {
        window.clearTimeout(diagnosticsTimerRef.current);
        diagnosticsTimerRef.current = null;
      }

      // Aktuelle Cursor- & Scroll-Position der bisherigen Datei merken
      if (previousModel && !previousModel.isDisposed()) {
        const previousViewState = editor.saveViewState();
        if (previousViewState) {
          viewStatesRef.current.set(previousModel.uri.toString(), previousViewState);
        }
      }

      activeModelRef.current = targetModel;
      editor.setModel(targetModel);

      // Gespeicherte Cursor- & Scroll-Position der Zieldatei wiederherstellen
      const restoredViewState = viewStatesRef.current.get(targetModel.uri.toString());
      if (restoredViewState) {
        editor.restoreViewState(restoredViewState);
      }
    } else if (targetModel.getLanguageId() !== language) {
      if (diagnosticsTimerRef.current !== null) {
        window.clearTimeout(diagnosticsTimerRef.current);
        diagnosticsTimerRef.current = null;
      }
      monaco.editor.setModelLanguage(targetModel, language);
    }

    // Falls der externe Wert (z. B. nach Vorlagenwechsel/Reset) vom gespeicherten Model abweicht, nachziehen
    let valueSynced = false;
    if (targetModel.getValue() !== valueRef.current) {
      valueSynced = true;
      isApplyingExternalValueRef.current = true;
      try {
        targetModel.setValue(valueRef.current);
      } finally {
        isApplyingExternalValueRef.current = false;
      }
    }

    // Bei Datei- oder Wert-Wechsel zunächst ohne veraltete Worker-Marker auswerten; frische folgen per `onDidChangeMarkers`
    emitDiagnostics.current(targetModel, !valueSynced);
  }, [language, fileName]);

  // 3. Externe `value`-Änderungen (z. B. Starter-Code-Reset oder Lektionswechsel) synchronisieren,
  //    OHNE beim normalen Tippen die Cursor-Position oder den Undo-Verlauf zu zerstören.
  useEffect(() => {
    const model = activeModelRef.current;
    if (!model || model.isDisposed()) {
      return;
    }

    // Beim normalen Tippen (und beim normalen Tab-Zurückwechseln!) entspricht `value` exakt dem Model-Inhalt
    if (model.getValue() === value) {
      return;
    }

    if (diagnosticsTimerRef.current !== null) {
      window.clearTimeout(diagnosticsTimerRef.current);
      diagnosticsTimerRef.current = null;
    }

    isApplyingExternalValueRef.current = true;
    try {
      model.setValue(value);
    } finally {
      isApplyingExternalValueRef.current = false;
    }

    // Sofort statisch ohne alte Monaco-Worker-Marker prüfen, damit beim Reset/Vorlagenwechsel
    // keine veralteten Fehlermeldungen aufblitzen; frische Worker-Marker liefert `onDidChangeMarkers`.
    emitDiagnostics.current(model, false);
  }, [value]);

  // 4. Theme-Wechsel (Hell-/Dunkelmodus) live aktualisieren
  useEffect(() => {
    if (!editorRef.current) {
      return;
    }
    monaco.editor.setTheme(getMonacoThemeName(theme));
  }, [theme]);

  // 5. Schreibschutz und Barrierefreiheits-Label aktualisieren
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) {
      return;
    }
    editor.updateOptions({
      readOnly,
      ariaLabel,
    });
  }, [readOnly, ariaLabel]);

  return (
    <div
      ref={containerRef}
      style={{ height }}
      data-testid="codepfad-monaco-editor"
      className="w-full min-h-[200px] overflow-hidden rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] dark:bg-[var(--bg-canvas)]"
    />
  );
}

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  courseManifestSchema,
  courseManifestSourceSchema,
  learningPathConfigSchema,
  lessonSchema,
  miniProjectSchema,
} from '@/content/schemas';
import { buildHtmlCssSrcDoc } from '@/runners/htmlCss/buildSrcDoc';
import { evaluateHtmlCssAssertionsInDocument } from '@/runners/htmlCss/htmlCssTestRunner';
import { runTypeScriptTests } from '@/runners/typescript/tsRunner';
import type { CourseId, Lesson, MiniProject, Task } from '@/types/content';
import type { CodeFiles, DiagnosticItem, TestResult } from '@/types/runner';

/**
 * Integritäts-Suite für alle lokalen Lerninhalte unter `public/content/`.
 *
 * Prüft deterministisch in Vitest/jsdom für HTML, CSS und TypeScript:
 * 1. `learning-path.json` entspricht `learningPathConfigSchema`.
 * 2. Alle Kurs-Manifeste (`course.json`, `lessonFiles`, `miniProjectFiles`) sind valide.
 * 3. Alle IDs (Units, Lessons, Tasks, MiniProjects, Steps) sind global eindeutig.
 * 4. Null externe URLs (`http://` oder `https://`) in Lektionen oder Mini-Projekten.
 * 5. Jede HTML/CSS- und TypeScript-Code-Aufgabe (`debug`, `code-write`, `code-extend`)
 *    besteht mit `solutionFiles` 100 % ihrer Assertions und besteht mit `starterFiles`
 *    noch NICHT alles vorab.
 * 6. Jedes Mini-Projekt besteht mit `solutionFiles` 100 % aller Schritt-Assertions
 *    (und `starterFiles` bestehen nicht bereits alle Schritte).
 * 7. Alle Parsons-, Multiple-Choice- und Fill-Blank-Aufgaben sind strukturell konsistent.
 */

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const contentRoot = path.resolve(currentDir, '../../public/content');
const activeCourses: CourseId[] = ['html', 'css', 'typescript'];

function readJsonFile(filePath: string): { rawText: string; parsed: unknown } {
  const rawText = fs.readFileSync(filePath, 'utf8');
  return { rawText, parsed: JSON.parse(rawText) as unknown };
}

/**
 * Erzeugt ein geparstes HTML-Dokument aus `index.html` und `styles.css`,
 * inklusive `<style>` im `<head>` (wie im echten Browser-Runner).
 */
function buildDocumentFromCodeFiles(files: CodeFiles): Document {
  const html = files['index.html'] ?? '';
  const css = files['styles.css'] ?? '';
  const srcDoc = buildHtmlCssSrcDoc({
    html,
    css,
    runId: 'content-integrity',
  });
  const parser = new DOMParser();
  const doc = parser.parseFromString(srcDoc, 'text/html');

  // Sicherstellen, dass `styles.css` auch direkt als `<style>` im `<head>` vorhanden ist
  if (css.trim().length > 0 && doc.head && !doc.head.querySelector('style[data-codepfad-user-css]')) {
    const styleEl = doc.createElement('style');
    styleEl.setAttribute('data-codepfad-user-css', 'true');
    styleEl.textContent = css;
    doc.head.appendChild(styleEl);
  }

  return doc;
}

function isCodeTask(
  task: Task,
): task is Extract<Task, { type: 'debug' | 'code-write' | 'code-extend' }> {
  return task.type === 'debug' || task.type === 'code-write' || task.type === 'code-extend';
}

function formatFailedResults(results: TestResult[], diagnostics: DiagnosticItem[] = []): string {
  const parts: string[] = [];

  for (const diag of diagnostics.filter((item) => item.severity === 'error')) {
    parts.push(`[Diagnostic ${diag.code ?? 'error'}] ${diag.originalMessage}`);
  }

  for (const result of results.filter((item) => !item.passed)) {
    parts.push(
      `[${result.assertionId}] ${result.description} -> ${result.message ?? 'fehlgeschlagen'}` +
        (result.expected !== undefined
          ? ` (erwartet: ${result.expected}, erhalten: ${result.actual ?? '—'})`
          : ''),
    );
  }

  return parts.join('\n  ');
}

interface LoadedCourseFixture {
  courseId: CourseId;
  courseFile: string;
  lessons: Array<{ file: string; lesson: Lesson }>;
  projects: Array<{ file: string; project: MiniProject }>;
  rawFiles: Array<{ file: string; rawText: string }>;
}

function loadCourseFixtures(): LoadedCourseFixture[] {
  return activeCourses.map((courseId) => {
    const courseDir = path.join(contentRoot, 'courses', courseId);
    const courseFile = path.join(courseDir, 'course.json');
    const courseJson = readJsonFile(courseFile);
    const parsedSource = courseManifestSourceSchema.parse(courseJson.parsed);

    const lessons: Array<{ file: string; lesson: Lesson }> = [];
    const projects: Array<{ file: string; project: MiniProject }> = [];
    const rawFiles: Array<{ file: string; rawText: string }> = [
      { file: path.relative(contentRoot, courseFile), rawText: courseJson.rawText },
    ];

    const resolvedUnits = parsedSource.units.map((unitSource) => {
      const unitLessons: Lesson[] = [];
      for (const relLessonFile of unitSource.lessonFiles ?? []) {
        const absLessonFile = path.join(courseDir, relLessonFile);
        const lessonJson = readJsonFile(absLessonFile);
        const lesson = lessonSchema.parse(lessonJson.parsed);
        lessons.push({
          file: path.relative(contentRoot, absLessonFile),
          lesson,
        });
        rawFiles.push({
          file: path.relative(contentRoot, absLessonFile),
          rawText: lessonJson.rawText,
        });
        unitLessons.push(lesson);
      }
      return {
        id: unitSource.id,
        courseId: unitSource.courseId,
        order: unitSource.order,
        title: unitSource.title,
        description: unitSource.description,
        conceptTags: unitSource.conceptTags,
        lessons: unitLessons,
        ...(unitSource.miniProjectId ? { miniProjectId: unitSource.miniProjectId } : {}),
      };
    });

    const resolvedProjects: MiniProject[] = [];
    for (const relProjectFile of parsedSource.miniProjectFiles ?? []) {
      const absProjectFile = path.join(courseDir, relProjectFile);
      const projectJson = readJsonFile(absProjectFile);
      const project = miniProjectSchema.parse(projectJson.parsed);
      projects.push({
        file: path.relative(contentRoot, absProjectFile),
        project,
      });
      rawFiles.push({
        file: path.relative(contentRoot, absProjectFile),
        rawText: projectJson.rawText,
      });
      resolvedProjects.push(project);
    }

    // Komplettes zusammengesetztes Manifest ebenfalls gegen `courseManifestSchema` prüfen
    courseManifestSchema.parse({
      id: parsedSource.id,
      title: parsedSource.title,
      shortTitle: parsedSource.shortTitle,
      description: parsedSource.description,
      accentColor: parsedSource.accentColor,
      icon: parsedSource.icon,
      estimatedHours: parsedSource.estimatedHours,
      prerequisites: parsedSource.prerequisites,
      units: resolvedUnits,
      miniProjects: resolvedProjects,
    });

    return {
      courseId,
      courseFile: path.relative(contentRoot, courseFile),
      lessons,
      projects,
      rawFiles,
    };
  });
}

describe('Content-Integrität: HTML-, CSS- & TypeScript-Kurse (public/content/)', () => {
  it('validiert public/content/learning-path.json gegen learningPathConfigSchema', () => {
    const learningPathFile = path.join(contentRoot, 'learning-path.json');
    const { parsed } = readJsonFile(learningPathFile);
    const config = learningPathConfigSchema.parse(parsed);

    expect(config.id).toBe('codepfad-standard');
    expect(config.courseOrder).toContain('html');
    expect(config.courseOrder).toContain('css');
    expect(config.courseOrder).toContain('typescript');
  });

  const fixtures = loadCourseFixtures();

  it('validiert alle course.json-, Lektions- und Mini-Projekt-Dateien für HTML, CSS und TypeScript', () => {
    const htmlFixture = fixtures.find((entry) => entry.courseId === 'html');
    const cssFixture = fixtures.find((entry) => entry.courseId === 'css');
    const tsFixture = fixtures.find((entry) => entry.courseId === 'typescript');

    expect(htmlFixture).toBeDefined();
    expect(cssFixture).toBeDefined();
    expect(tsFixture).toBeDefined();
    expect(htmlFixture!.lessons.length).toBeGreaterThanOrEqual(18);
    expect(cssFixture!.lessons.length).toBeGreaterThanOrEqual(18);
    expect(tsFixture!.lessons.length).toBeGreaterThanOrEqual(20);
    expect(htmlFixture!.projects.length).toBeGreaterThanOrEqual(1);
    expect(cssFixture!.projects.length).toBeGreaterThanOrEqual(1);
    expect(tsFixture!.projects.length).toBeGreaterThanOrEqual(1);
  });

  it('stellt global eindeutige IDs über alle Units, Lektionen, Tasks, Projekte und Steps sicher', () => {
    const seenIds = new Map<string, string>();
    const duplicates: string[] = [];

    const register = (id: string, context: string) => {
      const existing = seenIds.get(id);
      if (existing) {
        duplicates.push(`Doppelte ID "${id}": ${existing} <-> ${context}`);
      } else {
        seenIds.set(id, context);
      }
    };

    for (const fixture of fixtures) {
      const courseJson = readJsonFile(path.join(contentRoot, fixture.courseFile));
      const parsedCourse = courseManifestSourceSchema.parse(courseJson.parsed);

      for (const unit of parsedCourse.units) {
        register(unit.id, `${fixture.courseFile} (unit)`);
      }

      for (const { file, lesson } of fixture.lessons) {
        register(lesson.id, `${file} (lesson)`);
        for (const task of lesson.tasks) {
          register(task.id, `${file} (task in ${lesson.id})`);
        }
      }

      for (const { file, project } of fixture.projects) {
        register(project.id, `${file} (project)`);
        for (const step of project.steps) {
          register(step.id, `${file} (step in ${project.id})`);
        }
      }
    }

    expect(duplicates, duplicates.join('\n')).toEqual([]);
  });

  it('enthält NULL externe http://- oder https://-URLs in Lektionen und Mini-Projekten', () => {
    const externalUrlMatches: string[] = [];
    const urlRegex = /https?:\/\/[^\s"'<>\\]+/gi;

    for (const fixture of fixtures) {
      for (const { file, rawText } of fixture.rawFiles) {
        const matches = rawText.match(urlRegex);
        if (matches) {
          externalUrlMatches.push(`${file}: ${matches.join(', ')}`);
        }
      }
    }

    expect(externalUrlMatches, externalUrlMatches.join('\n')).toEqual([]);
  });

  it('besteht 100 % der Assertions für alle HTML/CSS-Code-Aufgaben mit solutionFiles (und NICHT vorab mit starterFiles)', () => {
    const solutionFailures: string[] = [];
    const prematureStarterPasses: string[] = [];
    let checkedCodeTasks = 0;

    for (const fixture of fixtures) {
      if (fixture.courseId !== 'html' && fixture.courseId !== 'css') {
        continue;
      }

      for (const { file, lesson } of fixture.lessons) {
        for (const task of lesson.tasks) {
          if (!isCodeTask(task)) {
            continue;
          }
          checkedCodeTasks += 1;

          // 1. Musterlösung muss 100 % der Assertions bestehen
          const solutionDoc = buildDocumentFromCodeFiles(task.solutionFiles);
          const solutionResults = evaluateHtmlCssAssertionsInDocument(
            solutionDoc,
            task.solutionFiles,
            task.assertions,
          );
          if (!solutionResults.every((result) => result.passed)) {
            solutionFailures.push(
              `${file} | ${lesson.id} / ${task.id} (${task.type}):\n  ${formatFailedResults(solutionResults)}`,
            );
          }

          // 2. Starter-Code darf NICHT schon alle Assertions bestehen
          const starterDoc = buildDocumentFromCodeFiles(task.starterFiles);
          const starterResults = evaluateHtmlCssAssertionsInDocument(
            starterDoc,
            task.starterFiles,
            task.assertions,
          );
          if (starterResults.length > 0 && starterResults.every((result) => result.passed)) {
            prematureStarterPasses.push(
              `${file} | ${lesson.id} / ${task.id} (${task.type}): starterFiles bestehen bereits alle ${starterResults.length} Assertions`,
            );
          }
        }
      }
    }

    expect(checkedCodeTasks).toBeGreaterThan(0);
    expect(solutionFailures, solutionFailures.join('\n\n')).toEqual([]);
    expect(prematureStarterPasses, prematureStarterPasses.join('\n')).toEqual([]);
  });

  it('besteht 100 % der Assertions für alle TypeScript-Code-Aufgaben mit solutionFiles (und NICHT vorab mit starterFiles)', async () => {
    const solutionFailures: string[] = [];
    const prematureStarterPasses: string[] = [];
    let checkedTsTasks = 0;

    const tsFixture = fixtures.find((entry) => entry.courseId === 'typescript');
    expect(tsFixture).toBeDefined();

    for (const { file, lesson } of tsFixture!.lessons) {
      for (const task of lesson.tasks) {
        if (!isCodeTask(task)) {
          continue;
        }
        checkedTsTasks += 1;

        // 1. Musterlösung muss fehlerfrei laufen und 100 % der Assertions bestehen
        const solutionRun = await runTypeScriptTests(
          task.solutionFiles,
          task.assertions,
          task.previewMode,
        );
        if (!solutionRun.allTestsPassed || !solutionRun.testResults.every((r) => r.passed)) {
          solutionFailures.push(
            `${file} | ${lesson.id} / ${task.id} (${task.type}):\n  ${formatFailedResults(solutionRun.testResults, solutionRun.diagnostics)}`,
          );
        }

        // 2. Starter-Code darf NICHT schon alle Assertions bestehen
        const starterRun = await runTypeScriptTests(
          task.starterFiles,
          task.assertions,
          task.previewMode,
        );
        if (starterRun.allTestsPassed && starterRun.testResults.length > 0) {
          prematureStarterPasses.push(
            `${file} | ${lesson.id} / ${task.id} (${task.type}): starterFiles bestehen bereits alle ${starterRun.testResults.length} Assertions`,
          );
        }
      }
    }

    expect(checkedTsTasks).toBeGreaterThan(0);
    expect(solutionFailures, solutionFailures.join('\n\n')).toEqual([]);
    expect(prematureStarterPasses, prematureStarterPasses.join('\n')).toEqual([]);
  });

  it('besteht 100 % aller Schritt-Assertions für jedes Mini-Projekt (HTML, CSS & TypeScript) mit solutionFiles', async () => {
    const projectFailures: string[] = [];
    const prematureProjectPasses: string[] = [];
    let checkedSteps = 0;

    for (const fixture of fixtures) {
      for (const { file, project } of fixture.projects) {
        let starterStepsPassed = 0;

        if (project.courseId === 'typescript') {
          for (const step of project.steps) {
            checkedSteps += 1;

            const solutionRun = await runTypeScriptTests(
              project.solutionFiles,
              step.assertions,
            );
            if (!solutionRun.allTestsPassed || !solutionRun.testResults.every((r) => r.passed)) {
              projectFailures.push(
                `${file} | ${project.id} / ${step.id}:\n  ${formatFailedResults(solutionRun.testResults, solutionRun.diagnostics)}`,
              );
            }

            const starterRun = await runTypeScriptTests(
              project.starterFiles,
              step.assertions,
            );
            if (starterRun.allTestsPassed && starterRun.testResults.length > 0) {
              starterStepsPassed += 1;
            }
          }
        } else {
          const solutionDoc = buildDocumentFromCodeFiles(project.solutionFiles);
          const starterDoc = buildDocumentFromCodeFiles(project.starterFiles);

          for (const step of project.steps) {
            checkedSteps += 1;

            const solutionResults = evaluateHtmlCssAssertionsInDocument(
              solutionDoc,
              project.solutionFiles,
              step.assertions,
            );
            if (!solutionResults.every((result) => result.passed)) {
              projectFailures.push(
                `${file} | ${project.id} / ${step.id}:\n  ${formatFailedResults(solutionResults)}`,
              );
            }

            const starterResults = evaluateHtmlCssAssertionsInDocument(
              starterDoc,
              project.starterFiles,
              step.assertions,
            );
            if (starterResults.every((result) => result.passed)) {
              starterStepsPassed += 1;
            }
          }
        }

        if (project.steps.length > 0 && starterStepsPassed === project.steps.length) {
          prematureProjectPasses.push(
            `${file} | ${project.id}: starterFiles bestehen bereits alle ${project.steps.length} Projekt-Schritte`,
          );
        }
      }
    }

    expect(checkedSteps).toBeGreaterThan(0);
    expect(projectFailures, projectFailures.join('\n\n')).toEqual([]);
    expect(prematureProjectPasses, prematureProjectPasses.join('\n')).toEqual([]);
  });

  it('prüft strukturelle Konsistenz von Parsons-, Multiple-Choice- und Fill-Blank-Aufgaben', () => {
    const structuralErrors: string[] = [];

    for (const fixture of fixtures) {
      for (const { file, lesson } of fixture.lessons) {
        for (const task of lesson.tasks) {
          if (task.type === 'parsons') {
            const blockById = new Map(task.blocks.map((block) => [block.id, block]));
            for (const solId of task.solutionOrder) {
              const block = blockById.get(solId);
              if (!block) {
                structuralErrors.push(
                  `${file} (${task.id}): solutionOrder referenziert unbekannte Block-ID "${solId}"`,
                );
              } else if (block.isDistractor) {
                structuralErrors.push(
                  `${file} (${task.id}): solutionOrder enthält Distraktor-Block "${solId}"`,
                );
              }
            }
          } else if (task.type === 'multiple-choice') {
            const optionIds = new Set(task.options.map((opt) => opt.id));
            for (const correctId of task.correctOptionIds) {
              if (!optionIds.has(correctId)) {
                structuralErrors.push(
                  `${file} (${task.id}): correctOptionIds enthält unbekannte Option "${correctId}"`,
                );
              }
            }
          } else if (task.type === 'fill-blank') {
            for (const blank of task.blanks) {
              if (!task.codeTemplate.includes(`{{${blank.id}}}`)) {
                structuralErrors.push(
                  `${file} (${task.id}): Platzhalter "{{${blank.id}}}" fehlt in codeTemplate`,
                );
              }
            }
          }
        }
      }
    }

    expect(structuralErrors, structuralErrors.join('\n')).toEqual([]);
  });
});

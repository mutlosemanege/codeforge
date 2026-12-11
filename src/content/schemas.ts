import { z } from 'zod';
import type {
  BridgeLesson,
  CourseId,
  CourseManifest,
  LearningPathConfig,
  Lesson,
  MiniProject,
  Task,
  TestAssertion,
  Unit,
} from '@/types/content';
import type { ProgressSnapshot } from '@/types/progress';

/**
 * Strenge Zod-Schemas für alle Lerninhalte und Fortschritts-Backups von CodePfad.
 *
 * Warum Zod zusätzlich zu TypeScript?
 * TypeScript prüft Typen nur beim Kompilieren. JSON-Dateien unter `public/content/`
 * oder importierte Backup-Dateien werden erst zur Laufzeit geladen – Zod prüft
 * sie beim Einlesen und meldet präzise, welches Feld nicht passt.
 */

export const courseIdSchema: z.ZodType<CourseId> = z.enum([
  'html',
  'css',
  'typescript',
  'python',
  'sql',
]);

export const difficultyLevelSchema = z.enum(['beginner', 'intermediate', 'advanced']);

export const codeFilesSchema = z.record(z.string(), z.string());

export const learningPathConfigSchema: z.ZodType<LearningPathConfig> = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  courseOrder: z.array(courseIdSchema).min(1),
  bridgeLessonIds: z.array(z.string().min(1)),
});

/* -------------------------------------------------------------------------- */
/* Test-Assertions (Discriminated Union über `kind`)                          */
/* -------------------------------------------------------------------------- */

const baseAssertionFields = {
  id: z.string().min(1),
  description: z.string().min(1),
  failureHint: z.string().optional(),
};

const sqlCellValueSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);

const rawTestAssertionSchema = z.discriminatedUnion('kind', [
  z.object({
    ...baseAssertionFields,
    kind: z.literal('stdout-contains'),
    expected: z.string(),
    caseInsensitive: z.boolean().optional(),
  }),
  z.object({
    ...baseAssertionFields,
    kind: z.literal('stdout-equals'),
    expected: z.string(),
    trim: z.boolean().optional(),
    caseInsensitive: z.boolean().optional(),
  }),
  z.object({
    ...baseAssertionFields,
    kind: z.literal('expression-equals'),
    expression: z.string().min(1),
    expected: z.unknown(),
  }),
  z.object({
    ...baseAssertionFields,
    kind: z.literal('dom-exists'),
    selector: z.string().min(1),
    minCount: z.number().int().positive().optional(),
  }),
  z.object({
    ...baseAssertionFields,
    kind: z.literal('dom-text-contains'),
    selector: z.string().min(1),
    expected: z.string(),
    caseInsensitive: z.boolean().optional(),
  }),
  z.object({
    ...baseAssertionFields,
    kind: z.literal('dom-attribute'),
    selector: z.string().min(1),
    attribute: z.string().min(1),
    expected: z.string(),
  }),
  z.object({
    ...baseAssertionFields,
    kind: z.literal('css-computed-style'),
    selector: z.string().min(1),
    property: z.string().min(1),
    expected: z.string(),
  }),
  z.object({
    ...baseAssertionFields,
    kind: z.literal('sql-row-count'),
    expectedCount: z.number().int().nonnegative(),
  }),
  z.object({
    ...baseAssertionFields,
    kind: z.literal('sql-columns'),
    expectedColumns: z.array(z.string().min(1)),
  }),
  z.object({
    ...baseAssertionFields,
    kind: z.literal('sql-contains-row'),
    expectedRow: z.record(z.string(), sqlCellValueSchema),
  }),
  z.object({
    ...baseAssertionFields,
    kind: z.literal('code-matches'),
    file: z.string().min(1).optional(),
    pattern: z.string().min(1),
    flags: z.string().optional(),
    negate: z.boolean().optional(),
  }),
  z.object({
    ...baseAssertionFields,
    kind: z.literal('custom-script'),
    script: z.string().min(1),
  }),
]);

export const testAssertionSchema: z.ZodType<TestAssertion, z.ZodTypeDef, unknown> =
  rawTestAssertionSchema
    .refine(
      (assertion) => assertion.kind !== 'expression-equals' || 'expected' in assertion,
      { message: 'expression-equals benötigt das Feld `expected`.' },
    )
    .transform((assertion) => assertion as TestAssertion);

/* -------------------------------------------------------------------------- */
/* Alle 7 Aufgabentypen (Discriminated Union über `type`)                     */
/* -------------------------------------------------------------------------- */

const baseTaskFields = {
  id: z.string().min(1),
  title: z.string().min(1),
  prompt: z.string().min(1),
  conceptTag: z.string().min(1),
  hints: z.array(z.string()),
  explanation: z.string().min(1),
  xpReward: z.number().int().nonnegative().optional(),
};

const previewModeSchema = z.enum(['web', 'console', 'table', 'none']);

export const predictOutputTaskSchema = z.object({
  ...baseTaskFields,
  type: z.literal('predict-output'),
  language: courseIdSchema,
  code: z.string(),
  options: z.array(z.string()).optional(),
  expectedOutput: z.string(),
  acceptCaseInsensitive: z.boolean().optional(),
});

export const parsonsBlockSchema = z.object({
  id: z.string().min(1),
  code: z.string(),
  indentLevel: z.number().int().nonnegative().optional(),
  isDistractor: z.boolean().optional(),
});

export const parsonsTaskSchema = z.object({
  ...baseTaskFields,
  type: z.literal('parsons'),
  language: courseIdSchema,
  blocks: z.array(parsonsBlockSchema).min(1),
  solutionOrder: z.array(z.string().min(1)).min(1),
  checkIndentation: z.boolean().optional(),
});

export const debugTaskSchema = z.object({
  ...baseTaskFields,
  type: z.literal('debug'),
  language: courseIdSchema,
  starterFiles: codeFilesSchema,
  solutionFiles: codeFilesSchema,
  bugDescription: z.string().optional(),
  assertions: z.array(testAssertionSchema).min(1),
  editableFiles: z.array(z.string().min(1)).optional(),
  previewMode: previewModeSchema.optional(),
});

export const multipleChoiceOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  feedback: z.string().optional(),
});

export const multipleChoiceTaskSchema = z.object({
  ...baseTaskFields,
  type: z.literal('multiple-choice'),
  codeSnippet: z
    .object({
      language: courseIdSchema,
      code: z.string(),
    })
    .optional(),
  options: z.array(multipleChoiceOptionSchema).min(2),
  correctOptionIds: z.array(z.string().min(1)).min(1),
  allowMultiple: z.boolean().optional(),
});

export const fillBlankSlotSchema = z.object({
  id: z.string().min(1),
  acceptedAnswers: z.array(z.string().min(1)).min(1),
  placeholder: z.string().optional(),
  caseSensitive: z.boolean().optional(),
});

export const fillBlankTaskSchema = z.object({
  ...baseTaskFields,
  type: z.literal('fill-blank'),
  language: courseIdSchema,
  codeTemplate: z.string().min(1),
  blanks: z.array(fillBlankSlotSchema).min(1),
});

export const codeWriteTaskSchema = z.object({
  ...baseTaskFields,
  type: z.literal('code-write'),
  language: courseIdSchema,
  starterFiles: codeFilesSchema,
  solutionFiles: codeFilesSchema,
  assertions: z.array(testAssertionSchema).min(1),
  editableFiles: z.array(z.string().min(1)).optional(),
  previewMode: previewModeSchema.optional(),
});

export const codeExtendTaskSchema = z.object({
  ...baseTaskFields,
  type: z.literal('code-extend'),
  language: courseIdSchema,
  starterFiles: codeFilesSchema,
  solutionFiles: codeFilesSchema,
  focusRegion: z
    .object({
      file: z.string().min(1),
      startLine: z.number().int().positive(),
      endLine: z.number().int().positive(),
    })
    .optional(),
  assertions: z.array(testAssertionSchema).min(1),
  editableFiles: z.array(z.string().min(1)).optional(),
  previewMode: previewModeSchema.optional(),
});

export const taskSchema: z.ZodType<Task, z.ZodTypeDef, unknown> = z.discriminatedUnion('type', [
  predictOutputTaskSchema,
  parsonsTaskSchema,
  debugTaskSchema,
  multipleChoiceTaskSchema,
  fillBlankTaskSchema,
  codeWriteTaskSchema,
  codeExtendTaskSchema,
]);

/* -------------------------------------------------------------------------- */
/* Lektionen, Einheiten, Brückenlektionen, Mini-Projekte & Kurs-Manifeste     */
/* -------------------------------------------------------------------------- */

export const lessonSectionSchema = z.object({
  id: z.string().min(1),
  heading: z.string().min(1),
  bodyMarkdown: z.string().min(1),
  codeExample: z
    .object({
      language: courseIdSchema,
      code: z.string(),
      caption: z.string().optional(),
    })
    .optional(),
  callout: z
    .object({
      tone: z.enum(['tip', 'note', 'warning']),
      text: z.string().min(1),
    })
    .optional(),
});

export const lessonSchema: z.ZodType<Lesson, z.ZodTypeDef, unknown> = z.object({
  id: z.string().min(1),
  unitId: z.string().min(1),
  courseId: courseIdSchema,
  order: z.number().int().positive(),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  estimatedMinutes: z.number().positive(),
  conceptTags: z.array(z.string().min(1)),
  xpReward: z.number().int().nonnegative(),
  sections: z.array(lessonSectionSchema),
  tasks: z.array(taskSchema),
  summary: z.string().optional(),
});

const unitBaseFields = {
  id: z.string().min(1),
  courseId: courseIdSchema,
  order: z.number().int().positive(),
  title: z.string().min(1),
  description: z.string().min(1),
  conceptTags: z.array(z.string().min(1)),
  miniProjectId: z.string().min(1).optional(),
};

/** Aufgelöste Einheit mit vollständigen Lektions-Objekten. */
export const unitSchema: z.ZodType<Unit, z.ZodTypeDef, unknown> = z.object({
  ...unitBaseFields,
  lessons: z.array(lessonSchema),
});

/**
 * Modulare oder eingebettete Einheit innerhalb von `course.json`:
 * Unterstützt sowohl `lessonFiles: string[]` (relative JSON-Pfade) als auch inline `lessons: Lesson[]`.
 */
export const unitSourceSchema = z
  .object({
    ...unitBaseFields,
    lessons: z.array(lessonSchema).optional(),
    lessonFiles: z.array(z.string().min(1)).optional(),
  })
  .refine(
    (unit) => Array.isArray(unit.lessons) || Array.isArray(unit.lessonFiles),
    {
      message: 'Jede Einheit braucht entweder `lessons` oder `lessonFiles`.',
    },
  );

export type UnitSource = z.infer<typeof unitSourceSchema>;

export const languageComparisonExampleSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  fromCode: z.string(),
  toCode: z.string(),
  explanation: z.string().min(1),
});

export const bridgeLessonSchema: z.ZodType<BridgeLesson, z.ZodTypeDef, unknown> = z.object({
  id: z.string().min(1),
  fromCourse: courseIdSchema,
  toCourse: courseIdSchema,
  title: z.string().min(1),
  description: z.string().min(1),
  estimatedMinutes: z.number().positive(),
  conceptTags: z.array(z.string().min(1)),
  comparisonExamples: z.array(languageComparisonExampleSchema),
  tasks: z.array(taskSchema),
  xpReward: z.number().int().nonnegative(),
});

export const projectStepSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().positive(),
  title: z.string().min(1),
  instruction: z.string().min(1),
  hints: z.array(z.string()),
  assertions: z.array(testAssertionSchema).min(1),
  conceptTag: z.string().min(1).optional(),
});

export const miniProjectSchema: z.ZodType<MiniProject, z.ZodTypeDef, unknown> = z.object({
  id: z.string().min(1),
  courseId: courseIdSchema,
  unitId: z.string().min(1).optional(),
  title: z.string().min(1),
  description: z.string().min(1),
  difficulty: difficultyLevelSchema,
  estimatedMinutes: z.number().positive(),
  conceptTags: z.array(z.string().min(1)),
  starterFiles: codeFilesSchema,
  solutionFiles: codeFilesSchema,
  steps: z.array(projectStepSchema).min(1),
  xpReward: z.number().int().nonnegative(),
  solutionUnlockAfterAttempts: z.number().int().positive().optional(),
});

const courseManifestBaseFields = {
  id: courseIdSchema,
  title: z.string().min(1),
  shortTitle: z.string().min(1),
  description: z.string().min(1),
  accentColor: z.string().min(1),
  icon: z.string().min(1),
  estimatedHours: z.number().positive(),
  prerequisites: z.array(courseIdSchema),
};

/** Vollständig aufgelöstes Kurs-Manifest (alle Lektionen & Mini-Projekte geladen). */
export const courseManifestSchema: z.ZodType<CourseManifest, z.ZodTypeDef, unknown> = z.object({
  ...courseManifestBaseFields,
  units: z.array(unitSchema),
  miniProjects: z.array(miniProjectSchema),
});

/**
 * Quell-Schema für `public/content/courses/<courseId>/course.json`:
 * Unterstützt modulare Dateireferenzen (`lessonFiles`, `miniProjectFiles`) ebenso wie
 * direkt eingebettete `lessons` und `miniProjects`.
 */
export const courseManifestSourceSchema = z.object({
  ...courseManifestBaseFields,
  units: z.array(unitSourceSchema),
  miniProjects: z.array(miniProjectSchema).optional(),
  miniProjectFiles: z.array(z.string().min(1)).optional(),
});

export type CourseManifestSource = z.infer<typeof courseManifestSourceSchema>;

/* -------------------------------------------------------------------------- */
/* Fortschritts-Backup-Schema (für JSON-Import / -Export in progressStore)    */
/* -------------------------------------------------------------------------- */

export const themePreferenceSchema = z.enum(['light', 'dark', 'system']);

export const userProfileSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().optional(),
  xp: z.number().int().nonnegative(),
  streakDays: z.number().int().nonnegative(),
  lastActiveDate: z.string().nullable(),
  dailyGoalXp: z.number().int().positive(),
  todayXp: z.number().int().nonnegative(),
  theme: themePreferenceSchema,
  autoRunPythonSql: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const lessonProgressSchema = z.object({
  lessonId: z.string().min(1),
  courseId: courseIdSchema,
  status: z.enum(['not-started', 'in-progress', 'completed']),
  completedTaskIds: z.array(z.string()),
  attemptsByTaskId: z.record(z.string(), z.number().int().nonnegative()),
  hintsUsedByTaskId: z.record(z.string(), z.number().int().nonnegative()),
  earnedXp: z.number().int().nonnegative(),
  startedAt: z.string().min(1),
  completedAt: z.string().nullable(),
  lastAccessedAt: z.string().min(1),
});

export const reviewItemSchema = z.object({
  id: z.string().min(1),
  conceptTag: z.string().min(1),
  courseId: courseIdSchema,
  lessonId: z.string().min(1),
  taskId: z.string().min(1),
  easeFactor: z.number().min(1.3),
  intervalDays: z.number().int().nonnegative(),
  repetitions: z.number().int().nonnegative(),
  nextReviewAt: z.string().min(1),
  lastReviewedAt: z.string().nullable(),
  errorCount: z.number().int().nonnegative(),
});

export const projectDraftSchema = z.object({
  projectId: z.string().min(1),
  courseId: courseIdSchema,
  files: codeFilesSchema,
  attemptCount: z.number().int().nonnegative(),
  solutionUnlocked: z.boolean(),
  completedSteps: z.array(z.string()),
  updatedAt: z.string().min(1),
});

export const progressSnapshotSchema: z.ZodType<ProgressSnapshot> = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.string().min(1),
  profile: userProfileSchema,
  lessons: z.record(z.string(), lessonProgressSchema),
  reviews: z.array(reviewItemSchema),
  projects: z.record(z.string(), projectDraftSchema),
});

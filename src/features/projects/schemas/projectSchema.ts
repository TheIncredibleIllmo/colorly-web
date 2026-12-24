import { z } from 'zod';
import { paintName } from '@/features/paints/lib/display';
import type { PaintDetail } from '@/features/paints/types';
import {
  MAX_PREFILL_PROJECT_PAINTS,
  MAX_PROJECT_NAME_LENGTH,
  MAX_PROJECT_NOTES_LENGTH,
  MAX_PROJECT_STEPS,
  MAX_STEP_NOTE_LENGTH,
  MAX_STEP_PAINTS,
  PROJECT_STAGES,
  type ProjectStage,
} from '../constants';
import type { Project, ProjectRequest } from '../types';

export const STEP_SOURCES = ['paints', 'recipe'] as const;
export type StepSource = (typeof STEP_SOURCES)[number];

export const projectStepPaintSchema = z.object({
  paintId: z.number().int().positive(),
  /** Localized paint name kept for the form; not sent to the API. */
  name: z.string(),
  /** Brand and brand code kept for the form; not sent to the API. */
  subtitle: z.string(),
  /** Swatch hex kept for the form; not sent to the API. */
  hexCode: z.string().nullable(),
});

export type ProjectStepPaintForm = z.infer<typeof projectStepPaintSchema>;

export const projectStepSchema = z.object({
  stage: z.enum(PROJECT_STAGES),
  source: z.enum(STEP_SOURCES),
  paints: z.array(projectStepPaintSchema).max(MAX_STEP_PAINTS, 'stepPaintsTooMany'),
  recipeId: z.number().int().positive().nullable(),
  note: z.string().max(MAX_STEP_NOTE_LENGTH, 'stepNoteTooLong'),
  isDone: z.boolean(),
}).superRefine((step, ctx) => {
  if (step.source === 'paints') {
    if (step.paints.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['paints'], message: 'stepPaintRequired' });
    }
    const seen = new Set<number>();
    for (const paint of step.paints) {
      if (seen.has(paint.paintId)) {
        ctx.addIssue({ code: 'custom', path: ['paints'], message: 'stepPaintDuplicate' });
        break;
      }
      seen.add(paint.paintId);
    }
  }
  if (step.source === 'recipe' && step.recipeId === null) {
    ctx.addIssue({ code: 'custom', path: ['recipeId'], message: 'stepRecipeRequired' });
  }
});

export const projectSchema = z.object({
  name: z.string().trim().min(1, 'nameRequired').max(MAX_PROJECT_NAME_LENGTH, 'nameTooLong'),
  notes: z.string().max(MAX_PROJECT_NOTES_LENGTH, 'notesTooLong'),
  steps: z.array(projectStepSchema).max(MAX_PROJECT_STEPS, 'stepsTooMany'),
});

export type ProjectStepForm = z.infer<typeof projectStepSchema>;
export type ProjectForm = z.infer<typeof projectSchema>;

export function emptyProjectStep(stage: ProjectStage = 'Basecoat'): ProjectStepForm {
  return {
    stage,
    source: 'paints',
    paints: [],
    recipeId: null,
    note: '',
    isDone: false,
  };
}

function toStage(stage: string): ProjectStage {
  return (PROJECT_STAGES as readonly string[]).includes(stage) ? (stage as ProjectStage) : 'Other';
}

/** Converts form values into the POST /projects and PUT /projects/{id} body. */
export function toProjectRequest(form: ProjectForm): ProjectRequest {
  return {
    name: form.name.trim(),
    notes: form.notes.trim() || null,
    steps: form.steps.map((step) => ({
      stage: step.stage,
      paintIds: step.source === 'paints' ? step.paints.map((paint) => paint.paintId) : null,
      recipeId: step.source === 'recipe' ? step.recipeId : null,
      note: step.note.trim() || null,
      isDone: step.isDone,
    })),
  };
}

/**
 * Converts a loaded project into a PUT /projects/{id} payload (used when ticking a step).
 * Drops paints and recipes whose name is null so the API does not reject the save as an unknown source.
 */
export function projectToUpdateRequest(project: Project): ProjectRequest {
  return {
    name: project.name,
    notes: project.notes ?? null,
    steps: project.steps.map((step) => {
      const hasRecipe = step.recipeId != null && step.recipeName != null;
      const livePaintIds = hasRecipe
        ? null
        : (step.paints ?? [])
          .filter((paint) => paint.name != null)
          .map((paint) => paint.paintId);
      return {
        stage: step.stage,
        paintIds: livePaintIds,
        recipeId: hasRecipe ? step.recipeId : null,
        note: step.note ?? null,
        isDone: step.isDone,
      };
    }),
  };
}

/** Hydrates the edit form from a loaded project while keeping each step's done state intact. */
export function projectToForm(project: Project, locale: string): ProjectForm {
  return {
    name: project.name,
    notes: project.notes ?? '',
    steps: project.steps.map((step) => {
      if (step.recipeId != null && step.recipeName != null) {
        return {
          stage: toStage(step.stage),
          source: 'recipe',
          paints: [],
          recipeId: step.recipeId,
          note: step.note ?? '',
          isDone: step.isDone,
        };
      }
      const livePaints: ProjectStepPaintForm[] = (step.paints ?? [])
        .filter((paint): paint is typeof paint & { name: string } => paint.name != null)
        .map((paint) => ({
          paintId: paint.paintId,
          name: paintName({ name: paint.name, nameEs: paint.nameEs ?? null }, locale),
          subtitle: [paint.brand, paint.brandCode].filter(Boolean).join(' · '),
          hexCode: paint.hexCode ?? null,
        }));
      return {
        stage: toStage(step.stage),
        source: 'paints',
        paints: livePaints,
        recipeId: null,
        note: step.note ?? '',
        isDone: step.isDone,
      };
    }),
  };
}

/** Completion percentage (0-100) for a project's progress bar. */
export function projectProgress(stepCount: number, doneCount: number): number {
  if (stepCount <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((doneCount / stepCount) * 100)));
}

/**
 * Parses the `paints` query parameter on `/projects/new`: up to 12 unique positive paint IDs, ignoring anything
 * that is not a positive whole number.
 */
export function parsePrefillProjectPaintIds(value: string | null): number[] {
  if (!value) return [];
  const seen = new Set<number>();
  const ids: number[] = [];
  for (const raw of value.split(',')) {
    const token = raw.trim();
    if (!/^\d+$/.test(token)) continue;
    const id = Number(token);
    if (id <= 0 || !Number.isSafeInteger(id) || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
    if (ids.length >= MAX_PREFILL_PROJECT_PAINTS) break;
  }
  return ids;
}

/** Builds initial project form values from prefilled paints: Basecoat for the first step, Layer for the rest. */
export function paintsToInitialProjectForm(paints: readonly PaintDetail[], locale: string): ProjectForm {
  return {
    name: '',
    notes: '',
    steps: paints.map((paint, index) => ({
      stage: index === 0 ? 'Basecoat' : 'Layer',
      source: 'paints',
      paints: [{
        paintId: paint.id,
        name: paintName(paint, locale),
        subtitle: [paint.brand, paint.brandCode].filter(Boolean).join(' · '),
        hexCode: paint.hexCode ?? null,
      }],
      recipeId: null,
      note: '',
      isDone: false,
    })),
  };
}

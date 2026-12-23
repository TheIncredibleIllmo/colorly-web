import { z } from 'zod';
import { paintName } from '@/features/paints/lib/display';
import {
  MAX_PROJECT_NAME_LENGTH,
  MAX_PROJECT_NOTES_LENGTH,
  MAX_PROJECT_STEPS,
  MAX_STEP_NOTE_LENGTH,
  PROJECT_STAGES,
  type ProjectStage,
} from '../constants';
import type { Project, ProjectRequest } from '../types';

export const STEP_SOURCES = ['none', 'paint', 'recipe'] as const;
export type StepSource = (typeof STEP_SOURCES)[number];

export const projectStepSchema = z.object({
  stage: z.enum(PROJECT_STAGES),
  source: z.enum(STEP_SOURCES),
  paintId: z.number().int().positive().nullable(),
  /** Display label kept for the form; not sent to the API. */
  paintLabel: z.string(),
  /** Swatch hex kept for the form; not sent to the API. */
  paintHex: z.string().nullable(),
  recipeId: z.number().int().positive().nullable(),
  note: z.string().max(MAX_STEP_NOTE_LENGTH, 'stepNoteTooLong'),
  isDone: z.boolean(),
}).superRefine((step, ctx) => {
  if (step.source === 'paint' && step.paintId === null) {
    ctx.addIssue({ code: 'custom', path: ['paintId'], message: 'stepPaintRequired' });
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
    source: 'none',
    paintId: null,
    paintLabel: '',
    paintHex: null,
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
      paintId: step.source === 'paint' ? step.paintId : null,
      recipeId: step.source === 'recipe' ? step.recipeId : null,
      note: step.note.trim() || null,
      isDone: step.isDone,
    })),
  };
}

/**
 * Converts a loaded project into a PUT /projects/{id} payload (used when ticking a step).
 * Drops deleted paint/recipe ids whose name is null so the API does not reject the save as an unknown source.
 */
export function projectToUpdateRequest(project: Project): ProjectRequest {
  return {
    name: project.name,
    notes: project.notes ?? null,
    steps: project.steps.map((step) => ({
      stage: step.stage,
      paintId: step.paintName ? (step.paintId ?? null) : null,
      recipeId: step.recipeName ? (step.recipeId ?? null) : null,
      note: step.note ?? null,
      isDone: step.isDone,
    })),
  };
}

/** Hydrates the edit form from a loaded project while keeping each step's done state intact. */
export function projectToForm(project: Project, locale: string): ProjectForm {
  return {
    name: project.name,
    notes: project.notes ?? '',
    steps: project.steps.map((step) => {
      if (step.paintId != null && step.paintName != null) {
        return {
          stage: toStage(step.stage),
          source: 'paint',
          paintId: step.paintId,
          paintLabel: paintName({ name: step.paintName, nameEs: step.paintNameEs ?? null }, locale),
          paintHex: step.paintHex ?? null,
          recipeId: null,
          note: step.note ?? '',
          isDone: step.isDone,
        };
      }
      if (step.recipeId != null && step.recipeName != null) {
        return {
          stage: toStage(step.stage),
          source: 'recipe',
          paintId: null,
          paintLabel: '',
          paintHex: null,
          recipeId: step.recipeId,
          note: step.note ?? '',
          isDone: step.isDone,
        };
      }
      return {
        stage: toStage(step.stage),
        source: 'none',
        paintId: null,
        paintLabel: '',
        paintHex: null,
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

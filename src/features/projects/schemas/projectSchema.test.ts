import { describe, expect, it } from 'vitest';
import {
  MAX_PROJECT_NAME_LENGTH,
  MAX_PROJECT_NOTES_LENGTH,
  MAX_PROJECT_STEPS,
  MAX_STEP_NOTE_LENGTH,
} from '../constants';
import {
  emptyProjectStep,
  projectProgress,
  projectSchema,
  projectToForm,
  projectToUpdateRequest,
  toProjectRequest,
} from './projectSchema';
import type { Project } from '../types';

describe('projectSchema', () => {
  it('accepts a valid project with paint, recipe and plain steps', () => {
    const parsed = projectSchema.safeParse({
      name: '  Space Marine Captain  ',
      notes: 'Blue armour scheme',
      steps: [
        { ...emptyProjectStep('Primer'), source: 'paint', paintId: 5, paintLabel: 'Chaos Black', paintHex: '#111111' },
        { ...emptyProjectStep('Layer'), source: 'recipe', recipeId: 9, note: 'Two thin coats' },
        { ...emptyProjectStep('Varnish'), source: 'none', note: 'Matte spray' },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it('enforces name, notes, step count and step note length limits from the API validator', () => {
    expect(projectSchema.safeParse({ name: '   ', notes: '', steps: [] }).success).toBe(false);
    expect(projectSchema.safeParse({ name: 'a'.repeat(MAX_PROJECT_NAME_LENGTH + 1), notes: '', steps: [] }).success).toBe(false);
    expect(projectSchema.safeParse({ name: 'Ok', notes: 'a'.repeat(MAX_PROJECT_NOTES_LENGTH + 1), steps: [] }).success).toBe(false);
    expect(
      projectSchema.safeParse({
        name: 'Ok',
        notes: '',
        steps: Array.from({ length: MAX_PROJECT_STEPS + 1 }, () => emptyProjectStep('Layer')),
      }).success,
    ).toBe(false);
    expect(
      projectSchema.safeParse({
        name: 'Ok',
        notes: '',
        steps: [{ ...emptyProjectStep('Detail'), note: 'x'.repeat(MAX_STEP_NOTE_LENGTH + 1) }],
      }).success,
    ).toBe(false);
  });

  it('requires a chosen paint or recipe when that source mode is active', () => {
    const missingPaint = projectSchema.safeParse({
      name: 'Squad',
      notes: '',
      steps: [{ ...emptyProjectStep('Basecoat'), source: 'paint', paintId: null }],
    });
    expect(missingPaint.success).toBe(false);

    const missingRecipe = projectSchema.safeParse({
      name: 'Squad',
      notes: '',
      steps: [{ ...emptyProjectStep('Layer'), source: 'recipe', recipeId: null }],
    });
    expect(missingRecipe.success).toBe(false);
  });
});

describe('project request and form mapping', () => {
  it('strips inactive source ids and trims strings in toProjectRequest', () => {
    const request = toProjectRequest({
      name: '  Orc Boss  ',
      notes: '   ',
      steps: [
        { ...emptyProjectStep('Basecoat'), source: 'paint', paintId: 3, recipeId: 99, paintLabel: 'Green', paintHex: '#008800', note: '  Thin  ', isDone: true },
        { ...emptyProjectStep('Shade'), source: 'none', paintId: 3, recipeId: 4, note: '   ', isDone: false },
      ],
    });
    expect(request).toEqual({
      name: 'Orc Boss',
      notes: null,
      steps: [
        { stage: 'Basecoat', paintId: 3, recipeId: null, note: 'Thin', isDone: true },
        { stage: 'Shade', paintId: null, recipeId: null, note: null, isDone: false },
      ],
    });
  });

  it('drops deleted paint and recipe ids in projectToUpdateRequest so toggling still saves', () => {
    const project: Project = {
      id: 1,
      name: 'Knight',
      notes: null,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: null,
      steps: [
        { stage: 'Basecoat', note: null, isDone: true, paintId: 10, paintName: 'Mephiston Red', paintNameEs: null, paintBrand: 'Citadel', paintCode: '21-03', paintHex: '#9A1115', inExistences: true, recipeId: null, recipeName: null },
        { stage: 'Shade', note: 'Old wash', isDone: false, paintId: 99, paintName: null, paintNameEs: null, paintBrand: null, paintCode: null, paintHex: null, inExistences: false, recipeId: null, recipeName: null },
        { stage: 'Highlight', note: null, isDone: false, paintId: null, paintName: null, paintNameEs: null, paintBrand: null, paintCode: null, paintHex: null, inExistences: false, recipeId: 77, recipeName: null },
      ],
    };

    const request = projectToUpdateRequest(project);
    expect(request.steps).toEqual([
      { stage: 'Basecoat', paintId: 10, recipeId: null, note: null, isDone: true },
      { stage: 'Shade', paintId: null, recipeId: null, note: 'Old wash', isDone: false },
      { stage: 'Highlight', paintId: null, recipeId: null, note: null, isDone: false },
    ]);
  });

  it('hydrates localized paint names, keeps isDone, and clears deleted references in projectToForm', () => {
    const project: Project = {
      id: 4,
      name: 'Titan',
      notes: 'Big model',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: null,
      steps: [
        { stage: 'Primer', note: null, isDone: true, paintId: 2, paintName: 'Black', paintNameEs: 'Negro', paintBrand: 'Vallejo', paintCode: '70.950', paintHex: '#111111', inExistences: true, recipeId: null, recipeName: null },
        { stage: 'Layer', note: null, isDone: false, paintId: null, paintName: null, paintNameEs: null, paintBrand: null, paintCode: null, paintHex: null, inExistences: false, recipeId: 8, recipeName: 'Gold NMM' },
        { stage: 'Detail', note: 'Gone paint', isDone: true, paintId: 55, paintName: null, paintNameEs: null, paintBrand: null, paintCode: null, paintHex: null, inExistences: false, recipeId: null, recipeName: null },
      ],
    };

    const form = projectToForm(project, 'es');
    expect(form.steps[0]).toMatchObject({ source: 'paint', paintId: 2, paintLabel: 'Negro', isDone: true });
    expect(form.steps[1]).toMatchObject({ source: 'recipe', recipeId: 8, isDone: false });
    expect(form.steps[2]).toMatchObject({ source: 'none', paintId: null, recipeId: null, note: 'Gone paint', isDone: true });
  });

  it('computes bounded progress percentages', () => {
    expect(projectProgress(0, 0)).toBe(0);
    expect(projectProgress(7, 3)).toBe(43);
    expect(projectProgress(5, 5)).toBe(100);
    expect(projectProgress(4, 9)).toBe(100);
  });
});

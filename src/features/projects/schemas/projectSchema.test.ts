import { describe, expect, it } from 'vitest';
import {
  MAX_PROJECT_NAME_LENGTH,
  MAX_PROJECT_NOTES_LENGTH,
  MAX_PROJECT_STEPS,
  MAX_STEP_NOTE_LENGTH,
  MAX_STEP_PAINTS,
} from '../constants';
import {
  emptyProjectStep,
  paintsToInitialProjectForm,
  parsePrefillProjectPaintIds,
  projectProgress,
  projectSchema,
  projectToForm,
  projectToUpdateRequest,
  toProjectRequest,
} from './projectSchema';
import type { Project } from '../types';

const stepPaint = (paintId: number, name = `Paint ${paintId}`) => ({
  paintId,
  name,
  subtitle: 'Citadel',
  hexCode: '#111111',
});

describe('projectSchema', () => {
  it('accepts a valid project with multi-paint and recipe steps', () => {
    const parsed = projectSchema.safeParse({
      name: '  Space Marine Captain  ',
      notes: 'Blue armour scheme',
      steps: [
        { ...emptyProjectStep('Primer'), source: 'paints', paints: [stepPaint(5, 'Chaos Black'), stepPaint(6, 'Grey Seer')] },
        { ...emptyProjectStep('Layer'), source: 'recipe', recipeId: 9, note: 'Two thin coats' },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it('enforces name, notes, step count, step paints count, duplicate paint and step note limits', () => {
    expect(projectSchema.safeParse({ name: '   ', notes: '', steps: [] }).success).toBe(false);
    expect(projectSchema.safeParse({ name: 'a'.repeat(MAX_PROJECT_NAME_LENGTH + 1), notes: '', steps: [] }).success).toBe(false);
    expect(projectSchema.safeParse({ name: 'Ok', notes: 'a'.repeat(MAX_PROJECT_NOTES_LENGTH + 1), steps: [] }).success).toBe(false);
    expect(
      projectSchema.safeParse({
        name: 'Ok',
        notes: '',
        steps: Array.from({ length: MAX_PROJECT_STEPS + 1 }, () => ({
          ...emptyProjectStep('Layer'),
          paints: [stepPaint(1)],
        })),
      }).success,
    ).toBe(false);
    expect(
      projectSchema.safeParse({
        name: 'Ok',
        notes: '',
        steps: [{ ...emptyProjectStep('Detail'), paints: [stepPaint(1)], note: 'x'.repeat(MAX_STEP_NOTE_LENGTH + 1) }],
      }).success,
    ).toBe(false);
    expect(
      projectSchema.safeParse({
        name: 'Ok',
        notes: '',
        steps: [{
          ...emptyProjectStep('Basecoat'),
          paints: Array.from({ length: MAX_STEP_PAINTS + 1 }, (_, index) => stepPaint(index + 1)),
        }],
      }).success,
    ).toBe(false);
    expect(
      projectSchema.safeParse({
        name: 'Ok',
        notes: '',
        steps: [{ ...emptyProjectStep('Basecoat'), paints: [stepPaint(3), stepPaint(3)] }],
      }).success,
    ).toBe(false);
  });

  it('requires at least one paint or a chosen recipe depending on the source mode', () => {
    const missingPaint = projectSchema.safeParse({
      name: 'Squad',
      notes: '',
      steps: [{ ...emptyProjectStep('Basecoat'), source: 'paints', paints: [] }],
    });
    expect(missingPaint.success).toBe(false);
    if (!missingPaint.success) {
      expect(missingPaint.error.issues.map((issue) => issue.message)).toContain('stepPaintRequired');
    }

    const missingRecipe = projectSchema.safeParse({
      name: 'Squad',
      notes: '',
      steps: [{ ...emptyProjectStep('Layer'), source: 'recipe', recipeId: null }],
    });
    expect(missingRecipe.success).toBe(false);
    if (!missingRecipe.success) {
      expect(missingRecipe.error.issues.map((issue) => issue.message)).toContain('stepRecipeRequired');
    }
  });
});

describe('project request and form mapping', () => {
  it('sends ordered paintIds, strips inactive source ids and trims strings in toProjectRequest', () => {
    const request = toProjectRequest({
      name: '  Orc Boss  ',
      notes: '   ',
      steps: [
        {
          ...emptyProjectStep('Basecoat'),
          source: 'paints',
          paints: [stepPaint(3, 'Green'), stepPaint(7, 'Dark Green')],
          recipeId: 99,
          note: '  Thin  ',
          isDone: true,
        },
        {
          ...emptyProjectStep('Shade'),
          source: 'recipe',
          paints: [stepPaint(3)],
          recipeId: 4,
          note: '   ',
          isDone: false,
        },
      ],
    });
    expect(request).toEqual({
      name: 'Orc Boss',
      notes: null,
      steps: [
        { stage: 'Basecoat', paintIds: [3, 7], recipeId: null, note: 'Thin', isDone: true },
        { stage: 'Shade', paintIds: null, recipeId: 4, note: null, isDone: false },
      ],
    });
  });

  it('keeps live paints and drops gone paints/recipes in projectToUpdateRequest so ticking still saves', () => {
    const project: Project = {
      id: 1,
      name: 'Knight',
      notes: null,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: null,
      photos: [],
      steps: [
        {
          stage: 'Basecoat',
          note: null,
          isDone: true,
          paints: [
            { paintId: 10, name: 'Mephiston Red', nameEs: null, brand: 'Citadel', brandCode: '21-03', hexCode: '#9A1115', inExistences: true },
            { paintId: 99, name: null, nameEs: null, brand: null, brandCode: null, hexCode: null, inExistences: false },
            { paintId: 12, name: 'Evil Sunz Scarlet', nameEs: null, brand: 'Citadel', brandCode: '22-03', hexCode: '#C01411', inExistences: false },
          ],
          recipeId: null,
          recipeName: null,
        },
        {
          stage: 'Shade',
          note: 'All paints gone',
          isDone: false,
          paints: [
            { paintId: 88, name: null, nameEs: null, brand: null, brandCode: null, hexCode: null, inExistences: false },
          ],
          recipeId: null,
          recipeName: null,
        },
        {
          stage: 'Varnish',
          note: 'Old step with neither',
          isDone: false,
          paints: [],
          recipeId: null,
          recipeName: null,
        },
        {
          stage: 'Highlight',
          note: null,
          isDone: false,
          paints: [],
          recipeId: 77,
          recipeName: null,
        },
        {
          stage: 'Detail',
          note: null,
          isDone: false,
          paints: [],
          recipeId: 5,
          recipeName: 'Gold NMM',
        },
      ],
    };

    const request = projectToUpdateRequest(project);
    expect(request.steps).toEqual([
      { stage: 'Basecoat', paintIds: [10, 12], recipeId: null, note: null, isDone: true },
      { stage: 'Shade', paintIds: [], recipeId: null, note: 'All paints gone', isDone: false },
      { stage: 'Varnish', paintIds: [], recipeId: null, note: 'Old step with neither', isDone: false },
      { stage: 'Highlight', paintIds: [], recipeId: null, note: null, isDone: false },
      { stage: 'Detail', paintIds: null, recipeId: 5, note: null, isDone: false },
    ]);
  });

  it('hydrates localized paint names, keeps isDone, and opens legacy or gone-paint steps as paints with an empty list', () => {
    const project: Project = {
      id: 4,
      name: 'Titan',
      notes: 'Big model',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: null,
      photos: [],
      steps: [
        {
          stage: 'Primer',
          note: null,
          isDone: true,
          paints: [
            { paintId: 2, name: 'Black', nameEs: 'Negro', brand: 'Vallejo', brandCode: '70.950', hexCode: '#111111', inExistences: true },
            { paintId: 9, name: null, nameEs: null, brand: null, brandCode: null, hexCode: null, inExistences: false },
          ],
          recipeId: null,
          recipeName: null,
        },
        { stage: 'Layer', note: null, isDone: false, paints: [], recipeId: 8, recipeName: 'Gold NMM' },
        {
          stage: 'Detail',
          note: 'Gone paint',
          isDone: true,
          paints: [{ paintId: 55, name: null, nameEs: null, brand: null, brandCode: null, hexCode: null, inExistences: false }],
          recipeId: null,
          recipeName: null,
        },
        { stage: 'Varnish', note: 'Plain legacy step', isDone: false, paints: [], recipeId: null, recipeName: null },
      ],
    };

    const form = projectToForm(project, 'es');
    expect(form.steps[0]).toMatchObject({
      source: 'paints',
      paints: [{ paintId: 2, name: 'Negro', subtitle: 'Vallejo · 70.950', hexCode: '#111111' }],
      isDone: true,
    });
    expect(form.steps[1]).toMatchObject({ source: 'recipe', recipeId: 8, paints: [], isDone: false });
    expect(form.steps[2]).toMatchObject({ source: 'paints', paints: [], recipeId: null, note: 'Gone paint', isDone: true });
    expect(form.steps[3]).toMatchObject({ source: 'paints', paints: [], recipeId: null, note: 'Plain legacy step', isDone: false });
  });

  it('computes bounded progress percentages', () => {
    expect(projectProgress(0, 0)).toBe(0);
    expect(projectProgress(7, 3)).toBe(43);
    expect(projectProgress(5, 5)).toBe(100);
    expect(projectProgress(4, 9)).toBe(100);
  });

  it('parses up to 12 positive unique paint ids from ?paints= and ignores non-positive entries', () => {
    expect(parsePrefillProjectPaintIds(null)).toEqual([]);
    expect(parsePrefillProjectPaintIds('')).toEqual([]);
    expect(parsePrefillProjectPaintIds('abc,0,-5,1.5, 4 ,4,9')).toEqual([4, 9]);
    const fifteen = Array.from({ length: 15 }, (_, index) => index + 1).join(',');
    expect(parsePrefillProjectPaintIds(fifteen)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it('builds initial project steps with Basecoat first and Layer for the rest, leaving name empty', () => {
    const form = paintsToInitialProjectForm(
      [
        { id: 1, brandId: 1, brand: 'Vallejo', name: 'Red', nameEs: 'Rojo', brandCode: '70.926', hexCode: '#AA1111', isDiscontinued: false },
        { id: 2, brandId: 1, brand: 'Vallejo', name: 'Green', nameEs: 'Verde', brandCode: '70.970', hexCode: '#118833', isDiscontinued: false },
      ],
      'es',
    );
    expect(form.name).toBe('');
    expect(form.notes).toBe('');
    expect(form.steps.map((step) => [step.stage, step.paints[0].name])).toEqual([
      ['Basecoat', 'Rojo'],
      ['Layer', 'Verde'],
    ]);
  });
});

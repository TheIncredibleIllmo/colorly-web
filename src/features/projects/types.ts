import type { Schemas } from '@/lib/api-client';

export type ProjectSummary = Schemas['ProjectSummaryDto'];
export type PaginatedProjects = Schemas['PaginatedProjects'];
export type Project = Schemas['ProjectDto'];
export type ProjectStep = Schemas['ProjectStepDto'];
export type ProjectStepPaint = Schemas['ProjectStepPaintDto'];
export type ProjectStepInput = Schemas['ProjectStepInput'];
export type ProjectRequest = Schemas['CreateProjectCommand'];
export type ProjectPhoto = Schemas['ProjectPhotoDto'];
export type ProjectPhotoColor = Schemas['ProjectPhotoColorDto'];
export type ProjectPhotoColorInput = Schemas['ProjectPhotoColorInput'];
export type ProjectPhotoSize = 'sm' | 'lg';

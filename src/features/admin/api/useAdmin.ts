import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { ADMIN_PAGE_SIZE, IMPORT_LIST_PAGE_SIZE, IMPORT_POLL_MS } from '@/config/constants';
import { PAGE_SIZE } from '@/features/paints/constants';
import { type PaintFilters, toApiParams } from '@/features/paints/lib/paintFilters';
import type { PaintListPage } from '@/features/paints/types';
import { apiClient, type Schemas } from '@/lib/api-client';
import { prepareLogo } from '@/lib/prepare-image';

export type AdminUser = Schemas['UserDto'];
export type AdminBrand = Schemas['BrandAdminDto'];
export type CatalogImport = Schemas['CatalogImportDto'];
export type AdminAction = Schemas['AdminActionDto'];
export type PaginatedAdminActions = Schemas['PaginatedAdminActions'];
/** Response from GET /admin/users/count (not yet in the generated OpenAPI types). */
export type AdminUsersCount = { total: number };
/** Response from GET /admin/paints/imports/count (not yet in the generated OpenAPI types). */
export type AdminImportsCount = { total: number };

export type AdminUsersPage = { items: AdminUser[]; hasMore: boolean };

/** One person more than a page, to learn whether a next page exists: the page itself, and whether more follow it. */
export function toUsersPage(fetched: AdminUser[]): AdminUsersPage {
  return { items: fetched.slice(0, ADMIN_PAGE_SIZE), hasMore: fetched.length > ADMIN_PAGE_SIZE };
}

/** GET /admin/users: a page of people, filtered by a name or email. Asks for one extra to know if there is a next page. */
export function useAdminUsers(q: string, page: number) {
  return useQuery({
    queryKey: ['admin', 'users', q, page] as const,
    queryFn: async ({ signal }) =>
      (await apiClient.get<AdminUser[]>('/admin/users', { params: { q: q || undefined, skip: page * ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE + 1 }, signal })).data,
    select: toUsersPage,
    placeholderData: keepPreviousData,
  });
}

/** GET /admin/users/count: how many people match the search, so the Users list knows how many pages there are. */
export function useAdminUsersCount(q: string) {
  return useQuery({
    queryKey: ['admin', 'users', 'count', q] as const,
    queryFn: async ({ signal }) =>
      (await apiClient.get<AdminUsersCount>('/admin/users/count', { params: { q: q || undefined }, signal })).data,
    placeholderData: keepPreviousData,
  });
}

/** GET /paints: one page of paints for the Admin table, carrying the total so the pager knows how many pages exist. */
export function useAdminPaints(filters: PaintFilters, page: number) {
  return useQuery({
    queryKey: ['paints', 'admin', filters, page] as const,
    queryFn: async ({ signal }) =>
      (await apiClient.get<PaintListPage>('/paints', { params: toApiParams(filters, page * PAGE_SIZE), signal })).data,
    placeholderData: keepPreviousData,
  });
}

function useUserAction<TVariables>(call: (variables: TVariables) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: call, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }) });
}

/** PATCH /admin/users/{id}/role. */
export const useSetRole = () =>
  useUserAction(({ id, role }: { id: string; role: string }) => apiClient.patch(`/admin/users/${id}/role`, { role }));
/** DELETE /admin/users/{id}: suspends (reversible). */
export const useSuspendUser = () => useUserAction((id: string) => apiClient.delete(`/admin/users/${id}`));
/** POST /admin/users/{id}/restore. */
export const useRestoreUser = () => useUserAction((id: string) => apiClient.post(`/admin/users/${id}/restore`));

/** GET /admin/brands: every brand by name, the retired ones too (isActive false). */
export function useAdminBrands() {
  return useQuery({
    queryKey: ['admin', 'brands'] as const,
    queryFn: async ({ signal }) => (await apiClient.get<AdminBrand[]>('/admin/brands', { signal })).data,
  });
}

export interface BrandForm { name: string; slug: string; isActive: boolean; logo?: File | null }

/** POST or PUT /admin/brands, then PUT the logo when a file was chosen. */
export function useSaveBrand(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ name, slug, isActive, logo }: BrandForm) => {
      const body = { name: name.trim(), slug: slug.trim() || null };
      const brand = id === undefined
        ? (await apiClient.post<AdminBrand>('/admin/brands', body)).data
        : (await apiClient.put<AdminBrand>(`/admin/brands/${id}`, { ...body, isActive })).data;
      if (logo) {
        const form = new FormData();
        form.append('file', await prepareLogo(logo).catch(() => logo)); // a picture the browser cannot redraw goes as it is; the API answers
        await apiClient.put(`/admin/brands/${brand.id}/logo`, form);
      }
      return brand;
    },
    onSuccess: () => Promise.all([queryClient.invalidateQueries({ queryKey: ['admin', 'brands'] }), queryClient.invalidateQueries({ queryKey: ['explore'] })]),
  });
}

/** One page of imports (the newest first), and whether older ones exist after it. */
export type ImportListPage = { items: CatalogImport[]; hasMore: boolean };

/** Asking for one import more than a page tells whether there is an older page, with no empty one to open. */
export function toImportListPage(fetched: CatalogImport[]): ImportListPage {
  return { items: fetched.slice(0, IMPORT_LIST_PAGE_SIZE), hasMore: fetched.length > IMPORT_LIST_PAGE_SIZE };
}

/** GET /admin/paints/imports: one page of imports, newest first. Asks for one extra to know if an older page exists. */
export function useImportList(page: number) {
  return useQuery({
    queryKey: ['admin', 'imports', page] as const,
    queryFn: async ({ signal }) =>
      (await apiClient.get<CatalogImport[]>('/admin/paints/imports', {
        params: { take: IMPORT_LIST_PAGE_SIZE + 1, skip: page * IMPORT_LIST_PAGE_SIZE },
        signal,
      })).data,
    select: toImportListPage,
    placeholderData: keepPreviousData,
  });
}

/** GET /admin/paints/imports/count: how many imports exist in total, so the Import tab knows how many pages there are. */
export function useImportsCount() {
  return useQuery({
    queryKey: ['admin', 'imports', 'count'] as const,
    queryFn: async ({ signal }) =>
      (await apiClient.get<AdminImportsCount>('/admin/paints/imports/count', { signal })).data,
    placeholderData: keepPreviousData,
  });
}

/** POST /admin/paints/imports: queues a catalog CSV. */
export function useStartImport() {
  const queryClient = useQueryClient();
  return useMutation({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'imports'] }),
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return (await apiClient.post<Schemas['CatalogImportStarted']>('/admin/paints/imports', form)).data;
    },
  });
}

/** True while an import still has rows to report. */
export const importIsRunning = (status: string | undefined) => status === 'Processing' || status === 'Cancelling';

/** What an import (or its undo) changes on screen: the paint lists, and Explore's brands, categories and counts. */
export function invalidateCatalog(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([queryClient.invalidateQueries({ queryKey: ['paints'] }), queryClient.invalidateQueries({ queryKey: ['explore'] })]);
}

/**
 * GET /admin/paints/imports/{id}, polled every few seconds while it runs. The moment it stops running the catalog on
 * screen is refreshed, so the Paints tab and Explore show the new paints and brands with no reload.
 */
export function useCatalogImport(id: number) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['admin', 'import', id] as const,
    queryFn: async ({ signal }) => (await apiClient.get<CatalogImport>(`/admin/paints/imports/${id}`, { signal })).data,
    refetchInterval: (current) => (importIsRunning(current.state.data?.status) || !current.state.data ? IMPORT_POLL_MS : false),
  });

  const running = importIsRunning(query.data?.status);
  const wasRunning = useRef(false);
  useEffect(() => {
    if (wasRunning.current && !running && query.data) void invalidateCatalog(queryClient);
    wasRunning.current = running;
  }, [running, query.data, queryClient]);

  return query;
}

/** POST /admin/paints/imports/{id}/cancel: undoes everything the import did. */
export function useCancelImport(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => (await apiClient.post<Schemas['CatalogImportCancelled']>(`/admin/paints/imports/${id}/cancel`)).data,
    onSuccess: () => Promise.all([queryClient.invalidateQueries({ queryKey: ['admin', 'import', id] }), invalidateCatalog(queryClient)]),
  });
}

/** POST /admin/search/reindex: rebuilds the search index (the API allows it once every 5 minutes). */
export function useReindex() {
  return useMutation({
    mutationFn: async () => (await apiClient.post<Schemas['ReindexSearchResult']>('/admin/search/reindex')).data,
  });
}

export type PaintsDeleted = { deleted: number[]; notDeleted: number[] };

/**
 * Soft-deletes paints: DELETE /admin/paints/{id} for one, POST /admin/paints/delete for several. The paint lists follow.
 * A single paint that is already gone (404) counts as not deleted, like the bulk answer says.
 */
export function useDeletePaints() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: number[]): Promise<PaintsDeleted> => {
      if (ids.length === 1) {
        const [id] = ids;
        const response = await apiClient.delete(`/admin/paints/${id}`, { validateStatus: (status) => status === 204 || status === 404 });
        return response.status === 204 ? { deleted: [id], notDeleted: [] } : { deleted: [], notDeleted: [id] };
      }
      return (await apiClient.post<PaintsDeleted>('/admin/paints/delete', { ids })).data;
    },
    onSuccess: () => invalidateCatalog(queryClient),
  });
}

/** GET /admin/actions: the Admin audit log, newest first. */
export function useAdminActions(page: number) {
  return useQuery({
    queryKey: ['admin', 'actions', page] as const,
    queryFn: async ({ signal }) =>
      (await apiClient.get<PaginatedAdminActions>('/admin/actions', {
        params: { skip: page * ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE },
        signal,
      })).data,
    placeholderData: keepPreviousData,
  });
}

/** POST /paints, or PUT /paints/{id} when an id is given. The paint lists follow. */
export function useSavePaint(id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (request: Schemas['CreatePaintCommand'] & { isDiscontinued?: boolean }) => {
      if (id === undefined) return (await apiClient.post('/paints', request)).data;
      return (await apiClient.put(`/paints/${id}`, request)).data;
    },
    onSuccess: () => invalidateCatalog(queryClient),
  });
}

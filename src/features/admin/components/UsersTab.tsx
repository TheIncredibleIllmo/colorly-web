'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ADMIN_PAGE_SIZE, USER_ROLES } from '@/config/constants';
import { MAX_SEARCH_LENGTH } from '@/features/paints/constants';
import { LoadError } from '@/features/paints/components/LoadError';
import { type AdminUser, useAdminUsers, useAdminUsersCount, useRestoreUser, useSetRole, useSuspendUser } from '../api/useAdmin';
import { userStatus } from '../lib/importProgress';
import { pageCount, Pagination } from './Pagination';

const STATUS_VARIANT = { active: 'success', suspended: 'warning', erased: 'secondary' } as const;

/** Users: search, role assignment, suspend (after a confirmation) and restore. */
export function UsersTab() {
  const t = useTranslations('admin.users');
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [toSuspend, setToSuspend] = useState<AdminUser | null>(null);
  const users = useAdminUsers(q, page);
  const count = useAdminUsersCount(q);
  const totalPages = count.data !== undefined ? pageCount(count.data.total, ADMIN_PAGE_SIZE) : undefined;
  const setRole = useSetRole();
  const suspend = useSuspendUser();
  const restore = useRestoreUser();
  const failed = () => toast.error(t('actionError'));

  return (
    <div className="flex flex-col gap-3" data-testid="users-tab">
      <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); setPage(0); setQ(text.trim()); }}>
        <Input type="search" aria-label={t('search')} placeholder={t('search')} maxLength={MAX_SEARCH_LENGTH} value={text} onChange={(event) => setText(event.target.value)} data-testid="users-search" />
        <Button type="submit" variant="outline">{t('searchButton')}</Button>
      </form>

      {users.isError && <LoadError onRetry={() => { void users.refetch(); if (count.isError) void count.refetch(); }} />}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('user')}</TableHead>
            <TableHead>{t('role')}</TableHead>
            <TableHead>{t('status')}</TableHead>
            <TableHead className="text-right">{t('actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(users.data?.items ?? []).map((user) => {
            const status = userStatus(user);
            const isAdmin = user.role === 'Admin';
            return (
              <TableRow key={user.id} data-testid="user-row">
                <TableCell>
                  <span className="block font-medium">{user.username}</span>
                  <span className="block text-xs text-muted-foreground">{user.email}</span>
                </TableCell>
                <TableCell>
                  <select
                    aria-label={t('roleOf', { name: user.username })}
                    className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm dark:bg-input/30"
                    value={user.role ?? 'Painter'}
                    disabled={status !== 'active' || setRole.isPending}
                    onChange={(event) => setRole.mutate({ id: user.id, role: event.target.value }, { onSuccess: () => toast.success(t('roleChanged')), onError: failed })}
                    data-testid="role-select"
                  >
                    {USER_ROLES.map((role) => <option key={role} value={role}>{t(`roles.${role}`)}</option>)}
                  </select>
                </TableCell>
                <TableCell><Badge variant={STATUS_VARIANT[status]} data-testid="user-status">{t(`statuses.${status}`)}</Badge></TableCell>
                <TableCell className="text-right">
                  {status === 'active' && !isAdmin && (
                    <Button size="sm" variant="outline" onClick={() => setToSuspend(user)} data-testid="suspend-user">{t('suspend')}</Button>
                  )}
                  {status === 'suspended' && (
                    <Button size="sm" variant="outline" onClick={() => restore.mutate(user.id, { onError: failed })} data-testid="restore-user">{t('restore')}</Button>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {users.isSuccess && users.data.items.length === 0 && <p className="text-center text-sm text-muted-foreground" data-testid="users-empty">{t('empty')}</p>}

      <Pagination
        page={page + 1}
        totalPages={totalPages}
        hasNext={users.data?.hasMore}
        onPageChange={(next) => setPage(next - 1)}
      />

      <AlertDialog open={toSuspend !== null} onOpenChange={(open) => { if (!open) setToSuspend(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('suspendTitle', { name: toSuspend?.username ?? '' })}</AlertDialogTitle>
            <AlertDialogDescription>{t('suspendBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <Button
              variant="destructive"
              data-testid="confirm-suspend"
              onClick={() => { if (toSuspend) suspend.mutate(toSuspend.id, { onError: failed }); setToSuspend(null); }}
            >
              {t('suspend')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

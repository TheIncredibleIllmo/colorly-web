'use client';

import { ExternalLinkIcon, LoaderCircleIcon, UserIcon } from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { Suspense, useRef, useState } from 'react';
import { toast } from 'sonner';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ROUTES } from '@/config/routes';
import { useDeleteAccount, useMe, useUploadAvatar } from '../api/useAccount';
import { AVATAR_TYPES, DELETE_CONFIRMATION } from '../constants';
import { validateAvatar } from '../lib/validateAvatar';

/** Where Entra External ID's own profile page is (email, name, password). Not set: the link is not shown. */
const PROFILE_URL = process.env.NEXT_PUBLIC_ENTRA_PROFILE_URL;

/** Account settings (spec screen 7): photo, language, the link out to Entra, and erasing the account. */
export function AccountView() {
  const t = useTranslations('account');
  const session = useSession();
  const fileInput = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');
  const me = useMe();
  const upload = useUploadAvatar();
  const erase = useDeleteAccount();
  const name = me.data?.username ?? session.data?.user?.name ?? '';

  const choose = (file: File | undefined) => {
    if (!file) return;
    const problem = validateAvatar(file);
    if (problem) return setPhotoError(t(`photoErrors.${problem}`));
    setPhotoError(null);
    const preview = URL.createObjectURL(file);
    setPhoto(preview);
    upload.mutate(file, {
      onSuccess: (urls) => { setPhoto(urls.avatarUrlMedium ?? preview); URL.revokeObjectURL(preview); },
      onError: (error) => {
        setPhoto(null);
        URL.revokeObjectURL(preview);
        setPhotoError(t((error as { response?: { status?: number } }).response?.status === 429 ? 'photoErrors.tooMany' : 'photoErrors.failed'));
      },
    });
  };

  const confirmErase = () =>
    erase.mutate(undefined, {
      onSuccess: () => signOut({ redirectTo: ROUTES.explore }),
      onError: () => toast.error(t('deleteError')),
    });

  return (
    <section className="mx-auto flex max-w-md flex-col gap-6" data-testid="account-view">
      <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>

      <div className="flex items-center gap-4">
        <Avatar className={`size-16 ${upload.isPending ? 'opacity-60' : ''}`}>
          {(photo ?? me.data?.avatarUrlMedium) && <AvatarImage src={(photo ?? me.data?.avatarUrlMedium) as string} alt="" data-testid="avatar-image" />}
          <AvatarFallback>{name ? name.slice(0, 1).toUpperCase() : <UserIcon className="size-6" aria-hidden />}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col gap-1">
          <input ref={fileInput} type="file" accept={AVATAR_TYPES.join(',')} className="hidden" onChange={(event) => choose(event.target.files?.[0])} data-testid="photo-file" />
          <Button variant="ghost" className="self-start" disabled={upload.isPending} onClick={() => fileInput.current?.click()} data-testid="change-photo">
            {upload.isPending && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
            {t('changePhoto')}
          </Button>
          {photoError && <p className="text-sm text-destructive" role="alert" data-testid="photo-error">{photoError}</p>}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t pt-4">
        <span className="text-sm font-medium">{t('language')}</span>
        <Suspense>
          <LocaleSwitcher />
        </Suspense>
      </div>

      {PROFILE_URL && (
        <div className="flex flex-col gap-2 border-t pt-4">
          <span className="text-sm font-medium">{t('login')}</span>
          <Button variant="outline" className="self-start" nativeButton={false} render={<a href={PROFILE_URL} />} data-testid="manage-account">
            {t('manage')}
            <ExternalLinkIcon data-icon="inline-end" aria-hidden />
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-2 border-t pt-4">
        <Button variant="destructive" className="self-start" onClick={() => { setTyped(''); setConfirming(true); }} data-testid="delete-account">{t('delete')}</Button>
      </div>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('deleteTitle')}</DialogTitle>
            <DialogDescription>{t('deleteBody', { word: DELETE_CONFIRMATION })}</DialogDescription>
          </DialogHeader>
          <Input aria-label={t('typeToConfirm', { word: DELETE_CONFIRMATION })} placeholder={DELETE_CONFIRMATION} value={typed} onChange={(event) => setTyped(event.target.value)} data-testid="delete-confirmation" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>{t('cancel')}</Button>
            <Button variant="destructive" disabled={typed !== DELETE_CONFIRMATION || erase.isPending} onClick={confirmErase} data-testid="confirm-delete-account">
              {erase.isPending && <LoaderCircleIcon data-icon="inline-start" className="animate-spin" />}
              {t('deleteConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

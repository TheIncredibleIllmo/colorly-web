'use client';

import { LogOutIcon, SettingsIcon, ShieldIcon, UserIcon } from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ROUTES } from '@/config/routes';
import { useMe } from '@/features/account/api/useAccount';
import { clearOfflineLists } from '@/features/offline/lib/offlineLists';
import { ReplayTourMenuItem } from '@/features/onboarding/components/ReplayTourMenuItem';
import { Link } from '@/i18n/navigation';
import { mediaUrl } from '@/lib/media-url';

/** "Sign in" for a visitor; the avatar menu (Admin for the Admin role, Sign out) for a signed-in person. */
export function AccountMenu() {
  const t = useTranslations('nav');
  const { data: session, status } = useSession();
  const me = useMe({ enabled: !!session?.user });

  if (status === 'loading') return <div className="size-8" aria-hidden />;
  if (!session?.user)
    return (
      <Button variant="outline" size="sm" nativeButton={false} render={<Link href={ROUTES.login} />} data-testid="sign-in-button">
        {t('signIn')}
      </Button>
    );

  const name = session.user.name ?? session.user.email ?? '';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t('account')} data-testid="account-menu" />}>
        <Avatar className="size-7">
          <AvatarImage src={mediaUrl(me.data?.avatarUrlSmall)} alt="" data-testid="header-avatar-image" />
          <AvatarFallback>{name.slice(0, 1).toUpperCase() || <UserIcon className="size-4" />}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{name}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {session.isAdmin && (
          <DropdownMenuItem render={<Link href={ROUTES.admin} />} data-testid="menu-admin">
            <ShieldIcon className="size-4" aria-hidden />
            {t('admin')}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem render={<Link href={ROUTES.account} />} data-testid="menu-account">
          <SettingsIcon className="size-4" aria-hidden />
          {t('accountSettings')}
        </DropdownMenuItem>
        <ReplayTourMenuItem />
        <DropdownMenuItem
          onClick={() => {
            clearOfflineLists();
            signOut({ redirectTo: ROUTES.explore });
          }}
          data-testid="sign-out"
        >
          <LogOutIcon className="size-4" aria-hidden />
          {t('signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

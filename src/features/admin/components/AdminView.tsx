'use client';

import { useTranslations } from 'next-intl';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BrandsTab } from './BrandsTab';
import { ImportTab } from './ImportTab';
import { UsersTab } from './UsersTab';

/** The Admin dashboard (spec screen 8). Paints is added in a later change; Users, Brands and Import are here. */
export function AdminView() {
  const t = useTranslations('admin');
  return (
    <section className="flex flex-col gap-4" data-testid="admin-view">
      <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>
      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users" data-testid="tab-users">{t('tabs.users')}</TabsTrigger>
          <TabsTrigger value="brands" data-testid="tab-brands">{t('tabs.brands')}</TabsTrigger>
          <TabsTrigger value="import" data-testid="tab-import">{t('tabs.import')}</TabsTrigger>
        </TabsList>
        <TabsContent value="users"><UsersTab /></TabsContent>
        <TabsContent value="brands"><BrandsTab /></TabsContent>
        <TabsContent value="import"><ImportTab /></TabsContent>
      </Tabs>
    </section>
  );
}

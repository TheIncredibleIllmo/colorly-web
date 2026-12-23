'use client';

import { useTranslations } from 'next-intl';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ActivityTab } from './ActivityTab';
import { BrandsTab } from './BrandsTab';
import { ImportTab } from './ImportTab';
import { PaintsTab } from './PaintsTab';
import { UsersTab } from './UsersTab';

/** The Admin dashboard (spec screen 8). Paints, Users, Brands and Import. */
export function AdminView() {
  const t = useTranslations('admin');
  return (
    <section className="flex flex-col gap-4" data-testid="admin-view">
      <h1 className="font-heading text-lg font-semibold">{t('title')}</h1>
      <Tabs defaultValue="paints">
        <TabsList>
          <TabsTrigger value="paints" data-testid="tab-paints">{t('tabs.paints')}</TabsTrigger>
          <TabsTrigger value="users" data-testid="tab-users">{t('tabs.users')}</TabsTrigger>
          <TabsTrigger value="brands" data-testid="tab-brands">{t('tabs.brands')}</TabsTrigger>
          <TabsTrigger value="import" data-testid="tab-import">{t('tabs.import')}</TabsTrigger>
          <TabsTrigger value="activity" data-testid="tab-activity">{t('tabs.activity')}</TabsTrigger>
        </TabsList>
        <TabsContent value="paints"><PaintsTab /></TabsContent>
        <TabsContent value="users"><UsersTab /></TabsContent>
        <TabsContent value="brands"><BrandsTab /></TabsContent>
        <TabsContent value="import"><ImportTab /></TabsContent>
        <TabsContent value="activity"><ActivityTab /></TabsContent>
      </Tabs>
    </section>
  );
}

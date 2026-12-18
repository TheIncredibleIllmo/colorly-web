import { render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement } from 'react';
import en from '../../messages/en.json';
import es from '../../messages/es.json';

const messages = { en, es };

/** Renders with the app's real messages, English unless a test asks for Spanish. */
export function renderWithIntl(ui: ReactElement, locale: 'en' | 'es' = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {ui}
    </NextIntlClientProvider>,
  );
}

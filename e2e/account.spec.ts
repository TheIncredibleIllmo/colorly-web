import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const byId = (page: Page, id: string) => page.locator(`[data-testid="${id}"]:visible`);

// A valid 1x1 PNG: the wrong size for the API, so the browser-side checks are what these tests cover.
const png = () => Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test.describe('Account', () => {
  test('a visitor is sent to sign in; the menu leads to Account', async ({ page, signInAs }) => {
    await page.goto('/en/account');
    await expect(page).toHaveURL(/\/en\/login/);
    await signInAs();
    await page.goto('/en/explore');
    await page.getByTestId('account-menu').click();
    await page.getByTestId('menu-account').click();
    await expect(byId(page, 'account-view')).toBeVisible();
  });

  test('a photo of the wrong type or size is refused before it is sent', async ({ page, signInAs }) => {
    await signInAs();
    await page.goto('/en/account');
    await page.waitForLoadState('networkidle'); // hydrated: the file input's handler is attached
    await page.getByTestId('photo-file').setInputFiles({ name: 'a.gif', mimeType: 'image/gif', buffer: png() });
    await expect(page.getByTestId('photo-error')).toContainText('JPEG, PNG or WebP');
    await page.getByTestId('photo-file').setInputFiles({ name: 'tiny.png', mimeType: 'image/png', buffer: png() });
    await expect(page.getByTestId('photo-error')).toContainText('between 1 KB and 5 MB');
  });

  test('deleting the account needs the word DELETE, then signs the person out', async ({ page, signInAs }) => {
    await signInAs();
    await page.goto('/en/account');
    await page.waitForLoadState('networkidle');
    await byId(page, 'delete-account').click();
    const confirm = page.getByTestId('confirm-delete-account');
    await expect(confirm).toBeDisabled();
    await page.getByTestId('delete-confirmation').fill('delete');
    await expect(confirm).toBeDisabled();
    await page.getByTestId('delete-confirmation').fill('DELETE');
    await confirm.click();
    await expect(page).toHaveURL(/\/en\/explore/, { timeout: 15_000 });
    await expect(page.getByTestId('sign-in-button')).toBeVisible();
  });
});

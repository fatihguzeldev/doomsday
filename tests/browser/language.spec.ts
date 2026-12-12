import { expect, test, type Page } from '@playwright/test';

async function prefer(page: Page, ...languages: string[]) {
  await page.addInitScript((values) => {
    Object.defineProperties(navigator, {
      language: { value: values[0] },
      languages: { value: values },
    });
  }, languages);
}

async function choose(page: Page, code: string) {
  await page.locator('.languages summary').click();
  await page.locator(`.languages a[hreflang="${code}"]`).click();
  await expect(page.locator('html')).toHaveAttribute('lang', code);
}

test('the first supported preference keeps the story, query and paragraph', async ({ page }) => {
  await prefer(page, 'zz-ZZ', 'tr-TR', 'en-US');
  await page.goto('/events/iron-man/?from=share#p-2');
  await expect(page).toHaveURL('/tr/events/iron-man/?from=share#p-2');
  await expect(page.locator('article')).toHaveAttribute('lang', 'tr');
});

test('explicit links and saved choices override the browser', async ({ page }) => {
  await prefer(page, 'en-GB', 'tr-TR');
  await page.goto('/');
  await expect(page.locator('html.js')).toHaveAttribute('lang', 'en');
  await page.goto('/tr/');
  await expect(page.locator('html.js')).toHaveAttribute('lang', 'tr');
  await choose(page, 'en');
  await choose(page, 'tr');
  await page.goto('/');
  await expect(page).toHaveURL('/tr/');
});

test.describe('Turkish browser', () => {
  test.use({ locale: 'tr-TR' });

  test('automatic selection does not trap Back', async ({ page }) => {
    await page.goto('/tr/events/iron-man/');
    await page.goto('/');
    await expect(page).toHaveURL('/tr/');
    await page.goBack();
    await expect(page).toHaveURL('/tr/events/iron-man/');
  });

  test('choosing English persists on a Turkish browser', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL('/tr/');
    await choose(page, 'en');
    await page.reload();
    await expect(page.locator('html.js')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveURL('/');
  });
});

test('English fallback and manual switching work without storage', async ({ page }) => {
  await prefer(page, 'zz-ZZ');
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage disabled', 'SecurityError');
      },
    });
  });
  await page.goto('/');
  await expect(page.locator('html.js')).toHaveAttribute('lang', 'en');
  await choose(page, 'tr');
  await choose(page, 'en');
});

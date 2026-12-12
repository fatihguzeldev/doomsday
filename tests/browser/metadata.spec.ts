import { expect, test, type Page } from '@playwright/test';

async function checkPage(page: Page, path: string, type: string, lang: string) {
  const url = 'https://doomsday.fatihguzel.dev' + path;
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', url);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    await page.title(),
  );
  const scripts = page.locator('head script[type="application/ld+json"]');
  await expect(scripts).toHaveCount(1);
  const data = JSON.parse((await scripts.textContent())!)['@graph'][1];
  expect(data.url).toBe(url);
  expect(data.mainEntity['@type']).toBe(type);
  expect(data.inLanguage).toBe(lang);
}

test('a timeline, its namesake movie and a translation each have their own metadata', async ({
  page,
}) => {
  await page.goto('/universes/x-men/');
  await checkPage(page, '/universes/x-men/', 'ItemList', 'en');
  const timeline = await page.title();
  await page.locator('#event-x-men a').click();
  await checkPage(page, '/events/x-men/', 'Article', 'en');
  expect(await page.title()).not.toBe(timeline);
  await page.locator('.languages summary').click();
  await page.locator('.languages a[hreflang=tr]').click();
  await checkPage(page, '/tr/events/x-men/', 'Article', 'tr');
  await page.goBack();
  await checkPage(page, '/events/x-men/', 'Article', 'en');
});

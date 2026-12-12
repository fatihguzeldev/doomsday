import { expect, test } from '@playwright/test';

test('follow the earlier scene and return to the same subject and reading position', async ({
  page,
}) => {
  await page.goto('/events/endgame/');
  const section = page.locator('#connections');
  await section.evaluate(async (el) => {
    await document.fonts.ready;
    el.scrollIntoView({ block: 'center' });
  });
  const selected = page.getByRole('tab', { selected: true });
  const panel = page.getByRole('tabpanel');
  await expect(selected).toHaveText('The dance');
  const y = await page.evaluate(() => scrollY);
  const height = await section.evaluate((el) => el.clientHeight);
  await selected.press('ArrowLeft');
  await expect(selected).toHaveText('The arc reactor');
  await expect(selected).toBeFocused();
  await expect(panel).toHaveCount(1);
  expect(await section.evaluate((el) => el.clientHeight)).toBe(height);
  await panel
    .locator('img')
    .evaluateAll((images) => Promise.all(images.map((img) => (img as HTMLImageElement).decode())));

  const link = panel.getByRole('link');
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAccessibleName('Iron Man');
  await link.click();
  await expect(page).toHaveURL('/events/iron-man/#p-4');
  await expect(page.locator('#p-4')).toBeFocused();
  await expect(page.locator('#p-4')).toBeInViewport();
  await page.goBack();
  await expect(link).toBeFocused();
  await expect(selected).toHaveText('The arc reactor');
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await selected.press('Home');
  await expect(selected).toHaveText('The dance');
  await page.goForward();
  await expect(page.locator('#p-4')).toBeFocused();
  await page.goBack();
  await expect(selected).toHaveText('The dance');
  await expect(selected).toBeFocused();
  await page.getByRole('tab', { name: 'Five hours' }).click();
  await page.locator('.languages summary').click();
  await page.locator('.languages a[hreflang="tr"]').click();
  await expect(selected).toHaveText('Beş saat');
  await expect(panel).toBeInViewport();
  await expect(panel.getByRole('link')).toHaveAttribute('href', '/tr/events/ant-man-wasp/#p-5');
});

test('all connected moments are readable without scripts', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  try {
    await page.goto('/tr/events/loki-1/');
    await expect(page.getByRole('tablist')).toHaveCount(0);
    const moments = page.locator('#connections a:visible');
    await expect(moments).toHaveCount(2);
    await expect(page.locator('#connections h3:visible')).toHaveCount(2);
    await expect(page.locator('#connections img:visible')).toHaveCount(4);
    await moments.first().click();
    await expect(page).toHaveURL('/tr/events/endgame/#p-3');
  } finally {
    await page.close();
  }
});

test('a single connection has a question and no link to the current story', async ({ page }) => {
  await page.goto('/tr/events/wandavision/');
  const section = page.locator('#connections');
  await expect(section.getByRole('tablist')).toHaveCount(0);
  await expect(section.getByRole('heading', { level: 3 })).toHaveText(
    'Westview’de neden iki Vision var?',
  );
  await expect(section.getByRole('link')).toHaveAttribute('href', '/tr/events/infinity-war/#p-5');
});

test('a detail only in a secondary connection opens the right tab, even on reload', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('[data-search]').click();
  await page.locator('#search input').fill('inscription');
  const hit = page.locator('#match-endgame');
  await expect(hit).toHaveAttribute('href', '/events/endgame/#pair-iron-man');
  await hit.click();
  await expect(page.getByRole('tab', { selected: true })).toHaveText('The arc reactor');
  await expect(page.getByRole('tabpanel')).toBeInViewport();
  await page.reload();
  await expect(page.getByRole('tab', { selected: true })).toHaveText('The arc reactor');
  await expect(page.getByRole('tabpanel')).toBeInViewport();
  await expect(page.getByRole('tablist')).toBeInViewport();
  await page.getByRole('tab', { name: 'Five hours' }).click();
  await expect(page).toHaveURL('/events/endgame/#pair-ant-man-wasp');
});

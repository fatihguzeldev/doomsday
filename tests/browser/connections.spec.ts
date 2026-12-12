import { expect, test } from '@playwright/test';

test('follow both moments and return to the same subject and reading position', async ({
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

  for (const [side, id, paragraph] of [
    ['then', 'iron-man', 'p-2'],
    ['now', 'endgame', 'p-8'],
  ]) {
    const link = page.locator(`#${side}-iron-man`);
    await link.click();
    await expect(page).toHaveURL(`/events/${id}/#${paragraph}`);
    await expect(page.locator('#' + paragraph)).toBeFocused();
    await expect(page.locator('#' + paragraph)).toBeInViewport();
    await page.goBack();
    await expect(link).toBeFocused();
    await expect(selected).toHaveText('The arc reactor');
    expect(await page.evaluate(() => scrollY)).toBe(y);
  }
  await selected.press('Home');
  await expect(selected).toHaveText('The dance');
  await page.getByRole('tab', { name: 'Five hours' }).click();
  await page.locator('.languages summary').click();
  await page.locator('.languages a[hreflang="tr"]').click();
  await expect(selected).toHaveText('Beş saat');
  await expect(panel).toBeInViewport();
  await expect(panel.locator('a').first()).toHaveAttribute('href', '/tr/events/infinity-war/#p-6');
});

test('all connected moments are readable without scripts', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  try {
    await page.goto('/tr/events/loki-1/');
    await expect(page.getByRole('tablist')).toHaveCount(0);
    const moments = page.locator('#connections a:visible');
    await expect(moments).toHaveCount(4);
    await moments.first().click();
    await expect(page).toHaveURL('/tr/events/endgame/#p-3');
  } finally {
    await page.close();
  }
});

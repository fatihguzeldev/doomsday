import { expect, test } from '@playwright/test';

test.use({ timezoneId: 'Europe/Istanbul', locale: 'en-US' });

test('one countdown follows the reader between the cover and a story', async ({
  page,
  isMobile,
}) => {
  await page.clock.setFixedTime('2026-12-12T17:47:18+03:00');
  await page.goto('/');
  const timer = page.getByRole('timer');
  const home = page.locator(isMobile ? '.intro .countdown' : '.mast .countdown');
  const digits = ['05', '06', '12', '42'];
  await expect(timer).toHaveCount(1);
  await expect(home).toBeVisible();
  await expect(home.locator('span')).toHaveText(digits);
  await page.locator('.languages summary').click();
  await page.locator('.languages a[hreflang=tr]').click();
  await expect(timer).toHaveAttribute('title', /18 Aralık 2026/);
  await expect(timer.locator('span')).toHaveText(digits);

  await page.locator('.begin').click();
  await expect(page.locator('article')).toBeVisible();
  if (isMobile) await expect(timer).toBeHidden();
  else await expect(timer.locator('span')).toHaveText(['05', '06', '12']);

  await page.goBack();
  await expect(home).toBeVisible();
  await expect(timer.locator('span')).toHaveText(digits);
});

test('the release message appears at local midnight and follows the language', async ({ page }) => {
  await page.clock.install({ time: '2026-12-17T23:58:00+03:00' });
  await page.goto('/');
  await page.clock.pauseAt('2026-12-17T23:59:59+03:00');
  const countdown = page.locator('.countdown:visible');
  await expect(countdown.locator('span')).toHaveText(['00', '00', '00', '01']);
  await page.clock.runFor(1000);
  await expect(countdown).toHaveText('In theaters now');

  await page.clock.resume();
  await page.locator('.languages summary').click();
  await page.locator('.languages a[hreflang=tr]').click();
  await expect(countdown).toHaveText('Şimdi sinemalarda');
});

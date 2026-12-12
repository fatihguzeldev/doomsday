import { expect, test as base, type Page } from '@playwright/test';

const autoplay = base.extend({
  launchOptions: [{ args: ['--autoplay-policy=no-user-gesture-required'] }, { scope: 'worker' }],
});
const test = base.extend({
  launchOptions: [
    { args: ['--autoplay-policy=document-user-activation-required'] },
    { scope: 'worker' },
  ],
});

async function expectPlaying(page: Page) {
  const control = page.locator('[data-music]');
  await expect(control).toHaveAttribute('aria-pressed', 'true');
  await expect(control).not.toHaveAttribute('data-blocked');
  const time = () => page.locator('#score').evaluate((el: HTMLAudioElement) => el.currentTime);
  const before = await time();
  await expect.poll(time).toBeGreaterThan(before);
}

async function expectPaused(page: Page) {
  const control = page.locator('[data-music]');
  await expect(control).toHaveAttribute('aria-pressed', 'false');
  await expect(control).not.toHaveAttribute('data-blocked');
  await expect(page.locator('#score')).toHaveJSProperty('paused', true);
}

autoplay('music starts by default and an explicit pause survives reload', async ({ page }) => {
  await page.goto('/');
  await expectPlaying(page);
  await page.locator('[data-music]').click();
  await expectPaused(page);
  await page.reload();
  await expectPaused(page);
  await page.locator('.begin').click();
  await expect(page.locator('article')).toBeVisible();
  await expectPaused(page);
});

test.describe('when autoplay needs a gesture', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    const control = page.locator('[data-music]');
    await expect(control).toHaveAttribute('data-blocked');
    await expect(control).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#score')).toHaveJSProperty('paused', true);
  });

  test('starting a story unlocks the score and keeps it playing', async ({ page, hasTouch }) => {
    const start = page.locator('.begin');
    if (hasTouch) await start.tap();
    else await start.click();
    await expect(page.locator('article')).toBeVisible();
    await expectPlaying(page);
    await page.goBack();
    await expect(start).toBeVisible();
    await expectPlaying(page);
  });

  test('a keyboard gesture can unlock the score', async ({ page }) => {
    await page.keyboard.press('ArrowDown');
    await expectPlaying(page);
  });

  test('a tap or Enter on the music button toggles playback only once', async ({
    page,
    hasTouch,
  }) => {
    const control = page.locator('[data-music]');
    const activate = () => (hasTouch ? control.tap() : control.press('Enter'));
    await activate();
    await expectPlaying(page);
    await activate();
    await expectPaused(page);
  });
});

import { expect, test, type Page } from '@playwright/test';

const offset = (page: Page) => page.evaluate(() => scrollY);

test('turn the page and return to the same timeline row in one paint', async ({ page }) => {
  await page.goto('/tr/');
  const row = page.locator('#event-iron-man a');
  await row.evaluate(async (el) => {
    await document.fonts.ready;
    el.scrollIntoView({ block: 'center' });
  });
  const before = await offset(page);
  const player = await page.locator('#score').elementHandle();
  await row.click();
  await expect(page.locator('article')).toHaveAttribute('data-event', 'iron-man');
  for (const [link, id] of [
    ['.next', 'iron-man-2'],
    ['.prev', 'iron-man'],
  ]) {
    await page.locator(link).click();
    await expect(page.locator('article')).toHaveAttribute('data-event', id);
    expect(await offset(page)).toBe(0);
    expect(
      await page.locator('.still img').evaluate((el) => (el as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);
  }
  // Read the first layout after the swap. Waiting for scrolling to settle hides regressions.
  const first = page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const observer = new MutationObserver(() => {
          if (document.getElementById('timeline')) {
            observer.disconnect();
            resolve(scrollY);
          }
        });
        observer.observe(document.body, { childList: true });
      }),
  );
  await page.locator('.byline a').first().click();
  expect(await first).toBe(before);
  await expect(page).toHaveURL('/tr/');
  await expect(row).toBeFocused();
  expect(await player!.evaluate((el) => el.isConnected)).toBe(true);
});

test('restore the filtered timeline and independent history positions', async ({ page }) => {
  await page.goto('/universes/x-men/');
  const row = page.locator('#event-x2 a');
  await row.evaluate(async (el) => {
    await document.fonts.ready;
    el.scrollIntoView({ block: 'center' });
  });
  const before = await offset(page);
  await row.click();
  await expect(page.locator('article')).toHaveAttribute('data-event', 'x2');
  await page.locator('#p-2').evaluate((el) => el.scrollIntoView());
  const paragraph = await offset(page);
  await page.goBack();
  await expect(row).toBeFocused();
  expect(await offset(page)).toBe(before);
  await page.goForward();
  await expect(page.locator('article')).toHaveAttribute('data-event', 'x2');
  expect(await offset(page)).toBe(paragraph);
  await page.locator('.byline a').last().click();
  await expect(row).toBeFocused();
  expect(await offset(page)).toBe(before);
});

test('a delayed cover never replaces a newer page', async ({ page }) => {
  await page.goto('/events/iron-man/');
  let release!: () => void;
  const blocked = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/iron-man-2/cover.webp', async (route) => {
    await blocked;
    await route.continue();
  });
  const request = page.waitForRequest('**/iron-man-2/cover.webp');
  await page.locator('.next').click();
  await request;
  expect(await page.locator('article').getAttribute('data-event')).toBe('iron-man');
  await page.locator('.prev').click();
  release();
  await expect(page.locator('article')).toHaveAttribute('data-event', 'captain-marvel');
  await expect(page).toHaveURL('/events/captain-marvel/');
});

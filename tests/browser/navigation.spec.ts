import { expect, test, type Page } from '@playwright/test';

const offset = (page: Page) => page.evaluate(() => scrollY);

test('a missing reader cover falls back to the same story’s thumbnail', async ({ page }) => {
  await page.route('**/iron-man/cover*.webp', (route) => route.abort());
  await page.goto('/events/iron-man/');
  const cover = page.locator('.still img');
  await expect(cover).toHaveAttribute('src', '/events/iron-man/thumb.webp');
  await cover.evaluate((img) => (img as HTMLImageElement).decode());
  await expect(cover).not.toHaveAttribute('srcset');
});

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
  await page.route('**/iron-man-2/cover*.webp', async (route) => {
    await blocked;
    await route.continue();
  });
  const request = page.waitForRequest('**/iron-man-2/cover*.webp');
  await page.locator('.next').click();
  const image = await request;
  expect(await page.locator('article').getAttribute('data-event')).toBe('iron-man');
  await page.locator('.prev').click();
  await expect(page.locator('article')).toHaveAttribute('data-event', 'captain-marvel');
  release();
  await (await image.response())?.finished();
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await expect(page).toHaveURL('/events/captain-marvel/');
  await expect(page.locator('article')).toHaveAttribute('data-event', 'captain-marvel');
});

test('a click while Back is loading preserves the pending history entry', async ({ page }) => {
  await page.goto('/tr/');
  const row = page.locator('#event-iron-man a');
  await row.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const before = await offset(page);
  await row.click();
  await expect(page.locator('article')).toHaveAttribute('data-event', 'iron-man');
  let release!: () => void;
  const blocked = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    '**/tr/',
    async (route) => {
      await blocked;
      await route.continue();
    },
    { times: 1 },
  );
  const request = page.waitForRequest('**/tr/');
  await page.goBack();
  await request;
  await page.locator('.next').click();
  release();
  await expect(page.locator('article')).toHaveAttribute('data-event', 'iron-man-2');
  await page.goBack();
  await expect(row).toBeFocused();
  expect(await offset(page)).toBe(before);
});

test('language changes keep the paragraph and Back reopens the search', async ({ page }) => {
  await page.goto('/events/iron-man/');
  const paragraph = page.locator('#p-2');
  await paragraph.evaluate(async (el) => {
    await document.fonts.ready;
    el.scrollIntoView();
  });
  const top = await paragraph.evaluate((el) => el.getBoundingClientRect().top);
  await page.locator('.languages summary').click();
  await page.locator('.languages a[hreflang=tr]').click();
  await expect(page.locator('article')).toHaveAttribute('lang', 'tr');
  expect(
    Math.abs((await paragraph.evaluate((el) => el.getBoundingClientRect().top)) - top),
  ).toBeLessThan(1);
  await page.locator('[data-search]').click();
  const query = page.locator('#search input');
  await query.fill('WandaVision');
  await page.locator('#match-wandavision').click();
  await expect(page.locator('article')).toHaveAttribute('data-event', 'wandavision');
  await page.goBack();
  await expect(query).toBeFocused();
  await expect(query).toHaveValue('WandaVision');
  await expect(page.locator('#match-wandavision')).toBeVisible();
});

test('switching languages keeps the cover offset and end of the timeline', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 400 });
  await page.goto('/');
  await page.evaluate(() => scrollTo(0, 180));
  await page.locator('.languages summary').click();
  await page.locator('a[hreflang=tr]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  expect(await offset(page)).toBe(180);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.locator('.languages summary').click();
  await page.locator('a[hreflang=en]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(
    await page.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY),
  ).toBeLessThan(2);
});

test('selecting the current search result leaves no dialog on Forward', async ({ page }) => {
  await page.goto('/');
  await page.locator('#event-iron-man a').click();
  await expect(page.locator('article')).toHaveAttribute('data-event', 'iron-man');
  await page.locator('[data-search]').click();
  await page.locator('#search input').fill('iron man');
  await page.locator('#match-iron-man').click();
  await page.goBack();
  await expect(page.locator('#timeline')).toBeAttached();
  await page.goForward();
  await expect(page.locator('article')).toHaveAttribute('data-event', 'iron-man');
  await expect(page.locator('#search')).toBeHidden();
});

test('returning to an open guide and glossary preserves the reader’s place', async ({ page }) => {
  await page.goto('/universes/x-men/');
  const guide = page.locator('.reading-guide');
  await guide.locator('summary').click();
  const before = await offset(page);
  await guide.locator('a').first().click();
  await expect(page.locator('article')).toBeVisible();
  const glossary = page.locator('.glossary');
  await glossary.locator('summary').click();
  await expect(glossary.locator('dl')).toBeVisible();
  const story = await offset(page);
  await page.goBack();
  await expect(guide.locator('p')).toBeVisible();
  expect(await offset(page)).toBe(before);
  await page.goForward();
  await expect(glossary.locator('dl')).toBeVisible();
  expect(await offset(page)).toBe(story);
});

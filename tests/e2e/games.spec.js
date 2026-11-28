import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('mother-files-v1')) localStorage.setItem('mother-files-v1', JSON.stringify({ introSeen: true }));
  });
});

test('Playbook resolution, ten-round episode quiz, and keyboard reaction game', async ({ page }) => {
  await page.route('https://api.tvmaze.com/shows/171/episodes', (route) => route.fulfill({
    json: Array.from({ length: 10 }, (_, index) => ({
      id: index + 1, season: 1, number: index + 1, name: `Episode ${index + 1}`, airdate: '2005-09-19',
      summary: '<p>A night in the archive.</p>',
    })),
  }));
  await page.goto('/games');
  await expect(page.getByRole('link', { name: 'play The Fifth Alibi' })).toHaveAttribute('href', '/story');
  await page.getByRole('link', { name: /The Playbook/ }).click();
  for (let index = 0; index < 5; index++) {
    await page.locator('.choice').first().click();
    await page.getByRole('button', { name: index === 4 ? 'Read your ending' : 'Continue' }).click();
  }
  await expect(page.getByRole('heading', { name: 'The regular' })).toBeFocused();
  await page.getByRole('button', { name: 'Replay the Playbook' }).click();
  await expect(page.getByText('Decision 1 / 5')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'An introduction' })).toBeFocused();
  await page.goto('/games?game=episode');
  await page.getByLabel('Season').selectOption('1');
  for (let i = 1; i <= 10; i++) {
    await expect(page.locator('.choice')).toHaveCount(4);
    await page.locator('.choice').first().click();
    await page.getByRole('button', { name: i === 10 ? 'See results' : 'Next round' }).click();
  }
  await expect(page.getByRole('heading', { name: /\/ 10 correct/ })).toBeFocused();
  await page.goto('/games?game=reaction');
  await page.getByLabel('Difficulty').selectOption('Casual');
  await page.getByRole('button', { name: 'Start meter' }).press('Space');
  await expect(page.getByRole('button', { name: 'Catch signal' })).toBeVisible();
  await page.getByRole('button', { name: 'Catch signal' }).press('Space');
  await expect(page.getByText('1 / 5 attempts')).toBeVisible();
});

test('identity game always includes the hidden alias', async ({ page }) => {
  await page.route('https://himym-api.vercel.app/api/characters', (route) => route.fulfill({ json: [
    { name: 'Barney Stinson', nickNames: ['Swarley', 'Lorenzo von Matterhorn', 'The Barnacle'] },
    { name: 'Ted Mosby', nickNames: ['The Architect', 'T-Mos'] },
    { name: 'Robin Scherbatsky', nickNames: ['Robin Sparkles'] },
    { name: 'Lily Aldrin', nickNames: ['Lilypad'] },
  ] }));
  await page.goto('/games?game=identity');
  for (let i = 0; i < 6; i++) {
    await page.locator('.choice').first().click();
    await page.getByRole('button', { name: 'Next round' }).click();
  }
  await expect(page.getByRole('heading', { name: /Swarley/ })).toBeVisible();
  await page.getByRole('button', { name: 'Barney Stinson', exact: true }).click();
  await expect(page.getByText('Correct. Swarley was the name on Barney’s coffee cup.', { exact: true })).toBeVisible();
  await expect(page.getByText(/Memory recovered.*Swarley/i)).toBeVisible();
});

test('Slap Bet difficulty stays editable during and between attempts', async ({ page }) => {
  await page.goto('/games?game=reaction');
  const game = page.locator('.reaction');
  const difficulty = game.getByLabel('Difficulty');
  await game.getByRole('button', { name: 'Start meter' }).click();
  await difficulty.selectOption('Legendary');
  await expect(game.locator('.target')).toHaveAttribute('style', /width: 11%/);
  await game.getByRole('button', { name: 'Catch signal' }).click();
  await expect(game.getByText('1 / 5 attempts')).toBeVisible();
  const points = game.getByText(/points$/);
  const earned = await points.textContent();
  await difficulty.selectOption('Casual');
  await expect(points).toHaveText(earned);
  await expect(game.getByText('1 / 5 attempts')).toBeVisible();
  await game.getByRole('button', { name: 'Start next attempt' }).click();
  await game.getByRole('button', { name: 'Catch signal' }).click();
  await expect(game.getByText('2 / 5 attempts')).toBeVisible();
  for (let attempt = 3; attempt <= 5; attempt++) {
    await game.getByRole('button', { name: 'Start next attempt' }).click();
    await game.getByRole('button', { name: 'Catch signal' }).click();
  }
  await expect(game.getByText(/Round complete/)).toBeVisible();
  await game.getByRole('button', { name: 'Retry' }).click();
  await expect(game.getByText('0 / 5 attempts')).toBeVisible();
  await expect(game.getByText('0 points')).toBeVisible();
});

test('live quote integration uses the Character API for the archive and detective game', async ({ page }) => {
  // Invented fixture lines represent network shapes only. Production uses live GET requests.
  const characters = ['Ted Mosby', 'Barney Stinson', 'Marshall Eriksen', 'Lily Aldrin', 'Robin Scherbatsky'];
  let samples = 0;
  const retiredRequests = [];
  await page.route('https://api.tvmaze.com/shows/171/cast', (route) => route.fulfill({
    json: characters.map((name, index) => ({
      character: { id: index + 1, name },
      person: { id: index + 1, name: `Test performer ${index + 1}` },
    })),
  }));
  await page.route('https://himym-api-ten.vercel.app/**', (route) => {
    retiredRequests.push(route.request().url());
    return route.abort();
  });
  await page.route('https://himym-api.vercel.app/api/quotes', (route) => {
    const index = samples++;
    return route.fulfill({ json: { quotes: 'Test-only observation ' + index + '.', author: characters[index % characters.length] } });
  });
  await page.goto('/quotes');
  await expect(page.getByRole('heading', { name: 'Under seal' })).toBeVisible();
  expect(samples).toBe(0);
  await expect(page.getByRole('button', { name: 'Spoilers off' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Allow spoilers' }).click();
  await expect(page.getByText('Active provider · HIMYM Character API.', { exact: true })).toBeVisible();
  await page.getByLabel('Speaker').selectOption('Ted Mosby');
  await expect(page.getByRole('figure')).toHaveCount(1);
  await page.getByRole('button', { name: 'Recover more lines' }).click();
  await expect(page.getByRole('figure')).toHaveCount(2);
  await page.getByRole('searchbox', { name: 'Search quotes' }).fill('observation 5.');
  await expect(page.getByRole('figure')).toHaveCount(1);
  await expect(page.getByRole('figure')).toContainText('Test-only observation 5.');
  await page.getByRole('link', { name: 'Play Quote Detective' }).click();
  await expect(page.getByRole('heading', { name: 'Quote Detective', exact: true })).toBeVisible();
  await expect(page.getByText('Round 1 / 7')).toBeVisible();
  const prompt = await page.locator('.quiz h2').textContent();
  const index = Number(prompt.match(/observation (\d+)/)[1]);
  await page.getByRole('button', { name: characters[index % characters.length], exact: true }).click();
  await expect(page.getByText('Correct.', { exact: true })).toBeVisible();
  await page.goto('/collection');
  const memoryWall = page.getByRole('region', { name: 'Memory wall' });
  await expect(memoryWall.getByText(characters[index % characters.length], { exact: true })).toBeVisible();
  await expect(memoryWall.getByText('Voice print recovered', { exact: true })).toBeVisible();
  await memoryWall.getByRole('button', { name: 'Spoilers on' }).click();
  await expect(memoryWall.getByRole('listitem')).toHaveText('Unclassified and late-season voices under seal');
  await page.goto('/sources');
  await expect(page.getByRole('heading', { name: 'HIMYM Character API', exact: true })).toBeVisible();
  expect(retiredRequests).toHaveLength(0);
});

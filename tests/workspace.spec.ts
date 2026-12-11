import { expect, test } from '@playwright/test';

test('explores and edits the sample graph', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Open workspace' }).click();
  await expect(page.getByRole('heading', { name: 'Follow your curiosity.' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Concept', exact: true }).selectOption({ label: 'Statistics' });
  await expect(page.getByRole('heading', { name: 'Statistics' })).toBeVisible();
  await page.getByRole('link', { name: 'Open graph workspace' }).click();
  await page.getByRole('button', { name: 'Concept', exact: true }).click();
  await page.getByLabel('Concept name').fill('Gradient descent');
  await page.getByRole('textbox', { name: 'Notes', exact: true }).fill('A method for improving model parameters.');
  await expect(page.getByRole('button', { name: 'Gradient descent', exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Connect to' }).selectOption({ label: 'Statistics' });
  await page.getByRole('button', { name: 'Add connection' }).click();
  await expect(page.getByRole('button', { name: 'Remove connection with Statistics' })).toBeVisible();
  await page.getByText('More graph tools', { exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('nexora-graph.json');
});

test('opens navigation and switches theme on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/overview');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await expect(page.getByRole('link', { name: 'Overview', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeFocused();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'Help Center' }).click();
  await expect(page.getByRole('heading', { name: 'Help Center' })).toBeVisible();
  await page.getByRole('button', { name: 'Use dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'Overview', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Zoom In' })).toHaveCSS('background-color', 'rgb(34, 49, 42)');
});

test('passes a selected concept into publication search and renders returned metadata', async ({ page }) => {
  await page.route('**/api/v1/research/publications?*', async route => {
    expect(new URL(route.request().url()).searchParams.get('query')).toBe('Statistics');
    await route.fulfill({ json: { provider: 'Crossref', sources: [{
      doi: '10.1234/fixture', url: 'https://doi.org/10.1234/fixture',
      title: 'Publication fixture', authors: ['Test Author'], publication: 'Test Journal', year: 2024,
    }] } });
  });
  await page.goto('/overview');
  await page.getByRole('combobox', { name: 'Concept' }).selectOption({ label: 'Statistics' });
  await page.getByRole('link', { name: 'Find related publications' }).click();
  await expect(page.getByRole('textbox', { name: 'Research topic' })).toHaveValue('Statistics');
  await page.getByRole('button', { name: 'Find publications' }).click();
  await expect(page.getByRole('link', { name: 'Publication fixture' })).toHaveAttribute('href', 'https://doi.org/10.1234/fixture');
});

test('follows device appearance until a theme is selected', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/overview');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.getByRole('button', { name: 'Use light theme' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('opens the animated sidebar alongside desktop navigation', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/overview');
  await expect(page.getByRole('navigation', { name: 'Workspace', exact: true })).toBeVisible();
  const trigger = page.getByRole('button', { name: 'Open navigation' });
  await trigger.click();
  const sidebar = page.getByRole('dialog', { name: 'Workspace', exact: true });
  await expect(sidebar).toHaveCSS('animation-name', 'sidebar-slide');
  await expect(sidebar.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
  await page.mouse.click(1000, 400);
  await expect(sidebar).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await trigger.click();
  await expect(sidebar).toHaveCSS('animation-name', 'none');
  await sidebar.getByRole('link', { name: 'Research Studio' }).click();
  await expect(page.getByRole('heading', { name: 'Research Studio' })).toBeVisible();
  await expect(sidebar).toBeHidden();
});

test('animates real research activity and result arrivals', async ({ page }) => {
  let publish = () => {};
  const requestPending = new Promise<void>(resolve => { publish = resolve; });
  await page.route('**/api/v1/research/publications?*', async route => {
    await requestPending;
    await route.fulfill({ json: { sources: [{
      doi: '10.1234/fixture', url: 'https://doi.org/10.1234/fixture',
      title: 'Result fixture', authors: [], publication: null, year: null,
    }] } });
  });
  await page.goto('/research');
  await page.getByRole('textbox', { name: 'Research topic' }).fill('Linear regression');
  try {
    await page.getByRole('button', { name: 'Find publications' }).click();
    const status = page.getByRole('status').filter({ hasText: 'Retrieving publication metadata' });
    await expect(status).toBeVisible();
    await expect(status.locator('svg')).toHaveCSS('animation-name', 'request-turn');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(status.locator('svg')).toHaveCSS('animation-name', 'none');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  } finally { publish(); }
  await expect(page.getByRole('link', { name: 'Result fixture' })).toBeVisible();
  await expect(page.locator('.publications > li').first()).toHaveCSS('animation-name', 'page-arrive');
  await expect(page.getByText('Retrieving publication metadata…')).toBeHidden();
});

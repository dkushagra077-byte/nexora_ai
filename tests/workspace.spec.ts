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
  await page.getByLabel('Notes').fill('A method for improving model parameters.');
  await expect(page.getByRole('button', { name: 'Gradient descent', exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Connect to' }).selectOption({ label: 'Statistics' });
  await page.getByRole('button', { name: 'Add connection' }).click();
  await expect(page.getByRole('button', { name: 'Remove connection with Statistics' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  expect((await download).suggestedFilename()).toBe('nexora-graph.json');
});

test('opens navigation and switches theme on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/overview');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'Help Center' }).click();
  await expect(page.getByRole('heading', { name: 'Help Center' })).toBeVisible();
  await page.getByRole('button', { name: 'Use light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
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

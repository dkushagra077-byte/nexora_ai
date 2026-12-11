import { expect, test } from '@playwright/test';

test('prefetches concept suggestions and reuses them on repeated clicks', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/v1/ai/expand-concept', async route => {
    requests++;
    await route.fulfill({ json: { mode: 'structured', suggestions: [] } });
  });
  await page.goto('/graphs/sample');
  await page.getByRole('button', { name: 'Concept', exact: true }).click();
  await expect.poll(() => requests).toBe(1);
  await page.getByRole('button', { name: 'Suggest related concepts', exact: true }).click();
  await page.getByRole('button', { name: 'Suggest related concepts', exact: true }).click();
  expect(requests).toBe(1);
  await page.getByLabel('Concept name').fill('A different topic');
  await expect.poll(() => requests).toBe(2);
  await page.getByRole('button', { name: 'Suggest related concepts', exact: true }).click();
  expect(requests).toBe(2);
});

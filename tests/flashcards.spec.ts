import { expect, test } from '@playwright/test';

test('persists cards and schedules both review outcomes', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-11T12:00:00Z') });
  await page.goto('/overview');
  await page.getByRole('navigation', { name: 'Workspace', exact: true }).getByRole('link', { name: 'Flashcards' }).click();
  await page.getByLabel('Question').fill('What does DOI stand for?');
  await page.getByLabel('Answer').fill('Digital object identifier');
  await page.getByRole('button', { name: 'Add flashcard' }).click();
  await page.reload();
  await expect(page.getByText('1 due · 1 total')).toBeVisible();
  await page.getByRole('button', { name: 'Show answer' }).click();
  await expect(page.getByLabel('Review flashcards').getByText('Digital object identifier')).toBeVisible();
  await page.getByRole('button', { name: 'Review again in 10 minutes' }).click();
  await expect(page.getByText('0 due · 1 total')).toBeVisible();
  await page.clock.fastForward(10 * 60_000);
  await page.getByRole('button', { name: 'Show answer' }).click();
  await page.getByRole('button', { name: 'Remembered' }).click();
  await page.reload();
  await expect(page.getByText('0 due · 1 total')).toBeVisible();
  await page.clock.fastForward(86_400_000);
  await page.reload();
  await expect(page.getByText('1 due · 1 total')).toBeVisible();
  await page.getByText('Manage flashcards', { exact: true }).click();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Delete flashcard' }).click();
  await page.reload();
  await expect(page.getByText('0 due · 0 total')).toBeVisible();
});

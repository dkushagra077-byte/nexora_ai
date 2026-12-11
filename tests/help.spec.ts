import { expect, test } from '@playwright/test';

const screens = [
  ['/', 'Get started with Nexora'],
  ['/overview', 'Explore your workspace'],
  ['/graphs', 'Find or create a graph'],
  ['/graphs/sample', 'Build your knowledge graph'],
  ['/research', 'Find research publications'],
  ['/tutor', 'Learn with AI Tutor'],
  ['/debate', 'Practice Socratic Debate'],
  ['/labs', 'Experiment in Interactive Labs'],
  ['/learn', 'Follow an Adaptive Roadmap & Quiz'],
  ['/vault', 'Manage Knowledge Vault & Analytics'],
  ['/flashcards', 'Review with flashcards'],
  ['/login', 'Sign in to your account'],
  ['/register', 'Create your Nexora account'],
  ['/reset-password', 'Request a password reset'],
  ['/update-password', 'Set a new password'],
  ['/settings', 'Edit your learning profile'],
  ['/onboarding', 'Set up your workspace'],
  ['/help', 'Find the right guide'],
  ['/unknown', 'Get back to your workspace'],
];

test('opens the contextual guide across all sample-accessible screens', async ({ page }) => {
  for (const [path, title] of screens) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'How to Use', exact: true }).click();
    await expect(page.getByRole('dialog', { name: title })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'How to Use', exact: true })).toBeFocused();
  }
});

test('navigates guide steps and searches for specific help on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/help');
  await page.getByRole('searchbox', { name: 'Search guides' }).fill('gradient descent');
  await page.getByRole('button', { name: 'Open guide: Build your knowledge graph' }).click();
  const dialog = page.getByRole('dialog', { name: 'Build your knowledge graph' });
  await expect(dialog).toHaveCSS('animation-name', 'none');
  await dialog.getByRole('button', { name: 'Interactive Tutorial' }).click();
  await expect(dialog.getByRole('heading', { name: 'Add and find concepts' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(dialog.getByRole('heading', { name: 'Connect and arrange ideas' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(dialog.getByRole('heading', { name: 'Add and find concepts' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Step 4: Keep your work' }).click();
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole('button', { name: 'Open guide: Build your knowledge graph' }).click();
  await dialog.getByRole('button', { name: 'Interactive Tutorial' }).click();
  await expect(dialog.getByText('Tutorial previously completed')).toBeVisible();
});

test('animates the hero and highlights graph connections for the selected concept', async ({ page }) => {
  await page.goto('/overview');
  await expect(page.locator('.hero-art i').first()).toHaveCSS('animation-name', 'landscape-unfold');
  const landscape = page.locator('.live-landscape');
  const sun = landscape.locator('.hero-art span');
  const bounds = await landscape.boundingBox();
  if (!bounds) throw new Error('Landscape is unavailable');
  await page.mouse.move(bounds.x + bounds.width * .75, bounds.y + bounds.height * .6);
  await expect.poll(() => sun.evaluate(element => getComputedStyle(element).translate)).toMatch(/[1-9]/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(sun).toHaveCSS('translate', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByRole('combobox', { name: 'Concept' }).selectOption({ label: 'Statistics' });
  const action = page.getByRole('link', { name: 'Explore the sample graph' });
  await action.hover();
  await expect.poll(() => action.evaluate(element => getComputedStyle(element, '::before').opacity)).toBe('1');
  const activeEdges = page.locator('.concept-edge-active .react-flow__edge-path');
  await expect(activeEdges).toHaveCount(1);
  await expect(activeEdges).toHaveCSS('animation-name', 'connection-reveal');
});


test('highlights a real graph control and preserves an unsaved draft during practice', async ({ page }) => {
  await page.goto('/graphs/sample');
  await page.getByRole('button', { name: 'Concept', exact: true }).click();
  await page.getByLabel('Concept name').fill('My unsaved concept');
  await page.getByRole('button', { name: 'How to Use', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Build your knowledge graph' });
  await dialog.getByRole('button', { name: 'Interactive Tutorial' }).click();
  await expect(page.getByRole('button', { name: 'Concept', exact: true, includeHidden: true })).toHaveClass(/tutorial-spotlight/);
  await dialog.getByRole('button', { name: 'View Example' }).click();
  await dialog.getByLabel('Choose the relationship to add').selectOption({ label: 'Statistics → Linear regression' });
  await dialog.getByRole('button', { name: 'Try it' }).click();
  await expect(dialog.getByRole('status')).toContainText('sample connection is ready');
  await dialog.getByRole('button', { name: 'Close guide' }).click();
  await expect(page.getByLabel('Concept name')).toHaveValue('My unsaved concept');
});

test('saves guidance preferences and lets visitors use Quick Guide without a tutorial', async ({ page }) => {
  await page.goto('/settings');
  await page.getByLabel('Reduce motion').check();
  await page.getByLabel('Show interactive walkthroughs').uncheck();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', 'true');
  await page.getByRole('button', { name: 'How to Use', exact: true }).click();
  const guide = page.getByRole('dialog', { name: 'Edit your learning profile' });
  await expect(guide.getByRole('button', { name: 'Quick Guide' })).toHaveAttribute('aria-pressed', 'true');
  await expect(guide.getByRole('button', { name: 'Interactive Tutorial' })).toHaveCount(0);
});

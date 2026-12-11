import { expect, test } from '@playwright/test';

test('uses AI Tutor, saves a flashcard and session, and reviews it in Vault', async ({ page }) => {
  await page.goto('/tutor?concept=Gradient%20descent');
  await expect(page.getByLabel('Concept (optional)')).toHaveValue('Gradient descent');
  await page.getByLabel('Your question').fill('Why can a large learning rate cause divergence?');
  await page.getByRole('button', { name: 'Ask Tutor' }).click();
  await expect(page.getByRole('article', { name: 'Tutor response 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Add flashcard' }).click();
  await expect(page.getByText('Flashcard added to your deck.')).toBeVisible();
  await page.getByRole('button', { name: 'Save to Vault' }).click();
  await expect(page.getByText('Tutor session saved to Knowledge Vault.')).toBeVisible();

  await page.goto('/vault');
  await expect(page.getByText('Tutor: Gradient descent')).toBeVisible();
  await page.getByLabel('Concept', { exact: true }).fill('Gradient descent');
  await page.getByRole('button', { name: 'Log mastery' }).click();
  await expect(page.getByText('60% · vault-check')).toBeVisible();
});

test('completes Socratic Debate turns and rubric scoring', async ({ page }) => {
  await page.goto('/debate');
  await page.getByLabel('Your argument').fill('Because linear models have fewer parameters, they generalize better on small tabular datasets, although they cannot fit nonlinear boundaries.');
  await page.getByRole('button', { name: 'Submit argument' }).click();
  await expect(page.getByLabel('Argument rubric')).toBeVisible();
  await expect(page.getByText('Socrates')).toBeVisible();
  await page.getByRole('button', { name: 'Save to Vault' }).click();
  await expect(page.getByText('Debate transcript saved to Knowledge Vault.')).toBeVisible();
});

test('interacts with Gradient Descent, Linear Regression, and Bayesian Labs', async ({ page }) => {
  await page.goto('/labs');
  await page.getByRole('button', { name: 'Run 5 steps' }).click();
  await expect(page.getByText('5', { exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Linear Regression' }).click();
  await expect(page.getByRole('heading', { name: 'Linear regression & residuals' })).toBeVisible();
  await page.getByRole('tab', { name: 'Bayesian Updating' }).click();
  await expect(page.getByRole('heading', { name: 'Bayesian belief updating' })).toBeVisible();
  await page.getByRole('button', { name: 'Record mastery' }).click();
  await expect(page.getByText('Logged 75% mastery for "Bayesian updating"')).toBeVisible();
});

test('generates an adaptive roadmap, completes a quiz, and expands graph concepts', async ({ page }) => {
  await page.goto('/learn');
  await page.getByRole('button', { name: 'Generate roadmap' }).click();
  await expect(page.getByLabel('Generated roadmap')).toBeVisible();
  await page.getByRole('button', { name: 'Start quiz' }).click();
  const quiz = page.getByLabel('Concept quiz', { exact: true });
  await expect(quiz).toBeVisible();
  const questions = quiz.locator('fieldset');
  const count = await questions.count();
  for (let i = 0; i < count; i++) {
    await questions.nth(i).locator('input[type="radio"]').first().check();
  }
  await page.getByRole('button', { name: 'Submit answers' }).click();
  await expect(page.getByText(/Quiz scored \d+%/)).toBeVisible();

  await page.goto('/graphs/sample');
  await page.getByRole('button', { name: 'Statistics', exact: true }).click();
  await page.getByLabel('Relationship label (optional)').fill('grounds');
  await page.getByRole('combobox', { name: 'Connect to' }).selectOption({ label: 'Linear regression' });
  await page.getByRole('button', { name: 'Add connection' }).click();
  await expect(page.getByRole('button', { name: 'Remove connection with Linear regression (grounds)' })).toBeVisible();
  await page.getByRole('button', { name: 'Suggest related concepts' }).click();
  await expect(page.getByText('Suggested expansions')).toBeVisible();
  await page.getByRole('button', { name: 'Add to graph' }).first().click();
  await expect(page.getByText(/Added "/)).toBeVisible();
});

test('maintains mobile responsiveness without horizontal overflow across studios', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of ['/overview', '/tutor', '/debate', '/labs', '/learn', '/vault']) {
    await page.goto(route);
    await expect(page.locator('h1').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow, `Horizontal overflow detected on ${route}`).toBe(false);
  }
});

test('synthesizes mocked research results and saves a paper to Vault', async ({ page }) => {
  await page.route('**/api/v1/research/publications?*', async route => {
    await route.fulfill({
      json: {
        provider: 'Crossref',
        sources: [{
          doi: '10.1234/synth-paper',
          url: 'https://doi.org/10.1234/synth-paper',
          title: 'Regularized Linear Models in Practice',
          authors: ['Ada Lovelace'],
          publication: 'Journal of Computing',
          year: 2024,
        }],
      },
    });
  });
  await page.goto('/research');
  await page.getByRole('textbox', { name: 'Research topic' }).fill('Linear regression');
  await page.getByRole('button', { name: 'Find publications' }).click();
  await page.getByRole('button', { name: 'Synthesize findings' }).click();
  await expect(page.getByLabel('Research synthesis')).toBeVisible();
  await page.getByRole('button', { name: 'Save to Vault' }).click();
  await expect(page.getByText('Saved "Regularized Linear Models in Practice" to your Knowledge Vault.')).toBeVisible();
  await page.goto('/vault');
  await expect(page.getByRole('link', { name: 'Regularized Linear Models in Practice' })).toBeVisible();
});
